// Copia (solo lectura) la base y los archivos a una carpeta de esta compu, fuera del repo.
// Con --pruebas copia la base de pruebas.
import { createWriteStream, existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type { Readable } from "node:stream";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import { carpetaBase, columnasCopiables, conLimite, estaDentro, nombreCarpeta, rutaSegura, TABLAS_AUTH, type Manifiesto } from "./lib/copia";
import { BUCKETS, listarArchivos } from "./lib/almacenamiento";
import { leerEntorno } from "./lib/entorno";
import { ocultarSecretos } from "./lib/ocultar";

// Si la base no termina en este tiempo, se corta con un error (nunca colgarse ni guardar el manifiesto).
const LIMITE_BASE_MS = 10 * 60 * 1000;

// Causa del cuelgue (postgres.js 3.4.9, COPY TO STDOUT): cuando una tabla de más de 16 KB llega
// entera en un mismo paquete de red, la librería la guarda en el flujo antes de que lo leamos,
// pausa la conexión porque "el flujo está lleno" y espera que el flujo pida más para reanudarla.
// Pero el flujo ya recibió el final y nunca vuelve a pedir: la conexión queda pausada y la
// consulta siguiente no recibe respuesta jamás. reanudar() llama a la función de lectura de la
// propia librería (la que hace socket.resume()) una vez terminado el flujo.
function reanudar(flujo: Readable): void {
  (flujo as unknown as { _read: (n: number) => void })._read(0);
}

// Se lee en modo "data": las tablas son chicas y entran en memoria.
function volcar(origen: Readable, archivo: string): Promise<void> {
  return new Promise((resolver, rechazar) => {
    const salida = createWriteStream(archivo);
    origen.on("data", (trozo) => salida.write(trozo));
    origen.on("error", (e) => {
      salida.destroy();
      rechazar(e);
    });
    salida.on("error", rechazar);
    // end() avisa con el error si el disco falló al vaciar: nunca dar por buena una copia cortada.
    origen.on("end", () => salida.end((err?: Error | null) => (err ? rechazar(err) : resolver())));
  });
}

async function main(): Promise<number> {
  const destino = process.argv.includes("--pruebas") ? "pruebas" : "produccion";
  let entorno;
  try {
    entorno = leerEntorno(destino);
  } catch (e) {
    console.error(`✗ ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
  const secretos = [entorno.databaseUrl, entorno.secretKey];

  const carpeta = join(carpetaBase(homedir(), existsSync), nombreCarpeta(new Date()));
  if (estaDentro(carpeta, process.cwd())) {
    console.error("✗ La carpeta de la copia quedaría dentro del repositorio. No sigo: los datos de las clientas no se suben a GitHub.");
    return 1;
  }
  if (existsSync(carpeta)) {
    console.error(`✗ Ya existe la carpeta ${carpeta}. Esperá un minuto y probá de nuevo.`);
    return 1;
  }

  console.log(`Copiando la base de ${destino === "produccion" ? "PRODUCCIÓN" : "pruebas"} (${entorno.archivo})...`);
  await mkdir(join(carpeta, "tablas"), { recursive: true });

  const tablas: Record<string, number> = {};
  let migraciones = 0;
  const sql = postgres(entorno.databaseUrl, { max: 1 });
  try {
    // Una sola "foto" de la base (solo lectura): todas las tablas y los conteos salen del mismo instante.
    const foto = sql.begin("isolation level repeatable read read only", async (tx) => {
      const publicas = await tx<{ tabla: string }[]>`
        select table_name as tabla from information_schema.tables
        where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`;
      const todas = [...publicas.map((t) => `public.${t.tabla}`), ...TABLAS_AUTH];

      for (const completa of todas) {
        const [esquema = "", tabla = ""] = completa.split(".");
        const cols = await tx<{ nombre: string; generada: boolean }[]>`
          select column_name as nombre, (is_generated = 'ALWAYS') as generada
          from information_schema.columns
          where table_schema = ${esquema} and table_name = ${tabla} order by ordinal_position`;
        const copiables = columnasCopiables([...cols]);
        const flujo = await tx`copy (select ${tx(copiables)} from ${tx(completa)}) to stdout with (format csv, header)`.readable();
        await volcar(flujo, join(carpeta, "tablas", `${completa}.csv`));
        reanudar(flujo);
        const [fila] = await tx<{ n: number }[]>`select count(*)::int as n from ${tx(completa)}`;
        const n = fila?.n ?? 0;
        tablas[completa] = n;
        console.log(`  ${completa}: ${n} filas`);
      }

      const [hay] = await tx<{ existe: boolean }[]>`select to_regclass('drizzle.__drizzle_migrations') is not null as existe`;
      if (hay?.existe) {
        const [fila] = await tx<{ n: number }[]>`select count(*)::int as n from drizzle.__drizzle_migrations`;
        migraciones = fila?.n ?? 0;
      }
    });
    foto.catch(() => {}); // si se vence el límite, el rechazo tardío no tiene que tirar el proceso
    await conLimite(foto, LIMITE_BASE_MS, "La base dejó de responder a mitad de la copia. La copia quedó incompleta y no tiene manifiesto.");
  } catch (e) {
    console.error(`✗ No pude copiar la base: ${ocultarSecretos(e instanceof Error ? e.message : String(e), secretos)}`);
    return 1;
  } finally {
    // Con tiempo límite: si la conexión quedó trabada, se cierra a la fuerza en vez de esperar para siempre.
    await sql.end({ timeout: 5 });
  }

  const archivos: Record<string, number> = {};
  const cliente = createClient(entorno.supabaseUrl, entorno.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  try {
    for (const bucket of BUCKETS) {
      const rutas = await listarArchivos(cliente, bucket);
      for (const ruta of rutas) {
        const { data, error } = await cliente.storage.from(bucket).download(ruta);
        if (error || !data) throw new Error(`No pude bajar ${bucket}/${ruta}: ${error?.message ?? "sin datos"}`);
        const destinoArchivo = rutaSegura(join(carpeta, "archivos", bucket), ruta);
        await mkdir(dirname(destinoArchivo), { recursive: true });
        await writeFile(destinoArchivo, Buffer.from(await data.arrayBuffer()));
      }
      archivos[bucket] = rutas.length;
      console.log(`  ${bucket}: ${rutas.length} archivos`);
    }
  } catch (e) {
    console.error(`✗ No pude copiar los archivos: ${ocultarSecretos(e instanceof Error ? e.message : String(e), secretos)}`);
    return 1;
  }

  // El manifiesto va al final: una copia a medias no lo tiene.
  const manifiesto: Manifiesto = { version: 1, fecha: new Date().toISOString(), migraciones, tablas, archivos };
  await writeFile(join(carpeta, "manifiesto.json"), JSON.stringify(manifiesto, null, 2));

  const totalFilas = Object.values(tablas).reduce((a, b) => a + b, 0);
  const totalArchivos = Object.values(archivos).reduce((a, b) => a + b, 0);
  console.log(`✓ Listo: ${totalFilas} filas y ${totalArchivos} archivos.`);
  console.log(`Carpeta: ${carpeta}`);
  return 0;
}

main()
  .then((c) => process.exit(c))
  .catch((e) => {
    let secretos: string[] = [];
    try {
      const ent = leerEntorno(process.argv.includes("--pruebas") ? "pruebas" : "produccion");
      secretos = [ent.databaseUrl, ent.secretKey];
    } catch {}
    console.error(`✗ Error inesperado: ${ocultarSecretos(e instanceof Error ? e.message : String(e), secretos)}`);
    process.exit(1);
  });

// Restaura una copia hecha con copia:produccion.
// Uso: npm run copia:restaurar -- <carpeta de la copia> --destino produccion|pruebas [--vaciar | --solo-archivos]
// Solo escribe sobre una base sin usuarios, o sobre la de pruebas con --vaciar. Nada se escribe antes de confirmar.
// --solo-archivos no toca la base: sirve para terminar de subir los archivos si una restauración se cortó.
import { createReadStream } from "node:fs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { createInterface } from "node:readline";
import { pipeline } from "node:stream/promises";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import { BUCKETS, listarArchivos } from "./lib/almacenamiento";
import { confirmar } from "./lib/confirmar";
import { estaDentro, rutaSegura, TABLAS_AUTH } from "./lib/copia";
import { leerEntorno } from "./lib/entorno";
import { ocultarSecretos } from "./lib/ocultar";
import {
  columnasDelEncabezado,
  compararConteos,
  leerOpciones,
  puedeRestaurar,
  resumenFinal,
  revisarClavesExternas,
  tipoDeArchivo,
  validarManifiesto,
  type FallaArchivo,
} from "./lib/restaurar";

async function primeraLinea(archivo: string): Promise<string> {
  const lector = createInterface({ input: createReadStream(archivo), crlfDelay: Infinity });
  try {
    for await (const linea of lector) return linea;
    return "";
  } finally {
    lector.close();
  }
}

// Todos los archivos de una carpeta, con la ruta relativa en formato de Storage (barras "/").
async function archivosDe(base: string): Promise<{ ruta: string; completa: string }[]> {
  try {
    await lstat(base);
  } catch {
    return [];
  }
  const salida: { ruta: string; completa: string }[] = [];
  for (const e of await readdir(base, { recursive: true, withFileTypes: true })) {
    const completa = join(e.parentPath, e.name);
    if (e.isDirectory()) continue;
    if (!e.isFile()) throw new Error(`En la copia hay algo que no es un archivo común (${relative(base, completa)}). No lo subo.`);
    const ruta = relative(base, completa).split(sep).join("/");
    // Misma regla que al copiar: el nombre no puede salir de la carpeta.
    if (resolve(rutaSegura(base, ruta)) !== resolve(completa) || !estaDentro(completa, base)) {
      throw new Error("Un archivo de la copia tiene un nombre raro y no lo subo.");
    }
    salida.push({ ruta, completa });
  }
  return salida;
}

async function main(): Promise<number> {
  const opciones = leerOpciones(process.argv.slice(2));
  if (typeof opciones === "string") {
    console.error(`✗ ${opciones}`);
    return 1;
  }
  const { carpeta, destino, vaciar, soloArchivos } = opciones;
  const comandoRetomar = `npm run copia:restaurar -- "${carpeta}" --destino ${destino} --solo-archivos`;
  // "--vaciar" con producción se rechaza antes de abrir ningún archivo de claves.
  const deEntrada = puedeRestaurar({ usuariosEnDestino: 0, destino, vaciar });
  if (!deEntrada.ok) {
    console.error(`✗ ${deEntrada.motivo}`);
    return 1;
  }

  let entorno;
  try {
    entorno = leerEntorno(destino);
  } catch (e) {
    console.error(`✗ ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
  const secretos = [entorno.databaseUrl, entorno.secretKey];
  const ocultar = (e: unknown) => ocultarSecretos(e instanceof Error ? e.message : String(e), secretos);

  let crudo: unknown;
  try {
    crudo = JSON.parse(await readFile(join(carpeta, "manifiesto.json"), "utf8"));
  } catch {
    console.error(`✗ No pude leer ${join(carpeta, "manifiesto.json")}. Una copia sin manifiesto está incompleta.`);
    return 1;
  }

  const sql = postgres(entorno.databaseUrl, { max: 1, onnotice: () => {} });
  let baseRestaurada = false;
  try {
    // 1. Revisiones (solo lectura).
    const [hay] = await sql<{ existe: boolean }[]>`select to_regclass('drizzle.__drizzle_migrations') is not null as existe`;
    let migraciones = 0;
    if (hay?.existe) {
      const [fila] = await sql<{ n: number }[]>`select count(*)::int as n from drizzle.__drizzle_migrations`;
      migraciones = fila?.n ?? 0;
    }
    const valido = validarManifiesto(crudo, migraciones);
    if (!valido.ok) {
      console.error(`✗ ${valido.motivo}`);
      return 1;
    }
    const manifiesto = valido.manifiesto;

    // Con --solo-archivos no se escribe la base, así que da igual que ya tenga usuarios.
    if (!soloArchivos) {
      const [usuarios] = await sql<{ n: number }[]>`select count(*)::int as n from auth.users`;
      const permiso = puedeRestaurar({ usuariosEnDestino: usuarios?.n ?? 0, destino, vaciar });
      if (!permiso.ok) {
        console.error(`✗ ${permiso.motivo}`);
        return 1;
      }
    }

    // Los nombres de tabla vienen de un archivo: solo acepto los que existen en el destino.
    const publicas = await sql<{ tabla: string }[]>`
      select table_name as tabla from information_schema.tables
      where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`;
    const todasPublicas = publicas.map((t) => `public.${t.tabla}`);
    const conocidas = new Set<string>([...todasPublicas, ...TABLAS_AUTH]);
    const tablas = Object.keys(manifiesto.tablas);
    const raras = tablas.filter((t) => !conocidas.has(t));
    if (raras.length > 0) {
      console.error(`✗ La copia trae tablas que el destino no tiene: ${raras.join(", ")}. No sigo.`);
      return 1;
    }
    const raros = Object.keys(manifiesto.archivos).filter((b) => !BUCKETS.includes(b));
    if (raros.length > 0) {
      console.error(`✗ La copia trae buckets que no conozco: ${raros.join(", ")}. No sigo.`);
      return 1;
    }

    const cargas: { tabla: string; columnas: string[]; archivo: string }[] = [];
    for (const tabla of soloArchivos ? [] : tablas) {
      const archivo = join(carpeta, "tablas", `${tabla}.csv`);
      let columnas: string[];
      try {
        columnas = columnasDelEncabezado(await primeraLinea(archivo));
      } catch {
        console.error(`✗ No pude leer el encabezado de ${archivo}. La copia está incompleta.`);
        return 1;
      }
      cargas.push({ tabla, columnas, archivo });
    }

    const subidas: { bucket: string; ruta: string; completa: string }[] = [];
    for (const bucket of BUCKETS) {
      for (const a of await archivosDe(join(carpeta, "archivos", bucket))) subidas.push({ bucket, ...a });
    }

    // Un solo TRUNCATE con todas las tablas: si se vaciaran de a una con CASCADE,
    // vaciar auth.users al final borraría lo ya cargado en public.
    const aVaciar = new Set<string>(tablas);
    if (vaciar) for (const t of [...todasPublicas, "auth.users"]) aVaciar.add(t);

    // CASCADE también vaciaría tablas de otros esquemas que apunten a estas: se revisa antes de escribir.
    if (!soloArchivos) {
      const claves = await sql<{ esquema: string; tabla: string; referida: string }[]>`
        select cn.nspname as esquema, c.relname as tabla, format('%s.%s', rn.nspname, r.relname) as referida
        from pg_constraint k
        join pg_class c on c.oid = k.conrelid
        join pg_namespace cn on cn.oid = c.relnamespace
        join pg_class r on r.oid = k.confrelid
        join pg_namespace rn on rn.oid = r.relnamespace
        where k.contype = 'f'
          and format('%s.%s', rn.nspname, r.relname) = any(${[...aVaciar]}::text[])`;
      const revision = revisarClavesExternas(claves);
      if (!revision.ok) {
        console.error(`✗ ${revision.motivo}`);
        return 1;
      }
    }

    // 2. Confirmación.
    const nombre = destino === "produccion" ? "PRODUCCIÓN" : "pruebas";
    if (soloArchivos) {
      console.log(`Copia del ${manifiesto.fecha}: ${subidas.length} archivos.`);
      console.log(`Destino: los archivos de ${nombre} (${entorno.archivo}).`);
      console.log("Con --solo-archivos: la base no se toca; se suben los archivos (los que ya están se reemplazan).");
    } else {
      console.log(`Copia del ${manifiesto.fecha}: ${tablas.length} tablas y ${subidas.length} archivos.`);
      console.log(`Destino: la base de ${nombre} (${entorno.archivo}).`);
    }
    if (vaciar) console.log("Con --vaciar: se BORRAN todos los usuarios, todas las tablas y todos los archivos de pruebas antes de cargar.");
    const esperado = vaciar ? "vaciar pruebas" : destino;
    if (!(await confirmar(`Para seguir escribí "${esperado}":`, esperado))) {
      console.log("No escribiste la confirmación exacta. No se tocó nada.");
      return 1;
    }

    // 3. La base, en una sola transacción: si algo falla, no queda nada a medias.
    if (!soloArchivos) console.log("Cargando la base...");
    if (!soloArchivos) await sql.begin(async (tx) => {
      // Sin disparadores ni claves foráneas mientras se carga, como en la guía de Supabase.
      await tx`set local session_replication_role = replica`;
      await tx`truncate ${tx([...aVaciar])} cascade`;

      for (const { tabla, columnas, archivo } of cargas) {
        const consulta = tx`copy ${tx(tabla)} (${tx(columnas)}) from stdin with (format csv, header)`;
        // Si Postgres rechaza los datos después del último trozo, postgres.js no avisa al flujo
        // y la carga se quedaría colgada: escucho el rechazo de la consulta para cortar con el error.
        let fallar: (e: unknown) => void = () => {};
        const fallo = new Promise<never>((_, rechazar) => (fallar = rechazar));
        fallo.catch(() => {});
        const interna = consulta as unknown as { reject: (e: unknown) => void };
        const rechazoOriginal = interna.reject;
        interna.reject = (e) => {
          fallar(e);
          rechazoOriginal(e);
        };
        const escritura = await consulta.writable();
        await Promise.race([pipeline(createReadStream(archivo), escritura), fallo]);
        console.log(`  ${tabla}: cargada`);
      }

      // Las secuencias de public siguen desde el número más alto cargado.
      const secuencias = await tx<{ tabla: string; columna: string; secuencia: string }[]>`
        select n.nspname || '.' || c.relname as tabla, a.attname as columna,
               pg_get_serial_sequence(format('%I.%I', n.nspname, c.relname), a.attname) as secuencia
        from pg_attribute a
        join pg_class c on c.oid = a.attrelid
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped
          and pg_get_serial_sequence(format('%I.%I', n.nspname, c.relname), a.attname) is not null`;
      for (const s of secuencias) {
        const [fila] = await tx<{ maximo: string | null }[]>`select max(${tx(s.columna)})::text as maximo from ${tx(s.tabla)}`;
        if (fila?.maximo == null) await tx`select setval(${s.secuencia}::regclass, 1, false)`;
        else await tx`select setval(${s.secuencia}::regclass, ${fila.maximo}::bigint, true)`;
      }
      if (secuencias.length > 0) console.log(`  ${secuencias.length} secuencias al día`);
    });
    baseRestaurada = !soloArchivos;

    // 4. Los archivos.
    const cliente = createClient(entorno.supabaseUrl, entorno.secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // Un archivo que falla no corta todo: se anota, se sigue con el resto y se informa al final.
    const vaciadoFallido: string[] = [];
    if (vaciar) {
      for (const bucket of BUCKETS) {
        try {
          const rutas = await listarArchivos(cliente, bucket);
          for (let i = 0; i < rutas.length; i += 100) {
            const { error } = await cliente.storage.from(bucket).remove(rutas.slice(i, i + 100));
            if (error) throw new Error(error.message);
          }
          console.log(`  ${bucket}: ${rutas.length} archivos borrados`);
        } catch (e) {
          vaciadoFallido.push(bucket);
          console.error(`  ✗ No pude vaciar ${bucket}: ${ocultar(e)}`);
        }
      }
    }
    console.log("Subiendo los archivos...");
    const fallas: FallaArchivo[] = [];
    for (const { bucket, ruta, completa } of subidas) {
      try {
        const { error } = await cliente.storage
          .from(bucket)
          .upload(ruta, await readFile(completa), { upsert: true, contentType: tipoDeArchivo(ruta) });
        if (error) throw new Error(error.message);
      } catch (e) {
        const motivo = ocultar(e);
        fallas.push({ bucket, ruta, motivo });
        if (fallas.length <= 20) console.error(`  ✗ No pude subir ${bucket}/${ruta}: ${motivo}`);
      }
    }
    if (fallas.length > 20) console.error(`  ✗ ...y ${fallas.length - 20} archivos más que no se pudieron subir.`);

    // 5. Conteos: lo que quedó tiene que ser lo que traía la copia.
    const obtenido: Record<string, number> = {};
    const esperadoTablas: Record<string, number> = {};
    const esperadoArchivos: Record<string, number> = {};
    for (const tabla of soloArchivos ? [] : tablas) {
      const [fila] = await sql<{ n: number }[]>`select count(*)::int as n from ${sql(tabla)}`;
      obtenido[tabla] = fila?.n ?? 0;
      esperadoTablas[tabla] = manifiesto.tablas[tabla] ?? 0;
    }
    const sinContar: string[] = [];
    for (const bucket of BUCKETS) {
      const clave = `archivos ${bucket}`;
      esperadoArchivos[clave] = manifiesto.archivos[bucket] ?? 0;
      try {
        obtenido[clave] = (await listarArchivos(cliente, bucket)).length;
      } catch (e) {
        sinContar.push(`${clave}: no pude contarlos (${ocultar(e)})`);
      }
    }
    const diferenciasTablas = compararConteos(esperadoTablas, obtenido);
    const diferenciasArchivos = [
      ...sinContar,
      ...compararConteos(
        Object.fromEntries(Object.entries(esperadoArchivos).filter(([c]) => !sinContar.some((x) => x.startsWith(`${c}:`)))),
        obtenido,
      ),
    ];
    const diferencias = [...diferenciasTablas, ...diferenciasArchivos];
    for (const clave of [...Object.keys(esperadoTablas), ...Object.keys(esperadoArchivos)]) {
      const mal = diferencias.find((d) => d.startsWith(`${clave}:`));
      console.log(mal ? `  ✗ ${mal}` : `  ✓ ${clave}: ${obtenido[clave]}`);
    }
    const resumen = resumenFinal({
      base: soloArchivos ? "salteada" : "restaurada",
      diferenciasTablas,
      diferenciasArchivos,
      fallas,
      vaciadoFallido,
      comandoRetomar,
    });
    for (const linea of resumen.lineas) (resumen.codigo === 0 ? console.log : console.error)(linea);
    return resumen.codigo;
  } catch (e) {
    console.error(`✗ No pude restaurar: ${ocultar(e)}`);
    if (baseRestaurada) {
      // La base ya se confirmó: decirlo claro, y cómo terminar sin volver a cargarla.
      console.error("✓ La base quedó restaurada; lo que falló fue después (archivos o conteos).");
      console.error(`Para terminar de subir los archivos (sin tocar la base), corré: ${comandoRetomar}`);
    }
    return 1;
  } finally {
    await sql.end();
  }
}

main()
  .then((c) => process.exit(c))
  .catch((e) => {
    // No sé a qué base llegó: tapo las claves de los dos archivos.
    const secretos: string[] = [];
    for (const destino of ["produccion", "pruebas"] as const) {
      try {
        const ent = leerEntorno(destino);
        secretos.push(ent.databaseUrl, ent.secretKey);
      } catch {}
    }
    console.error(`✗ Error inesperado: ${ocultarSecretos(e instanceof Error ? e.message : String(e), secretos)}`);
    process.exit(1);
  });

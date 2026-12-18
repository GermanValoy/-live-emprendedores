// Revisa (solo lectura) que la base esté completa. Con --pruebas revisa la base de pruebas.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { leerEntorno } from "./lib/entorno";
import { ocultarSecretos } from "./lib/ocultar";
import { evaluarRevision, type DatosRevision } from "./lib/revision";

// Si falta un esquema o tabla (base recién creada), esa parte cuenta como vacía.
async function leer<T>(consulta: () => Promise<T>, vacio: T): Promise<T> {
  try {
    return await consulta();
  } catch (e) {
    const codigo = (e as { code?: string }).code;
    if (codigo === "42P01" || codigo === "3F000") return vacio;
    throw e;
  }
}

async function googleActivo(supabaseUrl: string, publishableKey: string): Promise<boolean | null> {
  try {
    const res = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/settings`, {
      headers: { apikey: publishableKey },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { external?: { google?: boolean } };
    return typeof json.external?.google === "boolean" ? json.external.google : null;
  } catch {
    return null;
  }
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
  console.log(`Revisando la base de ${destino === "produccion" ? "PRODUCCIÓN" : "pruebas"} (${entorno.archivo})...`);

  const journal = JSON.parse(readFileSync(join(process.cwd(), "drizzle/meta/_journal.json"), "utf8")) as {
    entries: unknown[];
  };

  const sql = postgres(entorno.databaseUrl, { max: 1 });
  let datos: DatosRevision;
  try {
    const contar = async (tabla: string): Promise<number> =>
      leer(async () => Number((await sql.unsafe(`select count(*)::int as n from ${tabla}`))[0]?.n ?? 0), 0);
    const nombres = async (consulta: string): Promise<string[]> =>
      leer(async () => (await sql.unsafe(consulta)).map((f) => String(f.nombre)), []);

    datos = {
      migracionesEsperadas: journal.entries.length,
      migracionesAplicadas: await contar("drizzle.__drizzle_migrations"),
      buckets: await nombres("select name as nombre from storage.buckets"),
      tareasCron: await nombres("select jobname as nombre from cron.job"),
      tablasTiempoReal: await nombres("select tablename as nombre from pg_publication_tables where pubname = 'supabase_realtime'"),
      filasConfig: {
        live_config: await contar("public.live_config"),
        chat_config: await contar("public.chat_config"),
        code_config: await contar("public.code_config"),
        chat_blocked_words: await contar("public.chat_blocked_words"),
      },
      administradores: await contar("public.platform_admins"),
      googleActivo: await googleActivo(entorno.supabaseUrl, entorno.publishableKey),
    };
  } catch (e) {
    console.error(`✗ No pude consultar la base: ${ocultarSecretos(e instanceof Error ? e.message : String(e), secretos)}`);
    return 1;
  } finally {
    await sql.end();
  }

  const chequeos = evaluarRevision(datos);
  for (const c of chequeos) console.log(`${c.ok ? "✓" : "✗"} ${c.texto}`);
  return chequeos.every((c) => c.ok) ? 0 : 1;
}

main()
  .then((c) => process.exit(c))
  .catch((e) => {
    // Sin secretos, pase lo que pase: se leyó el entorno de nuevo solo para taparlos.
    let secretos: string[] = [];
    try {
      const ent = leerEntorno(process.argv.includes("--pruebas") ? "pruebas" : "produccion");
      secretos = [ent.databaseUrl, ent.secretKey];
    } catch {}
    console.error(`✗ Error inesperado: ${ocultarSecretos(e instanceof Error ? e.message : String(e), secretos)}`);
    process.exit(1);
  });

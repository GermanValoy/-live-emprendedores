// Aplica las migraciones a la base de PRODUCCIÓN, pidiendo confirmación antes.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { Readable } from "node:stream";
import { confirmar } from "./lib/confirmar";
import { leerEntorno } from "./lib/entorno";
import { ocultarSecretos } from "./lib/ocultar";

async function main(): Promise<number> {
  let entorno;
  try {
    entorno = leerEntorno("produccion");
  } catch (e) {
    console.error(`✗ ${e instanceof Error ? e.message : String(e)}`);
    console.error(
      "Creá el archivo .env.produccion.local en la carpeta del proyecto, con los mismos nombres de variables que .env.local (mirá .env.example), pero con los valores del proyecto de producción.",
    );
    return 1;
  }

  const ok = await confirmar(
    'Vas a cambiar la base de PRODUCCIÓN. Escribí "produccion" para seguir:',
    "produccion",
  );
  if (!ok) {
    console.log("No se tocó nada.");
    return 1;
  }

  const secretos = [entorno.databaseUrl, entorno.secretKey];
  const hijo = spawn("npx drizzle-kit migrate", {
    shell: true,
    env: { ...process.env, DATABASE_URL: entorno.databaseUrl },
    stdio: ["ignore", "pipe", "pipe"],
  });

  // Se tapa línea por línea: un secreto podría llegar cortado entre dos pedazos.
  const pasar = (flujo: Readable, destino: NodeJS.WriteStream) => {
    createInterface({ input: flujo }).on("line", (linea) => {
      destino.write(`${ocultarSecretos(linea, secretos)}\n`);
    });
  };
  pasar(hijo.stdout, process.stdout);
  pasar(hijo.stderr, process.stderr);

  const codigo = await new Promise<number>((resolver) => {
    hijo.on("error", () => resolver(1));
    hijo.on("close", (c) => resolver(c ?? 1));
  });

  if (codigo === 0) console.log("✓ Base de producción al día");
  else console.error(`✗ La migración falló (código ${codigo}). Revisá el error de arriba.`);
  return codigo;
}

main().then((c) => process.exit(c));

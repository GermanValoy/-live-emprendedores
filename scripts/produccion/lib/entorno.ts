import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";

export type Destino = "produccion" | "pruebas";

export type Entorno = {
  destino: Destino;
  archivo: string;
  databaseUrl: string;
  supabaseUrl: string;
  secretKey: string;
  publishableKey: string;
};

export function archivoDe(destino: Destino): ".env.produccion.local" | ".env.local" {
  return destino === "produccion" ? ".env.produccion.local" : ".env.local";
}

// Lee las claves del archivo del destino sin tocar process.env.
// Si falta algo, el error nombra el archivo y la variable, nunca los valores.
export function leerEntorno(destino: Destino, contenido?: string): Entorno {
  const archivo = archivoDe(destino);
  let texto = contenido;
  if (texto === undefined) {
    try {
      texto = readFileSync(join(process.cwd(), archivo), "utf8");
    } catch {
      throw new Error(`No encontré el archivo ${archivo} en la carpeta del proyecto.`);
    }
  }
  const vars = parseEnv(texto);
  const pedir = (nombre: string): string => {
    const valor = vars[nombre];
    if (!valor) throw new Error(`Falta ${nombre} en ${archivo}.`);
    return valor;
  };
  return {
    destino,
    archivo,
    databaseUrl: pedir("DATABASE_URL"),
    supabaseUrl: pedir("NEXT_PUBLIC_SUPABASE_URL"),
    secretKey: pedir("SUPABASE_SECRET_KEY"),
    publishableKey: pedir("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  };
}

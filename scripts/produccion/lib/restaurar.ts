// Piezas puras de la restauración de una copia (sin red ni disco, para poder probarlas).
import type { Manifiesto } from "./copia";
import type { Destino } from "./entorno";

function esConteos(v: unknown): v is Record<string, number> {
  return (
    typeof v === "object" &&
    v !== null &&
    !Array.isArray(v) &&
    Object.values(v).every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0)
  );
}

// El manifiesto viene de un archivo: se revisa su forma antes de creerle.
export function validarManifiesto(
  m: unknown,
  migracionesDestino: number,
): { ok: true; manifiesto: Manifiesto } | { ok: false; motivo: string } {
  if (typeof m !== "object" || m === null) return { ok: false, motivo: "El manifiesto no tiene el formato esperado." };
  const o = m as Record<string, unknown>;
  if (
    o.version !== 1 ||
    typeof o.fecha !== "string" ||
    typeof o.migraciones !== "number" ||
    !esConteos(o.tablas) ||
    !esConteos(o.archivos)
  ) {
    return { ok: false, motivo: "El manifiesto no tiene el formato esperado." };
  }
  if (o.migraciones !== migracionesDestino) {
    return {
      ok: false,
      motivo: `La copia se hizo con ${o.migraciones} migraciones y el destino tiene ${migracionesDestino}. Tienen que ser iguales. Usá una copia hecha después de la última migración, o pedí ayuda.`,
    };
  }
  return {
    ok: true,
    manifiesto: { version: 1, fecha: o.fecha, migraciones: o.migraciones, tablas: o.tablas, archivos: o.archivos },
  };
}

export function puedeRestaurar(o: {
  usuariosEnDestino: number;
  destino: Destino;
  vaciar: boolean;
}): { ok: true } | { ok: false; motivo: string } {
  if (o.vaciar && o.destino !== "pruebas") {
    return { ok: false, motivo: "--vaciar solo se permite con --destino pruebas. Producción nunca se vacía desde acá." };
  }
  if (o.usuariosEnDestino > 0 && !o.vaciar) {
    return {
      ok: false,
      motivo: `El destino ya tiene ${o.usuariosEnDestino} usuarios. Solo restauro sobre una base vacía (o pruebas con --vaciar).`,
    };
  }
  return { ok: true };
}

export type ClaveExterna = { esquema: string; tabla: string; referida: string };

// El TRUNCATE ... CASCADE también vaciaría tablas de otros esquemas que apunten a las que se vacían.
// Si hay alguna (fuera de public y auth), se frena antes de escribir.
export function revisarClavesExternas(claves: ClaveExterna[]): { ok: true } | { ok: false; motivo: string } {
  const ajenas = claves.filter((c) => c.esquema !== "public" && c.esquema !== "auth");
  if (ajenas.length === 0) return { ok: true };
  const lista = ajenas.map((c) => `${c.esquema}.${c.tabla} (apunta a ${c.referida})`).join(", ");
  return {
    ok: false,
    motivo: `Vaciar las tablas también borraría datos de otros esquemas que dependen de ellas: ${lista}. No sigo y no se escribió nada. Pedí ayuda.`,
  };
}

// Una línea por cada diferencia; vacío quiere decir que coincide todo.
export function compararConteos(esperado: Record<string, number>, obtenido: Record<string, number>): string[] {
  return Object.entries(esperado)
    .filter(([clave, n]) => (obtenido[clave] ?? 0) !== n)
    .map(([clave, n]) => `${clave}: la copia tenía ${n} y quedaron ${obtenido[clave] ?? 0}`);
}

// Primera línea del CSV (formato de COPY de Postgres): nombres separados por coma, entre comillas si hace falta.
export function columnasDelEncabezado(linea: string): string[] {
  const texto = linea.replace(/\r$/, "");
  const columnas: string[] = [];
  let actual = "";
  let entreComillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (entreComillas) {
      if (c === '"' && texto[i + 1] === '"') {
        actual += '"';
        i++;
      } else if (c === '"') entreComillas = false;
      else actual += c;
    } else if (c === '"') entreComillas = true;
    else if (c === ",") {
      columnas.push(actual);
      actual = "";
    } else actual += c;
  }
  columnas.push(actual);
  if (entreComillas || columnas.some((c) => c === "")) throw new Error("El encabezado del CSV no tiene el formato esperado.");
  return columnas;
}

// La copia no guarda el tipo de cada archivo: sale de la extensión (los buckets solo aceptan webp y jpeg).
export function tipoDeArchivo(ruta: string): string {
  const ext = ruta.toLowerCase().split(".").pop();
  if (ext === "webp") return "image/webp";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  return "application/octet-stream";
}

export type Opciones = { carpeta: string; destino: Destino; vaciar: boolean; soloArchivos: boolean };

export const USO =
  "Uso: npm run copia:restaurar -- <carpeta de la copia> --destino produccion|pruebas [--vaciar | --solo-archivos]";

// Devuelve las opciones, o un texto que explica qué está mal.
export function leerOpciones(args: string[]): Opciones | string {
  let carpeta: string | undefined;
  let destino: string | undefined;
  let vaciar = false;
  let soloArchivos = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i] ?? "";
    if (a === "--vaciar") vaciar = true;
    else if (a === "--solo-archivos") soloArchivos = true;
    else if (a === "--destino") destino = args[++i];
    else if (a.startsWith("--")) return `No conozco la opción ${a}. ${USO}`;
    else if (carpeta === undefined) carpeta = a;
    else return `Sobra "${a}". ${USO}`;
  }
  if (!carpeta) return `Falta la carpeta de la copia. ${USO}`;
  if (destino !== "produccion" && destino !== "pruebas") return `Falta --destino produccion o --destino pruebas. ${USO}`;
  if (vaciar && soloArchivos) return `--vaciar y --solo-archivos no se pueden usar juntas. ${USO}`;
  return { carpeta, destino, vaciar, soloArchivos };
}

export type FallaArchivo = { bucket: string; ruta: string; motivo: string };

// Las líneas finales: qué quedó bien, qué falta y cómo terminar.
export function resumenFinal(o: {
  base: "restaurada" | "salteada";
  diferenciasTablas: string[];
  diferenciasArchivos: string[];
  fallas: FallaArchivo[];
  vaciadoFallido: string[];
  comandoRetomar: string;
}): { lineas: string[]; codigo: 0 | 1 } {
  const lineas: string[] = [];
  if (o.base === "restaurada") {
    lineas.push(
      o.diferenciasTablas.length === 0
        ? "✓ La base quedó restaurada."
        : `✗ La base no coincide con la copia en ${o.diferenciasTablas.length} tablas (ver arriba).`,
    );
  }
  for (const bucket of o.vaciadoFallido) {
    lineas.push(`✗ No pude vaciar ${bucket} antes de subir: pueden haber quedado archivos viejos.`);
  }
  const porBucket = new Map<string, number>();
  for (const f of o.fallas) porBucket.set(f.bucket, (porBucket.get(f.bucket) ?? 0) + 1);
  for (const [bucket, n] of porBucket) lineas.push(`✗ Faltan ${n} archivos de ${bucket}.`);
  const archivosMal = o.fallas.length > 0 || o.diferenciasArchivos.length > 0;
  if (o.fallas.length === 0 && o.diferenciasArchivos.length > 0) lineas.push("✗ Los archivos no coinciden con la copia (ver arriba).");
  if (!archivosMal && o.vaciadoFallido.length === 0) lineas.push("✓ Los archivos quedaron completos.");
  if (archivosMal) lineas.push(`Para terminar de subir los archivos (sin tocar la base), corré: ${o.comandoRetomar}`);
  const codigo = o.diferenciasTablas.length > 0 || archivosMal || o.vaciadoFallido.length > 0 ? 1 : 0;
  return { lineas, codigo };
}

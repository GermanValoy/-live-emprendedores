// Piezas puras de la copia de producción (sin red ni disco, para poder probarlas).
import path from "node:path";

export type Manifiesto = {
  version: 1;
  fecha: string;
  migraciones: number;
  tablas: Record<string, number>;
  archivos: Record<string, number>;
};

export const TABLAS_AUTH = ["auth.users", "auth.identities"] as const;

export function carpetaBase(home: string, existe: (p: string) => boolean): string {
  const documentos = path.join(home, "Documents");
  return path.join(existe(documentos) ? documentos : home, "TuFeriaLive-copias");
}

// AAAA-MM-DD_HHmm en hora de Tucumán.
export function nombreCarpeta(fecha: Date): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Tucuman",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(fecha);
  const v = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "00";
  return `${v("year")}-${v("month")}-${v("day")}_${v("hour")}${v("minute")}`;
}

export function estaDentro(ruta: string, carpeta: string): boolean {
  const relativa = path.relative(path.resolve(carpeta), path.resolve(ruta));
  return relativa === "" || (!relativa.startsWith("..") && !path.isAbsolute(relativa));
}

// Las columnas generadas no se pueden volver a cargar, así que no se copian.
export function columnasCopiables(cols: { nombre: string; generada: boolean }[]): string[] {
  return cols.filter((c) => !c.generada).map((c) => c.nombre);
}

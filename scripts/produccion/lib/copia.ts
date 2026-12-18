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

// Une la carpeta con el nombre de un objeto de Storage; si el nombre intenta salir de la carpeta, falla.
export function rutaSegura(base: string, ruta: string): string {
  const segmentos = ruta.split("/");
  if (segmentos.some((s) => s === "" || s === "." || s === ".." || s.includes("\\"))) {
    throw new Error("Un archivo tiene un nombre raro y no lo copio (intenta salir de la carpeta).");
  }
  const destino = path.join(base, ...segmentos);
  if (!estaDentro(destino, base) || path.resolve(destino) === path.resolve(base)) {
    throw new Error("Un archivo tiene un nombre raro y no lo copio (intenta salir de la carpeta).");
  }
  return destino;
}

// Corta con un error claro si algo no termina a tiempo: mejor fallar que quedarse colgado para siempre.
export function conLimite<T>(promesa: Promise<T>, ms: number, mensaje: string): Promise<T> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const vencida = new Promise<never>((_, rechazar) => {
    reloj = setTimeout(() => rechazar(new Error(mensaje)), ms);
  });
  return Promise.race([promesa, vencida]).finally(() => clearTimeout(reloj));
}

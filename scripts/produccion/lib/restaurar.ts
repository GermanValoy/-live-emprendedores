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
      motivo: `La copia se hizo con ${o.migraciones} migraciones y el destino tiene ${migracionesDestino}. Tienen que ser iguales.`,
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

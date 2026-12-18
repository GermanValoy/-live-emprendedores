// Decide si la base de producción está completa. Función pura: no toca la red.
export type DatosRevision = {
  migracionesAplicadas: number;
  migracionesEsperadas: number;
  buckets: string[];
  tareasCron: string[];
  tablasTiempoReal: string[];
  filasConfig: Record<"live_config" | "chat_config" | "code_config" | "chat_blocked_words", number>;
  administradores: number;
  googleActivo: boolean | null;
};

export type Chequeo = { ok: boolean; texto: string };

const BUCKETS = ["tienda-fotos", "comprobantes"];
const TAREAS = ["cerrar-vivos-vencidos", "borrar-chat-viejo", "vencer-pedidos"];
const TIEMPO_REAL = ["live_sessions", "chat_messages", "chat_silences", "live_codes", "claims", "orders"];

const faltantes = (esperados: string[], hay: string[]) => esperados.filter((e) => !hay.includes(e));

export function evaluarRevision(d: DatosRevision): Chequeo[] {
  const r: Chequeo[] = [];

  const faltan = d.migracionesEsperadas - d.migracionesAplicadas;
  r.push(
    faltan === 0
      ? { ok: true, texto: `Migraciones: ${d.migracionesAplicadas} de ${d.migracionesEsperadas} aplicadas` }
      : faltan > 0
        ? { ok: false, texto: `Migraciones: faltan ${faltan} (${d.migracionesAplicadas} de ${d.migracionesEsperadas}). Corré npm run db:migrate:produccion` }
        : { ok: false, texto: `Migraciones: hay ${-faltan} de más (${d.migracionesAplicadas} aplicadas, el proyecto tiene ${d.migracionesEsperadas}). Revisá que sea la base correcta` },
  );

  const sinBucket = faltantes(BUCKETS, d.buckets);
  r.push(
    sinBucket.length === 0
      ? { ok: true, texto: `Buckets de fotos y comprobantes: ${BUCKETS.join(", ")}` }
      : { ok: false, texto: `Buckets: falta ${sinBucket.join(", ")}` },
  );

  const sinTarea = faltantes(TAREAS, d.tareasCron);
  r.push(
    sinTarea.length === 0
      ? { ok: true, texto: `Tareas automáticas: ${TAREAS.join(", ")}` }
      : { ok: false, texto: `Tareas automáticas: falta ${sinTarea.join(", ")}` },
  );

  const sinTiempoReal = faltantes(TIEMPO_REAL, d.tablasTiempoReal);
  r.push(
    sinTiempoReal.length === 0
      ? { ok: true, texto: "Tiempo real: activo en las 6 tablas" }
      : { ok: false, texto: `Tiempo real: falta activarlo en ${sinTiempoReal.join(", ")}` },
  );

  const vacias = Object.entries(d.filasConfig)
    .filter(([, n]) => n === 0)
    .map(([tabla]) => tabla);
  r.push(
    vacias.length === 0
      ? { ok: true, texto: "Configuración: live_config, chat_config, code_config y la lista de palabras tienen datos" }
      : { ok: false, texto: `Configuración: ${vacias.join(", ")} está vacía` },
  );

  r.push(
    d.administradores > 0
      ? { ok: true, texto: `Administrador: ${d.administradores} cargado` }
      : { ok: false, texto: "Administrador: no hay ninguno en platform_admins. Se carga con un INSERT en SQL, a mano" },
  );

  r.push(
    d.googleActivo === true
      ? { ok: true, texto: "Login con Google: activo" }
      : d.googleActivo === false
        ? { ok: false, texto: "Login con Google: está apagado. Activalo en Supabase (Authentication > Providers)" }
        : { ok: false, texto: "Login con Google: no pude consultarlo, revisalo a mano en Supabase (Authentication > Providers)" },
  );

  return r;
}

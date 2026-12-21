"use server";

import { VERSION_TERMINOS } from "@/lib/legal/version";
import { createClient } from "@/lib/supabase/server";
import { canjearInvitacion } from "@/lib/tiendas/invitacion";
import { datosTiendaSchema, errorDeHandle, normalizarHandle, primerError } from "@/lib/tiendas/validacion";

const MENSAJES: Record<string, string> = {
  invitacion_vencida: "Esta invitación venció. Pedile una nueva a Tu Feria Live.",
  invitacion_usada: "Esta invitación ya se usó.",
  invitacion_invalida: "Esta invitación no es válida.",
  ya_tiene_tienda: "Ya tenés tu puesto.",
  handle_invalido: "Usá solo minúsculas, números y puntos (de 3 a 30).",
  sin_sesion: "Entrá con Google para abrir tu puesto.",
  terminos_sin_aceptar: "Para abrir tu puesto tenés que aceptar los términos.",
};

export async function abrirPuesto(
  token: string,
  datos: { name: string; handle: string; category: string; zone: string },
  acepta: boolean,
): Promise<{ ok: true; storeId: string } | { ok: false; error: string }> {
  if (acepta !== true) return { ok: false, error: MENSAJES.terminos_sin_aceptar! };
  const handle = normalizarHandle(datos.handle);
  const errorHandle = errorDeHandle(handle);
  if (errorHandle) return { ok: false, error: errorHandle };
  const r = datosTiendaSchema.safeParse(datos);
  if (!r.success) return { ok: false, error: primerError(r.error) };

  const supabase = await createClient();
  const canje = await canjearInvitacion(supabase, {
    token, handle, name: r.data.name, category: r.data.category, zone: r.data.zone,
    termsVersion: VERSION_TERMINOS,
  });
  if (!canje.ok) {
    if (canje.codigo === "handle_tomado") return { ok: false, error: `@${handle} ya está en uso. Probá con otro.` };
    return { ok: false, error: MENSAJES[canje.codigo] ?? "No se pudo guardar. Revisá tu conexión y probá de nuevo." };
  }
  return { ok: true, storeId: canje.storeId };
}

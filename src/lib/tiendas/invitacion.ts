import type { SupabaseClient } from "@supabase/supabase-js";
import { obtenerUsuarioId } from "@/lib/auth/sesion";
import { obtenerMiTienda } from "./datos";

export type ResultadoCanje = { ok: true; storeId: string } | { ok: false; codigo: string };

/**
 * Canjea la invitación. Si se cortó la conexión después de que la base guardó el puesto,
 * el reintento de la misma persona recibe su puesto en vez de "ya se usó".
 */
export async function canjearInvitacion(
  supabase: SupabaseClient,
  datos: { token: string; handle: string; name: string; category: string; zone: string; termsVersion: string },
): Promise<ResultadoCanje> {
  const { data, error } = await supabase.rpc("canjear_invitacion", {
    p_token: datos.token, p_handle: datos.handle, p_name: datos.name, p_category: datos.category, p_zone: datos.zone,
    p_terms_version: datos.termsVersion,
  });
  if (!error) return { ok: true, storeId: data as string };
  if (error.message === "invitacion_usada" || error.message === "ya_tiene_tienda") {
    const userId = await obtenerUsuarioId(supabase);
    const tienda = userId ? await obtenerMiTienda(supabase, userId) : null;
    if (tienda) return { ok: true, storeId: tienda.id };
  }
  return { ok: false, codigo: error.message };
}

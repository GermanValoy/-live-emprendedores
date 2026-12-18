import "server-only";
import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/supabase/env";

// Vercel lo llama una vez por día para que la base de Supabase no se duerma por falta de uso.
// No lleva "dynamic": con cacheComponents, leer la petición ya la hace dinámica.

function claveValida(recibida: string | null): boolean {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || recibida === null) return false;
  const esperada = Buffer.from(`Bearer ${secreto}`);
  const actual = Buffer.from(recibida);
  return actual.length === esperada.length && timingSafeEqual(actual, esperada);
}

export async function GET(request: Request): Promise<Response> {
  if (!claveValida(request.headers.get("authorization"))) {
    return new Response("No autorizado", { status: 401 });
  }

  const { url, publishableKey } = supabaseEnv();
  const supabase = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Solo despierta la base: nunca se devuelven las filas.
  const { error } = await supabase.from("stores").select("id").limit(1);
  if (error) return Response.json({ ok: false }, { status: 500 });
  return Response.json({ ok: true });
}

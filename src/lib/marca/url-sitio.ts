/**
 * La dirección completa del sitio, para que WhatsApp reciba links absolutos a la tarjeta.
 * Producción: la dirección principal de Vercel; vistas previas: la de esa vista previa; en la computadora: localhost.
 */
export function urlSitio(env: Record<string, string | undefined> = process.env): string {
  if (env.VERCEL_ENV === "production" && env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return "http://localhost:3000";
}

function normalizar(url: string): string {
  return url.trim().replace(/\/+$/, "").toLowerCase();
}

/** Frena las pruebas si la base a la que apuntan es la de producción. */
export function asegurarQueNoEsProduccion(env: Record<string, string | undefined>): void {
  const produccion = env.SUPABASE_URL_PRODUCCION;
  const pruebas = env.NEXT_PUBLIC_SUPABASE_URL;
  if (!produccion || !pruebas) return;
  if (normalizar(produccion) === normalizar(pruebas)) {
    throw new Error("Las pruebas apuntan a la base de PRODUCCIÓN. Revisá .env.local.");
  }
}

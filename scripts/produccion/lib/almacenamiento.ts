// Lo que la copia y la restauración comparten sobre Storage.
import type { SupabaseClient } from "@supabase/supabase-js";

export const BUCKETS = ["tienda-fotos", "comprobantes"];

// Todas las rutas de un bucket, entrando en cada carpeta.
export async function listarArchivos(cliente: SupabaseClient, bucket: string, prefijo = ""): Promise<string[]> {
  const rutas: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await cliente.storage.from(bucket).list(prefijo, { limit: 1000, offset });
    if (error) throw new Error(`No pude listar ${bucket}/${prefijo}: ${error.message}`);
    for (const e of data) {
      const ruta = prefijo ? `${prefijo}/${e.name}` : e.name;
      if (e.id === null) rutas.push(...(await listarArchivos(cliente, bucket, ruta)));
      else rutas.push(ruta);
    }
    if (data.length < 1000) break;
  }
  return rutas;
}

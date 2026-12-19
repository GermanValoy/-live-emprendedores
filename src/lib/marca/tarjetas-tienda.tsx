// Arma la tarjeta del puesto y la de una prenda con datos públicos (cliente público de Supabase, nunca la clave secreta).
import { formatARS } from "@/lib/format/plata";
import { fotoTarjeta, LADO_AVATAR, LADO_PRENDA, TarjetaPrenda, TarjetaPuesto, type DatosPuesto } from "@/lib/marca/tarjeta";
import { createClient } from "@/lib/supabase/server";
import { obtenerProducto, obtenerTiendaPorHandle } from "@/lib/tiendas/datos";
import type { Tienda } from "@/lib/tiendas/tipos";
import { handleDeRuta } from "@/lib/tiendas/validacion";

async function leerPuesto(segmento: string): Promise<{ tienda: Tienda; datos: DatosPuesto } | null> {
  const handle = handleDeRuta(segmento);
  const supabase = await createClient();
  const tienda = handle ? await obtenerTiendaPorHandle(supabase, handle) : null;
  if (!tienda) return null;
  const avatar = tienda.avatar_path ? await fotoTarjeta(tienda.avatar_path, "chica", LADO_AVATAR) : null;
  return { tienda, datos: { nombre: tienda.name, handle: tienda.handle, avatar } };
}

/** La tarjeta del puesto (también la del vivo), o null si el puesto no existe. */
export async function tarjetaPuesto(segmento: string) {
  const puesto = await leerPuesto(segmento);
  return puesto ? <TarjetaPuesto puesto={puesto.datos} /> : null;
}

/** La tarjeta de una prenda, o null si el puesto o la prenda no existe o la prenda está oculta. */
export async function tarjetaPrenda(segmento: string, id: string) {
  const puesto = await leerPuesto(segmento);
  if (!puesto) return null;
  const producto = await obtenerProducto(await createClient(), puesto.tienda.id, id);
  if (!producto || !producto.visible) return null;
  const foto = producto.fotos[0] ? await fotoTarjeta(producto.fotos[0].path, "grande", LADO_PRENDA) : null;
  return <TarjetaPrenda puesto={puesto.datos} prenda={{ nombre: producto.name, precio: formatARS(producto.price_cents), foto }} />;
}

import { ALT_TARJETA, responderTarjeta, TAMANO_TARJETA, TIPO_TARJETA } from "@/lib/marca/tarjeta";
import { tarjetaPrenda } from "@/lib/marca/tarjetas-tienda";

export const alt = ALT_TARJETA;
export const size = TAMANO_TARJETA;
export const contentType = TIPO_TARJETA;

/** La tarjeta de una prenda para WhatsApp: su foto, su nombre y su precio. */
export default async function Image({ params }: { params: Promise<{ handle: string; id: string }> }) {
  const { handle, id } = await params;
  return responderTarjeta(() => tarjetaPrenda(handle, id));
}

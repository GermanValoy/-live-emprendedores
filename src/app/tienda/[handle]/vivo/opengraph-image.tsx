import { ALT_TARJETA, responderTarjeta, TAMANO_TARJETA, TIPO_TARJETA } from "@/lib/marca/tarjeta";
import { tarjetaPuesto } from "@/lib/marca/tarjetas-tienda";

export const alt = ALT_TARJETA;
export const size = TAMANO_TARJETA;
export const contentType = TIPO_TARJETA;

/** La tarjeta del puesto para WhatsApp (sin "EN VIVO": WhatsApp guarda la vista previa un tiempo). */
export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return responderTarjeta(() => tarjetaPuesto(handle));
}

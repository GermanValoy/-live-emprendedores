import { ALT_TARJETA, responderTarjeta, TAMANO_TARJETA, TarjetaGeneral, TIPO_TARJETA } from "@/lib/marca/tarjeta";

export const alt = ALT_TARJETA;
export const size = TAMANO_TARJETA;
export const contentType = TIPO_TARJETA;

/** La tarjeta general para WhatsApp: el Inicio y toda página que no tiene una propia. */
export default function Image() {
  return responderTarjeta(async () => <TarjetaGeneral />);
}

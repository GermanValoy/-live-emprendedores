import type { EstadoPedido } from "@/lib/codigos/tipos";

/** Clases de Tailwind de la etiqueta de cada estado de un pedido (un solo mapa, lo comparten Mis compras y los pedidos de la feriante). */
export const COLOR_ESTADO: Record<EstadoPedido, string> = {
  por_pagar: "bg-limon/20 text-limon",
  pago_informado: "bg-limon/20 text-limon",
  en_revision: "bg-limon/20 text-limon",
  pagado: "bg-exito/20 text-exito",
  vencido: "bg-muted text-muted-foreground",
  anulado: "bg-muted text-muted-foreground",
};

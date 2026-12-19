import type { Pedido } from "./tipos";

export type ResumenVivo = { prendas: number; compradoras: number; cobradoCents: number; porCobrarCents: number };

/** Resume los pedidos de un vivo: no cuenta los vencidos ni anulados; separa lo cobrado de lo que falta cobrar. */
export function resumirVivo(pedidos: Pedido[]): ResumenVivo {
  const vigentes = pedidos.filter((p) => p.status !== "vencido" && p.status !== "anulado");
  const suma = (lista: Pedido[]) => lista.reduce((total, p) => total + p.total_cents, 0);
  return {
    prendas: vigentes.length,
    compradoras: new Set(vigentes.map((p) => p.buyer_id)).size,
    cobradoCents: suma(vigentes.filter((p) => p.status === "pagado")),
    porCobrarCents: suma(vigentes.filter((p) => p.status !== "pagado")),
  };
}

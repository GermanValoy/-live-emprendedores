import { describe, expect, it } from "vitest";
import type { Pedido } from "./tipos";
import { resumirVivo } from "./resumen-vivo";

function pedido(extra: Partial<Pedido>): Pedido {
  return { id: "p", buyer_id: "x", status: "por_pagar", total_cents: 0, ...extra } as Pedido;
}

describe("resumirVivo", () => {
  it("separa lo cobrado de lo que falta cobrar y no cuenta vencidos ni anulados", () => {
    const r = resumirVivo([
      pedido({ buyer_id: "a", status: "pagado", total_cents: 1_600_000 }),
      pedido({ buyer_id: "a", status: "pagado", total_cents: 800_000 }),
      pedido({ buyer_id: "b", status: "pago_informado", total_cents: 500_000 }),
      pedido({ buyer_id: "c", status: "por_pagar", total_cents: 300_000 }),
      pedido({ buyer_id: "d", status: "vencido", total_cents: 999_900 }),
      pedido({ buyer_id: "e", status: "anulado", total_cents: 999_900 }),
    ]);
    expect(r).toEqual({ prendas: 4, compradoras: 3, cobradoCents: 2_400_000, porCobrarCents: 800_000 });
  });

  it("sin pedidos vigentes da todo en cero", () => {
    expect(resumirVivo([pedido({ status: "vencido" })])).toEqual({ prendas: 0, compradoras: 0, cobradoCents: 0, porCobrarCents: 0 });
  });
});

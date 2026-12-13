import { describe, expect, it } from "vitest";
import { COLOR_ESTADO } from "@/lib/codigos/estados";
import type { EstadoPedido } from "@/lib/codigos/tipos";

const TODOS: EstadoPedido[] = ["por_pagar", "pago_informado", "en_revision", "pagado", "vencido", "anulado"];

describe("COLOR_ESTADO", () => {
  it("tiene clases para cada estado de pedido", () => {
    for (const e of TODOS) expect(COLOR_ESTADO[e].trim().length).toBeGreaterThan(0);
  });
  it("pagado es verde (éxito)", () => {
    expect(COLOR_ESTADO.pagado).toContain("exito");
  });
  it("lo pendiente es limón", () => {
    for (const e of ["por_pagar", "pago_informado", "en_revision"] as const) expect(COLOR_ESTADO[e]).toContain("limon");
  });
  it("vencido y anulado son grises", () => {
    for (const e of ["vencido", "anulado"] as const) expect(COLOR_ESTADO[e]).toContain("muted");
  });
});

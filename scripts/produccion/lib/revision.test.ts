import { describe, expect, it } from "vitest";
import { evaluarRevision, type DatosRevision } from "./revision";

const bien: DatosRevision = {
  migracionesAplicadas: 30,
  migracionesEsperadas: 30,
  buckets: ["tienda-fotos", "comprobantes"],
  tareasCron: ["cerrar-vivos-vencidos", "borrar-chat-viejo", "vencer-pedidos"],
  tablasTiempoReal: ["live_sessions", "chat_messages", "chat_silences", "live_codes", "claims", "orders"],
  filasConfig: { live_config: 1, chat_config: 1, code_config: 1, chat_blocked_words: 12 },
  administradores: 1,
  googleActivo: true,
};

describe("evaluarRevision", () => {
  it("todo bien da siete ✓", () => {
    const r = evaluarRevision(bien);
    expect(r).toHaveLength(7);
    expect(r.every((c) => c.ok)).toBe(true);
  });
  it("migraciones de menos dice cuántas faltan", () => {
    expect(evaluarRevision({ ...bien, migracionesAplicadas: 28 })[0]).toEqual({ ok: false, texto: expect.stringContaining("faltan 2") });
  });
  it("un bucket faltante se nombra", () => {
    expect(evaluarRevision({ ...bien, buckets: ["tienda-fotos"] })[1]?.texto).toContain("comprobantes");
  });
  it("una tarea automática faltante se nombra", () => {
    expect(evaluarRevision({ ...bien, tareasCron: ["vencer-pedidos"] })[2]).toMatchObject({ ok: false, texto: expect.stringContaining("cerrar-vivos-vencidos") });
  });
  it("una tabla del tiempo real faltante se nombra", () => {
    expect(evaluarRevision({ ...bien, tablasTiempoReal: bien.tablasTiempoReal.filter((t) => t !== "orders") })[3]?.texto).toContain("orders");
  });
  it("configuración vacía es ✗", () => {
    expect(evaluarRevision({ ...bien, filasConfig: { ...bien.filasConfig, code_config: 0 } })[4]).toMatchObject({ ok: false, texto: expect.stringContaining("code_config") });
  });
  it("sin administrador es ✗ y explica que se carga con SQL", () => {
    expect(evaluarRevision({ ...bien, administradores: 0 })[5]).toMatchObject({ ok: false, texto: expect.stringContaining("platform_admins") });
  });
  it("Google desconocido pide revisarlo a mano", () => {
    expect(evaluarRevision({ ...bien, googleActivo: null })[6]).toMatchObject({ ok: false, texto: expect.stringContaining("a mano") });
  });
});

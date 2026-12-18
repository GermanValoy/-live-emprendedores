import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const limit = vi.fn();
const select = vi.fn(() => ({ limit }));
const from = vi.fn(() => ({ select }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({ from })),
}));

import { GET } from "./route";

function pedido(authorization?: string) {
  return new Request("http://x/api/despierta", {
    headers: authorization === undefined ? {} : { authorization },
  });
}

describe("GET /api/despierta", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://supabase.test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publicable");
    vi.stubEnv("CRON_SECRET", "clave-de-prueba");
    limit.mockReset();
    from.mockClear();
    select.mockClear();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sin CRON_SECRET configurado responde 401 aunque manden algo", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const res = await GET(pedido("Bearer "));
    expect(res.status).toBe(401);
    expect(from).not.toHaveBeenCalled();
  });

  it("con clave equivocada responde 401 y no consulta la base", async () => {
    expect((await GET(pedido("Bearer otra-clave"))).status).toBe(401);
    expect((await GET(pedido("Bearer corta"))).status).toBe(401);
    expect((await GET(pedido())).status).toBe(401);
    expect(select).not.toHaveBeenCalled();
  });

  it("con la clave correcta consulta y responde { ok: true } sin filas", async () => {
    limit.mockResolvedValue({ data: [{ id: "secreto" }], error: null });
    const res = await GET(pedido("Bearer clave-de-prueba"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(from).toHaveBeenCalledWith("stores");
    expect(select).toHaveBeenCalledWith("id");
    expect(limit).toHaveBeenCalledWith(1);
  });

  it("si la base da error responde 500 { ok: false }", async () => {
    limit.mockResolvedValue({ data: null, error: { message: "caída" } });
    const res = await GET(pedido("Bearer clave-de-prueba"));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false });
  });
});

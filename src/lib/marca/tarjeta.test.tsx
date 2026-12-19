import { afterEach, describe, expect, it, vi } from "vitest";
import { responderTarjeta, TarjetaPuesto } from "./tarjeta";

const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47];

async function esPng(respuesta: Response) {
  expect(respuesta.status).toBe(200);
  expect(respuesta.headers.get("content-type")).toBe("image/png");
  const bytes = new Uint8Array(await respuesta.arrayBuffer());
  expect([...bytes.subarray(0, 4)]).toEqual(FIRMA_PNG);
}

describe("responderTarjeta", () => {
  afterEach(() => vi.restoreAllMocks());

  it("con datos arma la tarjeta propia y la guarda una hora", async () => {
    const respuesta = await responderTarjeta(async () => <TarjetaPuesto puesto={{ nombre: "Mica", handle: "mica", avatar: null }} />);
    expect(respuesta.headers.get("cache-control")).toContain("max-age=3600");
    await esPng(respuesta);
  });

  it("si el puesto no existe da la general, guardada poco tiempo", async () => {
    const respuesta = await responderTarjeta(async () => null);
    expect(respuesta.headers.get("cache-control")).toContain("max-age=60,");
    await esPng(respuesta);
  });

  it("si no cargan las letras igual responde un PNG (la general con la letra incluida)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const sinLetras = () => Promise.reject(new Error("no están las letras"));
    const respuesta = await responderTarjeta(
      async () => <TarjetaPuesto puesto={{ nombre: "Mica", handle: "mica", avatar: null }} />,
      sinLetras,
    );
    expect(respuesta.headers.get("cache-control")).toContain("max-age=60,");
    await esPng(respuesta);
  });
});

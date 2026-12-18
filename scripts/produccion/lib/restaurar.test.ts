import { describe, expect, it } from "vitest";
import { columnasDelEncabezado, compararConteos, puedeRestaurar, tipoDeArchivo, validarManifiesto } from "./restaurar";

const m = { version: 1, fecha: "2026-12-20T00:00:00Z", migraciones: 30, tablas: { "public.stores": 2 }, archivos: { "tienda-fotos": 3 } };

describe("restaurar", () => {
  it("acepta un manifiesto con las mismas migraciones", () => expect(validarManifiesto(m, 30)).toMatchObject({ ok: true }));
  it("rechaza migraciones distintas y dice los dos números", () => {
    const r = validarManifiesto(m, 31);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toMatch(/30.*31/);
  });
  it("rechaza algo que no es un manifiesto", () => expect(validarManifiesto({ hola: 1 }, 30).ok).toBe(false));
  it("rechaza conteos que no son números", () =>
    expect(validarManifiesto({ ...m, tablas: { "public.stores": "2" } }, 30).ok).toBe(false));
  it("se niega si el destino ya tiene usuarios", () =>
    expect(puedeRestaurar({ usuariosEnDestino: 4, destino: "produccion", vaciar: false }).ok).toBe(false));
  it("--vaciar no se permite en producción", () =>
    expect(puedeRestaurar({ usuariosEnDestino: 4, destino: "produccion", vaciar: true }).ok).toBe(false));
  it("--vaciar en pruebas sí", () => expect(puedeRestaurar({ usuariosEnDestino: 4, destino: "pruebas", vaciar: true }).ok).toBe(true));
  it("base vacía sí", () => expect(puedeRestaurar({ usuariosEnDestino: 0, destino: "produccion", vaciar: false }).ok).toBe(true));
  it("compararConteos lista solo las diferencias", () => {
    expect(compararConteos({ a: 1, b: 2 }, { a: 1, b: 3 })).toEqual(["b: la copia tenía 2 y quedaron 3"]);
    expect(compararConteos({ a: 1 }, { a: 1 })).toEqual([]);
  });
  it("compararConteos avisa si falta un conteo", () =>
    expect(compararConteos({ a: 1 }, {})).toEqual(["a: la copia tenía 1 y quedaron 0"]));
  it("lee las columnas del encabezado del CSV", () => {
    expect(columnasDelEncabezado("id,store_id,created_at\r")).toEqual(["id", "store_id", "created_at"]);
    expect(columnasDelEncabezado('id,"raro ""x""",b')).toEqual(["id", 'raro "x"', "b"]);
  });
  it("un encabezado vacío no sirve", () => expect(() => columnasDelEncabezado("")).toThrow());
  it("el tipo del archivo sale de la extensión", () => {
    expect(tipoDeArchivo("t/productos/a-400.webp")).toBe("image/webp");
    expect(tipoDeArchivo("t/perfil/a.JPG")).toBe("image/jpeg");
    expect(tipoDeArchivo("t/x.jpeg")).toBe("image/jpeg");
    expect(tipoDeArchivo("t/x.exe")).toBe("application/octet-stream");
  });
});

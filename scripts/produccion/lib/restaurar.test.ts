import { describe, expect, it } from "vitest";
import {
  columnasDelEncabezado,
  compararConteos,
  revisarClavesExternas,
  leerOpciones,
  puedeRestaurar,
  resumenFinal,
  tipoDeArchivo,
  validarManifiesto,
} from "./restaurar";

const m = { version: 1, fecha: "2026-12-20T00:00:00Z", migraciones: 30, tablas: { "public.stores": 2 }, archivos: { "tienda-fotos": 3 } };

describe("restaurar", () => {
  it("acepta un manifiesto con las mismas migraciones", () => expect(validarManifiesto(m, 30)).toMatchObject({ ok: true }));
  it("rechaza migraciones distintas y dice los dos números", () => {
    const r = validarManifiesto(m, 31);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toMatch(/30.*31/);
  });
  it("el mensaje de migraciones distintas dice qué hacer", () => {
    const r = validarManifiesto(m, 31);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toMatch(/hecha después de la última migración.*pedí ayuda/);
  });
  it("sin claves foráneas de otros esquemas, sigue", () => {
    expect(revisarClavesExternas([{ esquema: "public", tabla: "x", referida: "public.stores" }]).ok).toBe(true);
    expect(revisarClavesExternas([{ esquema: "auth", tabla: "identities", referida: "auth.users" }]).ok).toBe(true);
    expect(revisarClavesExternas([]).ok).toBe(true);
  });
  it("con una clave foránea de otro esquema, frena y la nombra", () => {
    const r = revisarClavesExternas([{ esquema: "extra", tabla: "notas", referida: "public.stores" }]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toMatch(/extra\.notas.*public\.stores/);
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
  it("lee las opciones, con --solo-archivos", () => {
    expect(leerOpciones(["C:/copia", "--destino", "produccion"])).toEqual({
      carpeta: "C:/copia",
      destino: "produccion",
      vaciar: false,
      soloArchivos: false,
    });
    expect(leerOpciones(["C:/copia", "--destino", "produccion", "--solo-archivos"])).toMatchObject({ soloArchivos: true });
  });
  it("rechaza opciones que faltan o sobran", () => {
    expect(typeof leerOpciones(["C:/copia"])).toBe("string");
    expect(typeof leerOpciones(["--destino", "pruebas"])).toBe("string");
    expect(typeof leerOpciones(["C:/copia", "--destino", "pruebas", "--otra"])).toBe("string");
    expect(leerOpciones(["C:/copia", "--destino", "pruebas", "--vaciar", "--solo-archivos"])).toMatch(/no se pueden usar juntas/);
  });
  const comando = "npm run copia:restaurar -- C:/copia --destino produccion --solo-archivos";
  it("resumen: todo bien", () => {
    const r = resumenFinal({ base: "restaurada", diferenciasTablas: [], diferenciasArchivos: [], fallas: [], vaciadoFallido: [], comandoRetomar: comando });
    expect(r.codigo).toBe(0);
    expect(r.lineas).toEqual(["✓ La base quedó restaurada.", "✓ Los archivos quedaron completos."]);
  });
  it("resumen: la base quedó pero faltan archivos, y dice cómo terminar", () => {
    const r = resumenFinal({
      base: "restaurada",
      diferenciasTablas: [],
      diferenciasArchivos: ["archivos tienda-fotos: la copia tenía 48 y quedaron 46"],
      fallas: [
        { bucket: "tienda-fotos", ruta: "a/1.webp", motivo: "x" },
        { bucket: "tienda-fotos", ruta: "a/2.webp", motivo: "x" },
        { bucket: "comprobantes", ruta: "b/1.webp", motivo: "x" },
      ],
      vaciadoFallido: [],
      comandoRetomar: comando,
    });
    expect(r.codigo).toBe(1);
    expect(r.lineas).toEqual([
      "✓ La base quedó restaurada.",
      "✗ Faltan 2 archivos de tienda-fotos.",
      "✗ Faltan 1 archivos de comprobantes.",
      `Para terminar de subir los archivos (sin tocar la base), corré: ${comando}`,
    ]);
  });
  it("resumen: avisa si no se pudo vaciar un bucket", () => {
    const r = resumenFinal({ base: "restaurada", diferenciasTablas: [], diferenciasArchivos: [], fallas: [], vaciadoFallido: ["comprobantes"], comandoRetomar: comando });
    expect(r.codigo).toBe(1);
    expect(r.lineas).toContain("✗ No pude vaciar comprobantes antes de subir: pueden haber quedado archivos viejos.");
  });
  it("resumen: tablas que no coinciden", () => {
    const r = resumenFinal({
      base: "restaurada",
      diferenciasTablas: ["public.users: la copia tenía 2 y quedaron 1"],
      diferenciasArchivos: [],
      fallas: [],
      vaciadoFallido: [],
      comandoRetomar: comando,
    });
    expect(r.codigo).toBe(1);
    expect(r.lineas[0]).toBe("✗ La base no coincide con la copia en 1 tablas (ver arriba).");
  });
  it("resumen: conteo de archivos distinto aunque ninguna subida falló", () => {
    const r = resumenFinal({
      base: "restaurada",
      diferenciasTablas: [],
      diferenciasArchivos: ["archivos comprobantes: la copia tenía 6 y quedaron 7"],
      fallas: [],
      vaciadoFallido: [],
      comandoRetomar: comando,
    });
    expect(r.codigo).toBe(1);
    expect(r.lineas).toContain("✗ Los archivos no coinciden con la copia (ver arriba).");
  });
  it("resumen con --solo-archivos no habla de la base", () => {
    const r = resumenFinal({ base: "salteada", diferenciasTablas: [], diferenciasArchivos: [], fallas: [], vaciadoFallido: [], comandoRetomar: comando });
    expect(r).toEqual({ codigo: 0, lineas: ["✓ Los archivos quedaron completos."] });
  });
});

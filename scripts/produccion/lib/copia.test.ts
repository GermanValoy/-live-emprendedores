import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { carpetaBase, columnasCopiables, conLimite, estaDentro, nombreCarpeta, rutaSegura } from "./copia";

describe("copia", () => {
  it("usa Documents si existe", () =>
    expect(carpetaBase("C:/Users/u", (p) => p.endsWith("Documents"))).toBe(
      path.join("C:/Users/u", "Documents", "TuFeriaLive-copias"),
    ));
  it("si no hay Documents, va directo en el home", () =>
    expect(carpetaBase("/home/u", () => false)).toBe(path.join("/home/u", "TuFeriaLive-copias")));
  it("nombra con la hora de Tucumán", () =>
    expect(nombreCarpeta(new Date("2026-12-20T02:30:00Z"))).toBe("2026-12-19_2330"));
  it("detecta una carpeta dentro del repo", () => {
    expect(estaDentro(path.join("C:/repo", "copias"), "C:/repo")).toBe(true);
    expect(estaDentro("C:/Users/u/Documents/TuFeriaLive-copias", "C:/repo")).toBe(false);
    expect(estaDentro("C:/repo-otro", "C:/repo")).toBe(false);
  });
  it("saca las columnas generadas (confirmed_at de auth.users)", () => {
    expect(
      columnasCopiables([
        { nombre: "id", generada: false },
        { nombre: "confirmed_at", generada: true },
      ]),
    ).toEqual(["id"]);
  });
  it("rutaSegura acepta nombres normales y rechaza los que se escapan", () => {
    expect(rutaSegura("C:/copia/archivos/b", "a/b.jpg")).toBe(path.join("C:/copia/archivos/b", "a", "b.jpg"));
    expect(() => rutaSegura("C:/copia/archivos/b", "a/../../x")).toThrow();
    expect(() => rutaSegura("C:/copia/archivos/b", "../x")).toThrow();
    expect(() => rutaSegura("C:/copia/archivos/b", "a//x")).toThrow();
    expect(() => rutaSegura("C:/copia/archivos/b", "a\\..\\x")).toThrow();
  });
  it("conLimite deja pasar lo que termina a tiempo", async () => {
    await expect(conLimite(Promise.resolve(7), 1000, "tardó")).resolves.toBe(7);
  });
  it("conLimite corta con un error claro lo que se cuelga", async () => {
    vi.useFakeTimers();
    try {
      const colgada = conLimite(new Promise(() => {}), 1000, "La base dejó de responder");
      const espera = expect(colgada).rejects.toThrow("La base dejó de responder");
      await vi.advanceTimersByTimeAsync(1000);
      await espera;
    } finally {
      vi.useRealTimers();
    }
  });
});

import { describe, expect, it } from "vitest";
import { COLORES, contraste } from "./colores";

describe("colores de la marca", () => {
  it("calcula el contraste WCAG", () => {
    expect(contraste("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
    expect(contraste("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
  });
  it.each([
    ["texto", "fondo"], ["texto", "berenjena"], ["texto", "berenjenaClara"],
    ["textoSuave", "fondo"], ["textoSuave", "berenjena"],
    ["limon", "fondo"], ["rosa", "fondo"], ["exito", "fondo"],
  ] as const)("%s sobre %s se lee (≥ 4,5)", (t, f) => {
    expect(contraste(COLORES[t], COLORES[f])).toBeGreaterThanOrEqual(4.5);
  });
  it("las letras blancas sobre el rojo fuerte se leen (≥ 4,5)", () => {
    expect(contraste("#FFFFFF", COLORES.vivoFuerte)).toBeGreaterThanOrEqual(4.5);
  });
});

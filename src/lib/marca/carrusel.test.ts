import { describe, expect, it } from "vitest";
import { destinoAvance, indiceVisible, siguiente } from "./carrusel";

describe("carrusel", () => {
  it("indiceVisible redondea y limita", () => {
    expect(indiceVisible(0, 226, 3)).toBe(0);
    expect(indiceVisible(230, 226, 3)).toBe(1);
    expect(indiceVisible(9999, 226, 3)).toBe(2);
    expect(indiceVisible(-50, 226, 3)).toBe(0);
    expect(indiceVisible(100, 0, 3)).toBe(0);
  });
  it("siguiente vuelve a 0 después del último", () => {
    expect(siguiente(2, 3)).toBe(0);
    expect(siguiente(0, 3)).toBe(1);
    expect(siguiente(0, 1)).toBe(0);
  });

  it("indiceVisible llega al último cuando el final del scroll es más corto que el paso", () => {
    // 2 tarjetas en 360 px: se puede desplazar solo 112
    expect(indiceVisible(0, 226, 2, 112)).toBe(0);
    expect(indiceVisible(112, 226, 2, 112)).toBe(1);
    // 3 tarjetas: máximo 338
    expect(indiceVisible(226, 226, 3, 338)).toBe(1);
    expect(indiceVisible(338, 226, 3, 338)).toBe(2);
    expect(indiceVisible(337.5, 226, 3, 338)).toBe(2);
  });

  it("destinoAvance avanza sin pasarse y da la vuelta al llegar al final", () => {
    expect(destinoAvance(0, 226, 2, 112)).toBe(112);
    expect(destinoAvance(112, 226, 2, 112)).toBe(0);
    expect(destinoAvance(0, 226, 3, 338)).toBe(226);
    expect(destinoAvance(226, 226, 3, 338)).toBe(338);
    expect(destinoAvance(338, 226, 3, 338)).toBe(0);
  });
});

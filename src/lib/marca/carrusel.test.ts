import { describe, expect, it } from "vitest";
import { indiceVisible, siguiente } from "./carrusel";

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
});

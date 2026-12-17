import { describe, expect, it } from "vitest";
import { coincide } from "./confirmar";

describe("coincide", () => {
  it("acepta la palabra exacta con espacios alrededor", () =>
    expect(coincide("  produccion \n", "produccion")).toBe(true));
  it("rechaza mayúsculas, tildes u otra palabra", () => {
    expect(coincide("Produccion", "produccion")).toBe(false);
    expect(coincide("producción", "produccion")).toBe(false);
    expect(coincide("si", "produccion")).toBe(false);
  });
});

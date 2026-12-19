import { describe, expect, it } from "vitest";
import { textosTarjeta } from "./textos-tarjeta";

describe("textosTarjeta", () => {
  it("puesto con descripción", () => {
    expect(textosTarjeta("puesto", { nombre: "La Ropería de Mica", descripcion: "Ropa usada linda" })).toEqual({
      title: "La Ropería de Mica en Tu Feria Live",
      description: "Ropa usada linda",
    });
  });
  it("puesto sin descripción", () => {
    expect(textosTarjeta("puesto", { nombre: "La Ropería de Mica", descripcion: null })).toEqual({
      title: "La Ropería de Mica en Tu Feria Live",
      description: "Mirá sus productos y sus vivos.",
    });
    expect(textosTarjeta("puesto", { nombre: "Mica", descripcion: "" }).description).toBe("Mirá sus productos y sus vivos.");
  });
  it("vivo", () => {
    expect(textosTarjeta("vivo", { nombre: "La Ropería de Mica" })).toEqual({
      title: "Vivo de La Ropería de Mica · Tu Feria Live",
      description: "Entrá a ver el vivo y comprá con un código.",
    });
  });
  it("prenda", () => {
    expect(textosTarjeta("prenda", { nombre: "La Ropería de Mica", prenda: "Vestido floreado" })).toEqual({
      title: "Vestido floreado · La Ropería de Mica en Tu Feria Live",
      description: "Mirá esta prenda en el puesto de La Ropería de Mica.",
    });
  });
});

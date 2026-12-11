// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GanasteFoto } from "./ganaste-foto";

describe("GanasteFoto", () => {
  it("sin foto no hay imagen y la píldora dice el código y el precio", () => {
    const { container } = render(<GanasteFoto fotoPath={null} etiqueta="ROJO" precioCentavos={800000} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("ROJO · $8.000");
  });

  it("con foto muestra la imagen, decorativa", () => {
    const { container } = render(<GanasteFoto fotoPath="a/b.jpg" etiqueta="ROJO" precioCentavos={800000} />);
    const img = container.querySelector("img");
    expect(img?.getAttribute("alt")).toBe("");
  });

  it("todo el bloque es decorativo y lleva 26 piezas de confeti solo si anima", () => {
    const { container, rerender } = render(<GanasteFoto fotoPath={null} etiqueta="ROJO" precioCentavos={800000} />);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelectorAll("[data-confeti]").length).toBe(26);
    rerender(<GanasteFoto fotoPath={null} etiqueta="ROJO" precioCentavos={800000} quieto />);
    expect(container.querySelectorAll("[data-confeti]").length).toBe(0);
  });
});

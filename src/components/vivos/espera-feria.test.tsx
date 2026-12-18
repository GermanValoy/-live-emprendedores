// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EsperaFeria } from "./espera-feria";

describe("EsperaFeria", () => {
  it("el espacio de «por venir» no se pierde entre las letras animadas", () => {
    const { container } = render(<EsperaFeria nombre="Puesto de prueba" termino />);
    const letras = Array.from(container.querySelectorAll(".espera-letra")).map((l) => l.textContent);
    // Cada letra va en su cajita (inline-block): un espacio común quedaría sin ancho.
    expect(letras).not.toContain(" ");
    expect(letras.join("")).toContain("por\u00A0venir!");
  });
});

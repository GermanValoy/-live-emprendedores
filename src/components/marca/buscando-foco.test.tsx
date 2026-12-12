// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BuscandoFoco } from "./buscando-foco";

describe("BuscandoFoco", () => {
  it("sin foto muestra el texto como estado y ninguna imagen", () => {
    const { container } = render(<BuscandoFoco texto="Romi vuelve en un momento" fotoPath={null} />);
    expect(screen.getByRole("status").textContent).toBe("Romi vuelve en un momento");
    expect(container.querySelector("img")).toBeNull();
  });

  it("con foto la muestra decorativa y sin desenfocarla", () => {
    const { container } = render(<BuscandoFoco texto="Romi se está reconectando" fotoPath="a/b.jpg" />);
    const img = container.querySelector("img");
    expect(img?.getAttribute("alt")).toBe("");
    expect(img?.className).not.toContain("blur");
  });

  it("lleva cuatro esquinas de visor, la de abajo a la derecha en limón", () => {
    const { container } = render(<BuscandoFoco texto="x" fotoPath={null} />);
    expect(container.querySelectorAll(".foco-esquina")).toHaveLength(4);
    expect(container.querySelector(".foco-esquina.border-limon")).toBeTruthy();
  });
});

// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Cargando } from "./cargando";
import { Esqueleto } from "./esqueleto";

describe("Cargando", () => {
  it("anuncia que está cargando", () => {
    render(<Cargando texto="Buscando puestos en vivo…" />);
    expect(screen.getByRole("status").textContent).toContain("Buscando puestos en vivo…");
  });

  it("sin texto igual se anuncia", () => {
    render(<Cargando />);
    expect(screen.getByRole("status", { name: "Cargando" })).toBeTruthy();
  });

  it("el toldo tiene 5 ondas", () => {
    const { container } = render(<Cargando />);
    expect(container.querySelectorAll(".toldo-ola")).toHaveLength(5);
  });
});

describe("Esqueleto", () => {
  it("es decorativo y lleva el brillo", () => {
    const { container } = render(<Esqueleto className="h-24" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.className).toContain("brillo-carga");
    expect(el.className).toContain("h-24");
  });
});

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

  it("tapa toda la pantalla, por encima de las barras (salvo en la muestra de /diseno)", () => {
    const { container, rerender } = render(<Cargando />);
    const capa = container.firstElementChild as HTMLElement;
    expect(capa.className).toContain("fixed inset-0 z-[90]");
    expect(capa.className).toContain("bg-background");
    rerender(<Cargando enLinea />);
    expect((container.firstElementChild as HTMLElement).className).not.toContain("fixed");
  });

  it("usa la misma animación de la apertura: el logo TFL y la marca", () => {
    const { container } = render(<Cargando />);
    expect(container.querySelector("svg.apertura-logo")).toBeTruthy();
    expect(container.querySelector(".apertura-palabra")?.textContent).toBe("tuferialive");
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

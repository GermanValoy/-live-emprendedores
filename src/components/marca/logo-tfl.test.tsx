// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LogoTfl } from "./logo-tfl";

describe("LogoTfl", () => {
  it("con título se anuncia como imagen", () => {
    render(<LogoTfl titulo="Tu Feria Live" />);
    expect(screen.getByRole("img", { name: "Tu Feria Live" })).toBeTruthy();
  });
  it("sin título queda oculto para lectores de pantalla", () => {
    const { container } = render(<LogoTfl />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });
  it("el punto de grabar late solo si está animado", () => {
    const { container } = render(<LogoTfl animado />);
    expect(container.querySelector(".logo-rec")?.getAttribute("class")).toContain("logo-late");
    const quieto = render(<LogoTfl />);
    expect(quieto.container.querySelector(".logo-rec")?.getAttribute("class")).not.toContain("logo-late");
  });

  it("el fondo es berenjena por defecto y se puede cambiar", () => {
    const a = render(<LogoTfl />);
    expect(a.container.querySelector("rect[rx='27']")?.getAttribute("fill")).toBe("#3A0E3F");
    const b = render(<LogoTfl fondo="#1E0820" />);
    expect(b.container.querySelector("rect[rx='27']")?.getAttribute("fill")).toBe("#1E0820");
  });
});

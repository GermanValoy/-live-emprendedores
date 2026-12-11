// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AroVivo } from "./aro-vivo";
import { EnVivo } from "./en-vivo";

describe("EnVivo", () => {
  it("dice EN VIVO", () => {
    const { container } = render(<EnVivo />);
    expect(container.textContent).toBe("EN VIVO");
  });

  it("con tiempo dice EN VIVO · tiempo", () => {
    const { container } = render(<EnVivo tiempo="12:34" />);
    expect(container.textContent).toBe("EN VIVO · 12:34");
  });

  it("lleva el logo animado y decorativo", () => {
    const { container } = render(<EnVivo chico />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(".logo-late")).toBeTruthy();
  });
});

describe("AroVivo", () => {
  it("en vivo gira y el contenido contragira", () => {
    const { container } = render(<AroVivo enVivo>hola</AroVivo>);
    expect(container.querySelector(".aro-vivo-gira")).toBeTruthy();
    expect(container.querySelector(".aro-vivo-contra")).toBeTruthy();
    expect(screen.getByText("hola")).toBeTruthy();
  });

  it("sin vivo no gira", () => {
    const { container } = render(<AroVivo enVivo={false}>hola</AroVivo>);
    expect(container.querySelector(".aro-vivo-gira")).toBeNull();
    expect(container.querySelector(".aro-vivo-contra")).toBeNull();
  });
});

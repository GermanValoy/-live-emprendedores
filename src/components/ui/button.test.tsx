// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "./button";

describe("Button", () => {
  it("la variante limón es la acción principal de la feriante", () => {
    render(<Button variant="limon">Nuevo código</Button>);
    expect(screen.getByRole("button", { name: "Nuevo código" }).className).toContain("bg-limon");
  });

  it("la variante vivo es roja y la de éxito confirma un pago", () => {
    render(
      <>
        <Button variant="vivo">Salir en vivo</Button>
        <Button variant="exito">Confirmar pago</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Salir en vivo" }).className).toContain("bg-vivo");
    expect(screen.getByRole("button", { name: "Confirmar pago" }).className).toContain("bg-exito");
  });
});

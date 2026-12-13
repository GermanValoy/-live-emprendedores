import { describe, expect, it } from "vitest";
import { debeMostrarApertura, hoyEnTucuman } from "./apertura";

describe("apertura", () => {
  it.each([
    [{ guardado: null, hoy: "2026-12-11", webdriver: false, reducirMovimiento: false }, true],
    [{ guardado: "2026-12-11", hoy: "2026-12-11", webdriver: false, reducirMovimiento: false }, false],
    [{ guardado: "2026-12-10", hoy: "2026-12-11", webdriver: false, reducirMovimiento: false }, true],
    [{ guardado: null, hoy: "2026-12-11", webdriver: true, reducirMovimiento: false }, false],
    [{ guardado: null, hoy: "2026-12-11", webdriver: false, reducirMovimiento: true }, false],
  ])("debeMostrarApertura(%o) = %s", (e, esperado) => expect(debeMostrarApertura(e)).toBe(esperado));

  it("el día cambia a medianoche de Tucumán, no de UTC", () => {
    expect(hoyEnTucuman(new Date("2026-12-12T02:30:00Z"))).toBe("2026-12-11");
    expect(hoyEnTucuman(new Date("2026-12-12T03:30:00Z"))).toBe("2026-12-12");
  });
});

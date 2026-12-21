import { describe, expect, it } from "vitest";
import { ACTUALIZADO_EL, EMAIL_CONTACTO, RESPONSABLE, VERSION_TERMINOS } from "./version";

describe("versión de los términos", () => {
  it("la fecha que se muestra sale de la versión", () => {
    expect(VERSION_TERMINOS).toBe("2026-12-21");
    expect(ACTUALIZADO_EL).toBe("21 de diciembre de 2026");
  });

  it("el responsable y el contacto", () => {
    expect(RESPONSABLE).toBe("Augusto German Valoy");
    expect(EMAIL_CONTACTO).toBe("tuferialive@gmail.com");
  });
});

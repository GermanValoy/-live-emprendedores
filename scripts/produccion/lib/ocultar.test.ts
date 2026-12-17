import { describe, expect, it } from "vitest";
import { ocultarSecretos } from "./ocultar";

describe("ocultarSecretos", () => {
  it("tapa direcciones postgres y postgresql", () => {
    expect(ocultarSecretos("falló postgres://a:b@h:5432/x y postgresql://c:d@h/y")).toBe(
      "falló postgresql://[OCULTO] y postgresql://[OCULTO]",
    );
  });
  it("tapa los valores de las claves dadas", () => {
    expect(ocultarSecretos("token sb_secret_abc listo", ["sb_secret_abc"])).toBe("token [OCULTO] listo");
  });
  it("ignora secretos vacíos", () => expect(ocultarSecretos("hola", [""])).toBe("hola"));
});

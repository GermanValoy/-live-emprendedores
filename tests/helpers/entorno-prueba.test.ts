import { describe, expect, it } from "vitest";
import { asegurarQueNoEsProduccion } from "./entorno-prueba";

describe("asegurarQueNoEsProduccion", () => {
  it("frena si la URL de pruebas es la de producción", () => {
    expect(() =>
      asegurarQueNoEsProduccion({
        NEXT_PUBLIC_SUPABASE_URL: "https://P.supabase.co/",
        SUPABASE_URL_PRODUCCION: "https://p.supabase.co",
      }),
    ).toThrow("Las pruebas apuntan a la base de PRODUCCIÓN");
  });

  it("deja pasar si son distintas", () => {
    expect(() =>
      asegurarQueNoEsProduccion({
        NEXT_PUBLIC_SUPABASE_URL: "https://t.supabase.co",
        SUPABASE_URL_PRODUCCION: "https://p.supabase.co",
      }),
    ).not.toThrow();
  });

  it("deja pasar si no se configuró la de producción", () => {
    expect(() =>
      asegurarQueNoEsProduccion({ NEXT_PUBLIC_SUPABASE_URL: "https://t.supabase.co" }),
    ).not.toThrow();
  });
});

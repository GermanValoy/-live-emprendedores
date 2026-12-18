import { describe, expect, it } from "vitest";
import { archivoDe, leerEntorno } from "./entorno";

describe("entorno", () => {
  it("lee las cuatro variables del contenido dado", () => {
    const e = leerEntorno(
      "produccion",
      "DATABASE_URL=postgresql://u:p@h/db\nNEXT_PUBLIC_SUPABASE_URL=https://x.supabase.co\nSUPABASE_SECRET_KEY=sb_secret_1\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_pub_1\n",
    );
    expect(e).toMatchObject({
      destino: "produccion",
      archivo: ".env.produccion.local",
      supabaseUrl: "https://x.supabase.co",
      secretKey: "sb_secret_1",
      publishableKey: "sb_pub_1",
      databaseUrl: "postgresql://u:p@h/db",
    });
  });
  it("si falta una variable, nombra el archivo y la variable pero no muestra valores", () => {
    const contenido = "DATABASE_URL=postgresql://u:clave@h/db\n";
    expect(() => leerEntorno("produccion", contenido)).toThrow(
      /Falta NEXT_PUBLIC_SUPABASE_URL en \.env\.produccion\.local/,
    );
    try {
      leerEntorno("produccion", contenido);
    } catch (e) {
      expect(String(e)).not.toContain("clave");
    }
  });
  it("pruebas usa .env.local", () => expect(archivoDe("pruebas")).toBe(".env.local"));
});

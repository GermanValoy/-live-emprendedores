import { describe, expect, it } from "vitest";
import { urlSitio } from "./url-sitio";

describe("urlSitio", () => {
  it("en producción usa la dirección principal", () => {
    expect(
      urlSitio({ VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "tuferialive.vercel.app", VERCEL_URL: "x-123.vercel.app" }),
    ).toBe("https://tuferialive.vercel.app");
  });
  it("en una vista previa usa la de la vista previa", () => {
    expect(urlSitio({ VERCEL_ENV: "preview", VERCEL_PROJECT_PRODUCTION_URL: "tuferialive.vercel.app", VERCEL_URL: "x-123.vercel.app" })).toBe(
      "https://x-123.vercel.app",
    );
  });
  it("sin Vercel usa localhost", () => {
    expect(urlSitio({})).toBe("http://localhost:3000");
  });
});

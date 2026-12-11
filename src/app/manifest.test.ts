import { expect, it } from "vitest";
import manifest from "./manifest";

it("el manifiesto usa el fondo de la marca", () => {
  expect(manifest().background_color).toBe("#1E0820");
  expect(manifest().theme_color).toBe("#1E0820");
});

it("el ícono maskable es un archivo aparte del ícono común", () => {
  const iconos = manifest().icons ?? [];
  const mask = iconos.filter((i) => i.purpose === "maskable");
  expect(mask.map((i) => i.src)).toEqual(["/icons/icon-maskable-512.png"]);
  expect(iconos.filter((i) => i.purpose === "any").length).toBe(2);
});

import { expect, it } from "vitest";
import manifest from "./manifest";

it("el manifiesto usa el fondo de la marca", () => {
  expect(manifest().background_color).toBe("#1E0820");
  expect(manifest().theme_color).toBe("#1E0820");
});

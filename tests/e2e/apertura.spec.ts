import { expect, test } from "@playwright/test";

test("la apertura sale una vez por día y se saltea tocando", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await page.goto("/");
  const capa = page.getByTestId("apertura");
  await expect(capa).toBeVisible();
  await capa.click();
  await expect(capa).toBeHidden();
  // El temporizador de 1,7 s no debe volver a mostrarla después del toque.
  await page.waitForTimeout(2500);
  await expect(capa).toBeHidden();
  await page.reload();
  await expect(capa).toBeHidden();
});

test("sin tocar, la apertura se va sola", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await page.goto("/");
  const capa = page.getByTestId("apertura");
  await expect(capa).toBeVisible();
  await expect(capa).toBeHidden({ timeout: 3000 });
});

test("con reducir movimiento no hay apertura", async ({ browser }) => {
  const contexto = await browser.newContext({ reducedMotion: "reduce" });
  const page = await contexto.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await page.goto("/");
  await expect(page.getByTestId("apertura")).toHaveCount(0);
  await contexto.close();
});

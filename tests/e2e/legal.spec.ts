import { expect, test } from "@playwright/test";

test("la política de privacidad se abre sin cuenta", async ({ page }) => {
  await page.goto("/privacidad");
  await expect(page.getByRole("heading", { level: 1, name: "Política de privacidad" })).toBeVisible();
  await expect(page.getByText("Augusto German Valoy").first()).toBeVisible();
  await expect(page.locator('a[href="mailto:tuferialive@gmail.com"]').first()).toBeVisible();
  await expect(page.getByText("Última actualización: 21 de diciembre de 2026")).toBeVisible();
  await expect(page.getByText("AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA")).toBeVisible();
  await expect(page.getByText("18 años").first()).toBeVisible();
});

test("los términos se abren sin cuenta", async ({ page }) => {
  await page.goto("/terminos");
  await expect(page.getByRole("heading", { level: 1, name: "Términos y condiciones" })).toBeVisible();
  await expect(page.getByText("Augusto German Valoy").first()).toBeVisible();
  await expect(page.getByText("tribunales de la provincia de Tucumán")).toBeVisible();
  await expect(page.getByText("no cobra comisión").first()).toBeVisible();
  await expect(page.getByText("nombre de la marca").first()).toBeVisible();
  await expect(page.getByText("18 años").first()).toBeVisible();
});

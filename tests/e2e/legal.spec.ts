import { expect, test } from "@playwright/test";
import { borrarUsuarioPrueba, crearUsuarioPrueba } from "../helpers/usuario-prueba";
import { cookiesDeSesion } from "./sesion";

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

test.describe("links a las páginas legales", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("el pie del Inicio lleva a privacidad y términos, también en el celular", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const pie = page.locator("footer");
    const privacidad = pie.getByRole("link", { name: "Privacidad", exact: true });
    const terminos = pie.getByRole("link", { name: "Términos", exact: true });
    await expect(privacidad).toBeInViewport();
    await expect(terminos).toBeInViewport();
    await terminos.click();
    await expect(page).toHaveURL(/\/terminos$/);
  });
});

test("sin sesión, el botón de entrar avisa que se aceptan los términos", async ({ page }) => {
  for (const ruta of ["/", "/seguidos", "/mis-compras"]) {
    await page.goto(ruta);
    await expect(page.getByText("Al entrar aceptás los Términos y la Política de privacidad")).toBeVisible();
  }
});

test("Mi cuenta muestra los links a privacidad y términos", async ({ page, context }) => {
  const usuario = await crearUsuarioPrueba({ nombre: "Legal E2E" });
  try {
    await context.addCookies(await cookiesDeSesion(usuario.sesion));
    await page.goto("/cuenta");
    await expect(page.getByRole("link", { name: "Privacidad", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Términos", exact: true })).toBeVisible();
  } finally {
    await borrarUsuarioPrueba(usuario.id);
  }
});

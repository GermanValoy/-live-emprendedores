import { expect, test } from "@playwright/test";
import { borrarUsuarioPrueba, clienteAdmin, crearUsuarioPrueba, type UsuarioPrueba } from "../helpers/usuario-prueba";
import { borrarCodigosDeTienda, borrarVivosDeTienda, crearTiendaPrueba, crearTransmisionPrueba, lanzarPrueba } from "../helpers/tiendas-prueba";

test("el inicio muestra la marca y el eslogan", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Tu Feria Live" })).toBeVisible();
  await expect(page.getByText("Vendé en vivo, sin que nadie te corte")).toBeVisible();
});

test("el inicio no tiene desplazamiento horizontal en el celular", async ({ page }) => {
  await page.goto("/");
  const desborda = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(desborda).toBe(false);
});

const SIN_VIVOS = "Ahora no hay nadie en vivo. Seguí a tus puestos favoritos.";

async function hayVivosAbiertos(): Promise<boolean> {
  const { data, error } = await clienteAdmin().from("live_sessions").select("id").is("ended_at", null);
  if (error) throw error;
  return (data ?? []).length > 0;
}

test("sin vivos", async ({ page }) => {
  // La base se comparte con las pruebas que abren vivos en paralelo: si hay uno abierto, no hay nada que comprobar.
  test.skip(await hayVivosAbiertos(), "La base compartida tiene vivos abiertos de otras pruebas.");
  await page.goto("/");
  try {
    await expect(page.getByText(SIN_VIVOS)).toBeVisible({ timeout: 10_000 });
  } catch (e) {
    // Otra prueba pudo abrir un vivo entre la lectura y la pantalla: ahí tampoco corresponde el texto.
    test.skip(await hayVivosAbiertos(), "Otra prueba abrió un vivo mientras se cargaba el Inicio.");
    throw e;
  }
});

test.describe("con un vivo", () => {
  let mica: UsuarioPrueba;
  let tienda: { id: string; handle: string };

  test.beforeEach(async () => {
    mica = await crearUsuarioPrueba({ nombre: "Mica Portada" });
    tienda = await crearTiendaPrueba(mica, { conProducto: true });
    const { error } = await clienteAdmin().from("stores").update({ name: "Mica Portada" }).eq("id", tienda.id);
    if (error) throw error;
    await crearTransmisionPrueba(tienda.id);
  });

  test.afterEach(async () => {
    await borrarCodigosDeTienda(tienda.id);
    await borrarVivosDeTienda(tienda.id);
    await borrarUsuarioPrueba(mica.id);
  });

  test("la tarjeta muestra el código que se está vendiendo", async ({ page }) => {
    const { data, error } = await mica.cliente.rpc("abrir_vivo", { p_store: tienda.id, p_device: crypto.randomUUID() });
    if (error) throw error;
    await page.goto("/");
    await expect(page.locator('[data-canal="listo"]')).toBeAttached({ timeout: 30_000 });
    const tarjeta = page.locator(`a[href="/@${tienda.handle}/vivo"]`).first();
    await expect(tarjeta).toBeVisible({ timeout: 30_000 });
    await expect(tarjeta.getByText("ROJO")).toHaveCount(0);
    await lanzarPrueba(mica.cliente, data as string, "rojo");
    await expect(tarjeta.getByText("ROJO", { exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(tarjeta.getByText("$8.000")).toBeVisible();
  });

  test("muestra el vivo y lo saca al terminar", async ({ page }) => {
    await page.goto("/");
    // Se espera al canal conectado: así el arranque llega por Realtime y no por la lectura inicial.
    await expect(page.locator('[data-canal="listo"]')).toBeAttached({ timeout: 30_000 });
    const { data, error } = await mica.cliente.rpc("abrir_vivo", { p_store: tienda.id, p_device: crypto.randomUUID() });
    if (error) throw error;
    const tarjeta = page.locator(`a[href="/@${tienda.handle}/vivo"]`).first();
    await expect(tarjeta).toBeVisible({ timeout: 30_000 });
    await expect(tarjeta.getByText("EN VIVO", { exact: true })).toBeVisible();
    await expect(tarjeta.getByText("Mica Portada")).toBeVisible();
    await expect(tarjeta.getByText("👁 0")).toBeVisible();
    await expect(page.getByText(SIN_VIVOS)).toHaveCount(0);
    const { error: e2 } = await mica.cliente.rpc("terminar_vivo", { p_vivo: data as string });
    if (e2) throw e2;
    await expect(page.locator(`a[href="/@${tienda.handle}/vivo"]`)).toHaveCount(0, { timeout: 30_000 });
  });

  test("si la feriante sale de la pantalla, la tarjeta dice que vuelve en un momento", async ({ page }) => {
    const dispositivo = crypto.randomUUID();
    const { data, error } = await mica.cliente.rpc("abrir_vivo", { p_store: tienda.id, p_device: dispositivo });
    if (error) throw error;
    const senal = async (fuera: boolean) => {
      const { error: e } = await mica.cliente.rpc("senal_vivo", {
        p_vivo: data as string, p_device: dispositivo, p_fuera: fuera, p_silenciada: false, p_mirando: 0,
      });
      if (e) throw e;
    };
    await page.goto("/");
    await expect(page.locator('[data-canal="listo"]')).toBeAttached({ timeout: 30_000 });
    const tarjeta = page.locator(`a[href="/@${tienda.handle}/vivo"]`).first();
    await expect(tarjeta.getByText("EN VIVO", { exact: true })).toBeVisible({ timeout: 30_000 });
    await senal(true);
    await expect(tarjeta.getByText("Vuelve en un momento")).toBeVisible({ timeout: 30_000 });
    await expect(tarjeta.getByText("EN VIVO", { exact: true })).toHaveCount(0);
    await senal(false);
    await expect(tarjeta.getByText("EN VIVO", { exact: true })).toBeVisible({ timeout: 30_000 });
  });

  test("si se corta la señal de la feriante, la tarjeta deja de decir EN VIVO", async ({ page }) => {
    const { error } = await mica.cliente.rpc("abrir_vivo", { p_store: tienda.id, p_device: crypto.randomUUID() });
    if (error) throw error;
    await page.clock.install();
    await page.goto("/");
    const tarjeta = page.locator(`a[href="/@${tienda.handle}/vivo"]`).first();
    await expect(tarjeta.getByText("EN VIVO", { exact: true })).toBeVisible({ timeout: 30_000 });
    // Se espera a que la página esté andando en el navegador: recién ahí mide el reloj (si no, toma la hora adelantada).
    await expect(page.locator('[data-canal="listo"]')).toBeAttached({ timeout: 30_000 });
    await page.waitForTimeout(500);
    // Sin señales nuevas: pasados los 40 s (el doble de cada cuánto llega la señal) se da por cortada.
    await page.clock.fastForward("00:45");
    await expect(tarjeta.getByText("Vuelve en un momento")).toBeVisible({ timeout: 15_000 });
  });

  test("con un solo vivo no hay carrusel", async ({ page }) => {
    const { error } = await mica.cliente.rpc("abrir_vivo", { p_store: tienda.id, p_device: crypto.randomUUID() });
    if (error) throw error;
    // La base se comparte: solo se comprueba si el de Mica es el único vivo abierto.
    const { data: abiertos, error: e2 } = await clienteAdmin().from("live_sessions").select("id").is("ended_at", null);
    if (e2) throw e2;
    test.skip((abiertos ?? []).length !== 1, "Hay otros vivos abiertos en la base compartida: habría carrusel.");
    await page.goto("/");
    await expect(page.locator(`a[href="/@${tienda.handle}/vivo"]`).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("carrusel-puntos")).toHaveCount(0);
  });

  test("un nombre de puesto larguísimo no desborda", async ({ page }) => {
    const { error } = await clienteAdmin().from("stores").update({ name: "Mica " + "Portada".repeat(7) }).eq("id", tienda.id);
    if (error) throw error;
    const { error: e2 } = await mica.cliente.rpc("abrir_vivo", { p_store: tienda.id, p_device: crypto.randomUUID() });
    if (e2) throw e2;
    await page.goto("/");
    await expect(page.locator(`a[href="/@${tienda.handle}/vivo"]`).first()).toBeVisible({ timeout: 30_000 });
    const desborda = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(desborda).toBe(false);
  });

  test("el puesto en vivo se indica en la lista de puestos", async ({ page }) => {
    const { error } = await mica.cliente.rpc("abrir_vivo", { p_store: tienda.id, p_device: crypto.randomUUID() });
    if (error) throw error;
    await page.goto("/");
    const puesto = page.locator("article", { has: page.locator(`a[href="/@${tienda.handle}"]`) });
    await expect(puesto.getByText("EN VIVO", { exact: true })).toBeVisible();
  });
});

import { expect, test } from "@playwright/test";
import { borrarChatDeTienda, borrarCodigosDeTienda, borrarFotosDeTienda, borrarVivosDeTienda, crearTiendaPrueba, crearTransmisionPrueba, publicarPrueba, reclamarPrueba } from "../helpers/tiendas-prueba";
import { borrarUsuarioPrueba, clienteAdmin, crearUsuarioPrueba, type UsuarioPrueba } from "../helpers/usuario-prueba";
import { cookiesDeSesion } from "./sesion";
import { ocultarAvisosDeNext } from "./next-dev";
import { responderVozVacia } from "./voz";

// Cámara falsa de Playwright; la transmisión apunta a cloudflare.invalid (no conecta, no hace falta).

const usuarios: UsuarioPrueba[] = [];
const tiendas: string[] = [];

test.beforeEach(async ({ context }) => {
  await responderVozVacia(context);
  await ocultarAvisosDeNext(context);
});

test.afterAll(async () => {
  for (const tiendaId of tiendas) {
    await borrarCodigosDeTienda(tiendaId);
    await borrarChatDeTienda(tiendaId);
    await borrarVivosDeTienda(tiendaId);
    await borrarFotosDeTienda(tiendaId);
  }
  for (const u of usuarios) await borrarUsuarioPrueba(u.id);
});

test("crear un código a mano, verlo vender y anularlo", async ({ page, context }) => {
  const mica = await crearUsuarioPrueba({ nombre: "Mica Códigos" });
  const caro = await crearUsuarioPrueba({ nombre: "Caro Compradora" });
  usuarios.push(mica, caro);
  const tienda = await crearTiendaPrueba(mica);
  tiendas.push(tienda.id);
  await crearTransmisionPrueba(tienda.id);
  await context.addCookies(await cookiesDeSesion(mica.sesion));

  await page.goto("/mi-puesto/vivo");
  await expect(page.getByText("EN VIVO", { exact: true })).toBeVisible({ timeout: 30_000 });

  await page.getByRole("button", { name: "+ Código", exact: true }).click();
  const lanzar = page.getByRole("button", { name: /^Lanzar código/ });
  await expect(lanzar).toBeDisabled();
  await page.getByLabel("Precio").fill("8000");
  await page.getByLabel("Código", { exact: true }).fill("rojo");
  await lanzar.click();
  await expect(page.getByText("Código ROJO · 0 de 1 vendidos")).toBeVisible({ timeout: 15_000 });

  // En un celular chico (360×640), con 3 mensajes largos: de arriba hacia abajo, los botones y avisos de arriba,
  // el chat, la tarjeta del código y el campo de escribir, sin pisarse.
  const { data: vivo, error: errorVivo } = await clienteAdmin().from("live_sessions").select("id").eq("store_id", tienda.id).is("ended_at", null).single();
  if (errorVivo) throw errorVivo;
  const largos = [
    "Hola Mica, ¿esa remera gris viene también en talle L o XL? La quiero para mi hermana que cumple años el sábado y necesito saber si llega a tiempo con el envío a Yerba Buena, gracias",
    "Yo también quiero saber los talles, y si se puede retirar por tu casa a la tarde después de las seis porque trabajo todo el día en el centro y no llego antes de esa hora, besos",
    "Qué lindos colores tenés hoy, ¿después vas a mostrar las camperas de abrigo que subiste ayer? Me interesa la verde con capucha, la del bolsillo grande adelante, si queda alguna",
  ];
  for (const texto of largos) await publicarPrueba(caro.id, vivo.id as string, texto);
  await expect(page.getByText(largos[2] as string)).toBeVisible({ timeout: 15_000 });
  await page.setViewportSize({ width: 360, height: 640 });
  const tarjeta = await page.getByRole("button", { name: "Opciones del código" }).locator("..").boundingBox();
  const lista = await page.getByRole("list", { name: "Chat del vivo" }).boundingBox();
  const campo = await page.getByRole("textbox", { name: "Mensaje" }).boundingBox();
  expect(tarjeta).not.toBeNull();
  expect(lista).not.toBeNull();
  expect(campo).not.toBeNull();
  expect((lista?.y ?? 0) + (lista?.height ?? 0)).toBeLessThanOrEqual(tarjeta?.y ?? 0);
  expect((tarjeta?.y ?? 0) + (tarjeta?.height ?? 0)).toBeLessThanOrEqual(campo?.y ?? 0);
  // El mensaje más nuevo se ve entero (lo que no entra se corta arriba, no abajo).
  const ultimo = await page.getByText(largos[2] as string).boundingBox();
  expect((ultimo?.y ?? 0) + (ultimo?.height ?? 0)).toBeLessThanOrEqual((lista?.y ?? 0) + (lista?.height ?? 0) + 1);
  const abajoDe = async (caja: { y: number; height: number } | null) => {
    expect(caja).not.toBeNull();
    expect(lista?.y ?? 0).toBeGreaterThanOrEqual((caja?.y ?? 0) + (caja?.height ?? 0));
  };
  await abajoDe(await page.getByRole("button", { name: "Cambiar cámara" }).boundingBox());
  await abajoDe(await page.getByTestId("avisos-estudio").boundingBox());
  const reconectando = page.getByRole("status").filter({ hasText: /^(Conectando|Reconectando)…$/ });
  if (await reconectando.count()) await abajoDe(await reconectando.boundingBox());

  const { data } = await clienteAdmin().from("live_codes").select("id, photo_path").eq("store_id", tienda.id);
  expect(data).toHaveLength(1);
  expect(data?.[0]?.photo_path).toMatch(new RegExp(`^${tienda.id}/codigos/`));
  await reclamarPrueba(caro.id, data?.[0]?.id as string, "Caro C.");
  await expect(page.getByText("Código ROJO · Agotado")).toBeVisible({ timeout: 15_000 });

  await page.getByRole("button", { name: "Opciones del código" }).click();
  await page.getByRole("button", { name: "Ver quién lo ganó" }).click();
  await expect(page.getByText("Caro C.")).toBeVisible();
  await page.getByRole("button", { name: "Anular reclamo" }).click();
  await expect(page.getByText("Caro C.")).toHaveCount(0, { timeout: 15_000 });
  await page.getByRole("button", { name: "Volver" }).click();

  await page.getByRole("button", { name: "Anular código" }).click();
  await page.getByRole("button", { name: "Sí, anular código" }).click();
  await expect(page.getByRole("button", { name: "Opciones del código" })).toHaveCount(0, { timeout: 15_000 });

  await page.getByRole("button", { name: "+ Código", exact: true }).click();
  await page.getByLabel("Precio").fill("5000");
  await page.getByLabel("Código", { exact: true }).fill("rojo");
  await page.getByRole("button", { name: /^Lanzar código/ }).click();
  await expect(page.getByText("Ya usaste ROJO en este vivo.")).toBeVisible({ timeout: 15_000 });
});

test("la voz arranca prendida al salir en vivo y se puede apagar y prender", async ({ page, context }) => {
  const sofi = await crearUsuarioPrueba({ nombre: "Sofi Voz" });
  usuarios.push(sofi);
  const tienda = await crearTiendaPrueba(sofi);
  tiendas.push(tienda.id);
  await crearTransmisionPrueba(tienda.id);
  await context.addCookies(await cookiesDeSesion(sofi.sesion));

  await page.goto("/mi-puesto/vivo");
  await expect(page.getByText("EN VIVO", { exact: true })).toBeVisible({ timeout: 30_000 });

  const voz = page.getByRole("button", { name: "Escuchar códigos" });
  await expect(voz).toBeVisible();
  await expect(voz).toHaveAttribute("aria-pressed", "true");
  await voz.click();
  await expect(voz).toHaveAttribute("aria-pressed", "false");
  await voz.click();
  await expect(voz).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "+ Código", exact: true })).toBeVisible();
});

test("si el navegador no deja escuchar el micrófono, la voz se apaga y el vivo sigue", async ({ page, context }) => {
  const lu = await crearUsuarioPrueba({ nombre: "Lu Sin Voz" });
  usuarios.push(lu);
  const tienda = await crearTiendaPrueba(lu);
  tiendas.push(tienda.id);
  await crearTransmisionPrueba(tienda.id);
  await context.addCookies(await cookiesDeSesion(lu.sesion));
  // Como Firefox cuando la frecuencia de la pista no coincide con la del AudioContext.
  await page.addInitScript(() => {
    AudioContext.prototype.createMediaStreamSource = () => {
      throw new DOMException("Frecuencia distinta", "NotSupportedError");
    };
  });

  await page.goto("/mi-puesto/vivo");
  await expect(page.getByText("EN VIVO", { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Este celular no deja escuchar la voz. Usá + Nuevo código.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Escuchar códigos" })).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("button", { name: "+ Código", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Lanzar código/ })).toBeVisible();
  await expect(page.getByText("EN VIVO", { exact: true })).toBeVisible();
});

import { expect, test, type APIRequestContext } from "@playwright/test";
import { borrarUsuarioPrueba, clienteAdmin, crearUsuarioPrueba, type UsuarioPrueba } from "../helpers/usuario-prueba";
import { crearTiendaPrueba, handleAleatorio } from "../helpers/tiendas-prueba";

// WhatsApp pide la página como robot: Next le manda los datos de la vista previa dentro del <head>.
const WHATSAPP = { "user-agent": "WhatsApp/2.24.1.0 A" };

let feriante: UsuarioPrueba;
let tienda: { id: string; handle: string };
let prendaId: string;
let ocultaId: string;

test.beforeAll(async () => {
  feriante = await crearUsuarioPrueba({ nombre: "Mica Tarjeta" });
  tienda = await crearTiendaPrueba(feriante, { conProducto: true });
  const admin = clienteAdmin();
  await admin.from("stores").update({ name: "La Ropería de Mica", description: null }).eq("id", tienda.id);
  const { data: prenda } = await admin.from("products").select("id").eq("store_id", tienda.id).single();
  prendaId = prenda!.id as string;
  const { data: oculta, error } = await admin
    .from("products")
    .insert({ store_id: tienda.id, name: "Prenda escondida", price_cents: 500000, quantity: 1, visible: false })
    .select("id")
    .single();
  if (error) throw error;
  ocultaId = oculta.id as string;
});

test.afterAll(async () => {
  if (feriante) await borrarUsuarioPrueba(feriante.id);
});

/** El <head> de la página tal como lo recibe WhatsApp. */
async function cabecera(request: APIRequestContext, ruta: string): Promise<string> {
  const respuesta = await request.get(ruta, { headers: WHATSAPP });
  expect(respuesta.status()).toBe(200);
  const html = await respuesta.text();
  return html.slice(0, html.indexOf("</head>"));
}

function meta(head: string, propiedad: string): string | null {
  const encontrado = head.match(new RegExp(`<meta property="${propiedad}" content="([^"]*)"`));
  return encontrado?.[1] ? encontrado[1].replaceAll("&amp;", "&") : null;
}

/** La tarjeta propia se guarda una hora; la general (puesto o prenda que no está), un minuto. */
async function esPng(request: APIRequestContext, url: string, tarjeta: "propia" | "general") {
  const respuesta = await request.get(url);
  expect(respuesta.status()).toBe(200);
  expect(respuesta.headers()["content-type"]).toContain("image/png");
  expect(respuesta.headers()["cache-control"]).toContain(tarjeta === "propia" ? "max-age=3600" : "max-age=60,");
}

test("el puesto, el vivo y la prenda traen título y tarjeta con dirección completa", async ({ request }) => {
  test.setTimeout(120_000);
  const casos = [
    { ruta: `/@${tienda.handle}`, titulo: "La Ropería de Mica en Tu Feria Live" },
    { ruta: `/@${tienda.handle}/vivo`, titulo: "Vivo de La Ropería de Mica · Tu Feria Live" },
    { ruta: `/@${tienda.handle}/p/${prendaId}`, titulo: "Vestido de prueba · La Ropería de Mica en Tu Feria Live" },
  ];
  for (const { ruta, titulo } of casos) {
    const head = await cabecera(request, ruta);
    expect(meta(head, "og:title"), ruta).toBe(titulo);
    const imagen = meta(head, "og:image");
    expect(imagen, ruta).toMatch(/^https?:\/\//);
    await esPng(request, imagen!, "propia");
  }
});

test("la página del puesto no muestra el alias ni el titular", async ({ request }) => {
  const respuesta = await request.get(`/@${tienda.handle}`, { headers: WHATSAPP });
  const html = await respuesta.text();
  expect(html).not.toContain("prueba.alias");
  expect(html).not.toContain("Titular Prueba");
});

test("un puesto que no existe y una prenda escondida dan la tarjeta general", async ({ request }) => {
  for (const ruta of [`/@${handleAleatorio("no-existe")}`, `/@${tienda.handle}/p/${ocultaId}`]) {
    const imagen = meta(await cabecera(request, ruta), "og:image");
    expect(imagen, ruta).toMatch(/^https?:\/\//);
    await esPng(request, imagen!, "general");
  }
});

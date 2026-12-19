// La tarjeta de la marca que muestra WhatsApp al compartir un link (ImageResponse de next/og).
// ImageResponse dibuja con Satori: solo flexbox y una parte del CSS (nada de grid ni clases).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";
import sharp from "sharp";
import { urlFoto, type TamanoFoto } from "@/lib/fotos/rutas";
import { COLORES } from "@/lib/marca/colores";

export const TAMANO_TARJETA = { width: 1200, height: 630 };
export const TIPO_TARJETA = "image/png";
export const ALT_TARJETA = "Tu Feria Live";

/** Tope para leer los datos y bajar las fotos: pasado este tiempo, sale la tarjeta general. */
const TIEMPO_MAXIMO_MS = 6000;
const FOTO_MAXIMO_MS = 4000;
/** Lado en px de la foto del puesto y de la foto grande de la prenda en la tarjeta. */
export const LADO_AVATAR = 250;
export const LADO_PRENDA = 404;

/** WebP, JPEG o PNG, mirando los primeros bytes del archivo (no el nombre ni lo que dice el servidor). */
function esFotoComun(b: Buffer): boolean {
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP";
  return jpeg || png || webp;
}

let letras: Promise<{ name: string; data: Buffer; weight: 600 | 800; style: "normal" }[]> | null = null;

/** Bricolage Grotesque (licencia OFL, en src/app/fonts), leída una sola vez. */
function letrasTarjeta() {
  letras ??= Promise.all(
    ([[600, "BricolageGrotesque-SemiBold.ttf"], [800, "BricolageGrotesque-ExtraBold.ttf"]] as const).map(async ([weight, archivo]) => ({
      name: "Bricolage",
      data: await readFile(join(process.cwd(), "src/app/fonts", archivo)),
      weight,
      style: "normal" as const,
    })),
  ).catch((error) => {
    letras = null;
    throw error;
  });
  return letras;
}

/**
 * Baja una foto pública del puesto, la recorta en un cuadrado de `lado` px y la pasa a JPEG
 * (ImageResponse no dibuja WebP, que es el formato de casi todas las fotos). Si no carga, falla.
 */
export async function fotoTarjeta(path: string, tamano: TamanoFoto, lado: number): Promise<string> {
  const respuesta = await fetch(urlFoto(path, tamano), { signal: AbortSignal.timeout(FOTO_MAXIMO_MS) });
  if (!respuesta.ok) throw new Error(`La foto no cargó (${respuesta.status})`);
  const original = Buffer.from(await respuesta.arrayBuffer());
  // Solo fotos comunes: nada de SVG ni otros formatos que pudieran venir con otro nombre.
  if (!esFotoComun(original)) throw new Error("La foto no es WebP, JPEG ni PNG");
  const jpeg = await sharp(original, { limitInputPixels: 4096 * 4096 })
    .resize(lado, lado, { fit: "cover" })
    .jpeg({ quality: 85 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

/** Logo Visor TFL como SVG suelto (misma geometría que src/components/marca/logo-tfl.tsx). */
function logoSvg(): string {
  const p = 32 / 5;
  const rayas = Array.from({ length: 5 }, (_, i) => {
    const color = i % 2 ? COLORES.limon : COLORES.lapacho;
    const x = 21 + i * p;
    return `<rect x="${x}" y="33" width="${p}" height="10" fill="${color}"/><circle cx="${x + p / 2}" cy="43" r="${p / 2}" fill="${color}"/>`;
  }).join("");
  const esquina = (d: string) =>
    `<path d="${d}" fill="none" stroke="${COLORES.texto}" stroke-opacity="0.5" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">`,
    `<rect width="120" height="120" rx="27" fill="${COLORES.berenjena}"/>`,
    esquina("M14 26 V14 H26"),
    esquina("M14 92 V104 H26"),
    `<rect x="32.5" y="37" width="9" height="67" rx="1.5" fill="${COLORES.texto}"/>`,
    rayas,
    `<g fill="${COLORES.texto}"><rect x="58" y="33" width="9" height="71" rx="1.5"/><rect x="58" y="33" width="22" height="9" rx="1.5"/><rect x="58" y="63" width="17" height="8.5" rx="1.5"/></g>`,
    `<path d="M90 38 V99 H106" fill="none" stroke="${COLORES.limon}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<circle cx="104" cy="16" r="8" fill="${COLORES.vivo}" fill-opacity="0.25"/>`,
    `<circle cx="104" cy="16" r="4.6" fill="${COLORES.vivo}"/>`,
    `</svg>`,
  ].join("");
}

const LOGO = `data:image/svg+xml;base64,${Buffer.from(logoSvg()).toString("base64")}`;

function Logo({ tamano }: { tamano: number }) {
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- ImageResponse dibuja <img>, no hay next/image
  return <img src={LOGO} width={tamano} height={tamano} />;
}

/** El toldo de rayas lapacho y limón, con los bordes redondeados como en el logo. */
function Toldo() {
  const ancho = 60;
  return (
    <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: TAMANO_TARJETA.width }}>
      {Array.from({ length: TAMANO_TARJETA.width / ancho }, (_, i) => (
        <div
          key={i}
          style={{
            width: ancho,
            height: 78,
            backgroundColor: i % 2 ? COLORES.limon : COLORES.lapacho,
            borderBottomLeftRadius: ancho / 2,
            borderBottomRightRadius: ancho / 2,
          }}
        />
      ))}
    </div>
  );
}

function Lienzo({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: COLORES.fondo,
        color: COLORES.texto,
        fontFamily: "Bricolage",
        padding: "126px 72px 52px",
      }}
    >
      <Toldo />
      {children}
    </div>
  );
}

/** Abajo a la izquierda: el logo y "Tu Feria Live". */
function Firma() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: "auto" }}>
      <Logo tamano={72} />
      <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>Tu Feria Live</div>
    </div>
  );
}

/** El tamaño de letra del nombre según su largo (hasta 60 letras), para que entre en dos renglones. */
function letraNombre(nombre: string, grande: number): number {
  if (nombre.length <= 16) return grande;
  if (nombre.length <= 28) return Math.round(grande * 0.82);
  if (nombre.length <= 40) return Math.round(grande * 0.68);
  return Math.round(grande * 0.58);
}

const UN_RENGLON = { display: "block", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" } as const;
const DOS_RENGLONES = { display: "block", overflow: "hidden", lineClamp: 2, wordBreak: "break-word", lineHeight: 1.05 } as const;

function Avatar({ foto, nombre, tamano }: { foto: string | null; nombre: string; tamano: number }) {
  const caja = { width: tamano, height: tamano, borderRadius: tamano / 2, border: `${Math.round(tamano / 28)}px solid ${COLORES.berenjenaClara}`, flexShrink: 0 };
  if (foto) {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- ImageResponse dibuja <img>
    return <img src={foto} width={tamano} height={tamano} style={{ ...caja, objectFit: "cover" }} />;
  }
  return (
    <div
      style={{
        ...caja,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: COLORES.berenjenaClara,
        color: COLORES.limon,
        fontSize: Math.round(tamano * 0.46),
        fontWeight: 800,
      }}
    >
      {nombre.charAt(0).toUpperCase()}
    </div>
  );
}

export type DatosPuesto = { nombre: string; handle: string; avatar: string | null };
export type DatosPrenda = { nombre: string; precio: string; foto: string | null };

/** La tarjeta general (el Inicio y todo lo que no tiene una propia): logo y eslogan. */
export function TarjetaGeneral() {
  return (
    <Lienzo>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexGrow: 1, gap: 26 }}>
        <Logo tamano={200} />
        <div style={{ display: "flex", fontSize: 104, fontWeight: 800, lineHeight: 1 }}>Tu Feria Live</div>
        <div style={{ display: "flex", fontSize: 42, fontWeight: 600, color: COLORES.textoSuave }}>Vendé en vivo, sin que nadie te corte</div>
      </div>
    </Lienzo>
  );
}

/** La tarjeta del puesto (y de su vivo): foto, nombre y @usuario. */
export function TarjetaPuesto({ puesto }: { puesto: DatosPuesto }) {
  return (
    <Lienzo>
      <div style={{ display: "flex", alignItems: "center", gap: 52, flexGrow: 1 }}>
        <Avatar foto={puesto.avatar} nombre={puesto.nombre} tamano={LADO_AVATAR} />
        <div style={{ display: "flex", flexDirection: "column", gap: 16, width: 760 }}>
          <div style={{ ...DOS_RENGLONES, fontSize: letraNombre(puesto.nombre, 92), fontWeight: 800 }}>{puesto.nombre}</div>
          <div style={{ ...UN_RENGLON, fontSize: 42, fontWeight: 600, color: COLORES.textoSuave }}>{`@${puesto.handle}`}</div>
        </div>
      </div>
      <Firma />
    </Lienzo>
  );
}

/** La tarjeta de una prenda: la foto grande a la derecha; el puesto, la prenda y su precio a la izquierda. */
export function TarjetaPrenda({ puesto, prenda }: { puesto: DatosPuesto; prenda: DatosPrenda }) {
  const lado = LADO_PRENDA;
  return (
    <Lienzo>
      <div style={{ display: "flex", flexGrow: 1, gap: 48 }}>
        <div style={{ display: "flex", flexDirection: "column", width: 604 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <Avatar foto={puesto.avatar} nombre={puesto.nombre} tamano={88} />
            <div style={{ display: "flex", flexDirection: "column", width: 496 }}>
              <div style={{ ...UN_RENGLON, fontSize: 36, fontWeight: 800 }}>{puesto.nombre}</div>
              <div style={{ ...UN_RENGLON, fontSize: 28, fontWeight: 600, color: COLORES.textoSuave }}>{`@${puesto.handle}`}</div>
            </div>
          </div>
          <div style={{ ...DOS_RENGLONES, fontSize: letraNombre(prenda.nombre, 64), fontWeight: 800, marginTop: 30 }}>{prenda.nombre}</div>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 800, color: COLORES.limon, marginTop: 12 }}>{prenda.precio}</div>
          <Firma />
        </div>
        {prenda.foto ? (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- ImageResponse dibuja <img>
          <img src={prenda.foto} width={lado} height={lado} style={{ width: lado, height: lado, borderRadius: 36, objectFit: "cover", flexShrink: 0 }} />
        ) : (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: lado,
              height: lado,
              borderRadius: 36,
              backgroundColor: COLORES.berenjena,
              flexShrink: 0,
            }}
          >
            <Logo tamano={160} />
          </div>
        )}
      </div>
    </Lienzo>
  );
}

async function conTiempoMaximo<T>(promesa: Promise<T>, ms: number): Promise<T> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promesa,
      new Promise<never>((_, rechazar) => {
        reloj = setTimeout(() => rechazar(new Error("La tarjeta tardó demasiado")), ms);
      }),
    ]);
  } finally {
    clearTimeout(reloj);
  }
}

type CargarLetras = typeof letrasTarjeta;

async function dibujar(elemento: ReactElement, cargarLetras: CargarLetras | null): Promise<ArrayBuffer> {
  // Sin `fonts`, ImageResponse usa la letra que trae incluida: es el último recurso si las nuestras no cargan.
  const imagen = new ImageResponse(elemento, cargarLetras ? { ...TAMANO_TARJETA, fonts: await cargarLetras() } : TAMANO_TARJETA);
  return imagen.arrayBuffer();
}

/**
 * Arma la tarjeta y la devuelve como PNG. Si `armar` devuelve null (el puesto o la prenda no existe o está oculta),
 * tarda demasiado o falla cualquier cosa, devuelve la tarjeta general: WhatsApp nunca recibe un error.
 * Si tampoco cargan las letras, la general sale con la letra incluida en ImageResponse.
 * `cargarLetras` solo se cambia en las pruebas.
 */
export async function responderTarjeta(
  armar: () => Promise<ReactElement | null>,
  cargarLetras: CargarLetras = letrasTarjeta,
): Promise<Response> {
  let png: ArrayBuffer | null = null;
  try {
    const elemento = await conTiempoMaximo(armar(), TIEMPO_MAXIMO_MS);
    if (elemento) png = await dibujar(elemento, cargarLetras);
  } catch (error) {
    console.error("No se pudo armar la tarjeta; va la general.", error);
  }
  const propia = png !== null;
  if (png === null) {
    try {
      png = await dibujar(<TarjetaGeneral />, cargarLetras);
    } catch (error) {
      console.error("No se pudo dibujar la tarjeta general con nuestras letras; va con la letra incluida.", error);
      png = await dibujar(<TarjetaGeneral />, null);
    }
  }
  return new Response(png, {
    headers: {
      "content-type": TIPO_TARJETA,
      // La general por un error se guarda poco tiempo, para que la propia aparezca apenas se pueda armar.
      "cache-control": propia ? "public, max-age=3600, s-maxage=3600" : "public, max-age=60, s-maxage=60",
    },
  });
}

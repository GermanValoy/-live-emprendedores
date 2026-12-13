// Logo "Puesto de bolsillo": un celular con toldo de feria y el punto del vivo.
// Uso: node docs/marca/generar-puesto.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const aqui = path.dirname(fileURLToPath(import.meta.url));
const fuentes = path.join(process.env.USERPROFILE, ".claude/skills/canvas-design/canvas-fonts");
const urlFuente = (f) => pathToFileURL(path.join(fuentes, f)).href;

const C = { lapacho: "#B0135F", limon: "#F5D90A", noche: "#20131C", pantalla: "#3A2230", papel: "#FBF6F8", vivo: "#FF3B30" };

let n = 0;
// Marca en una caja de 120×120, centrada en (cx, cy) con lado `t`.
export function marca({ cx = 60, cy = 60, t = 120, rayaA = C.lapacho, rayaB = C.limon, cuerpo = C.noche, pantalla = C.pantalla, punto = C.vivo, inclinacion = -9, animado = false } = {}) {
  const id = `toldo${n++}`;
  const e = t / 120;
  const tr = `translate(${cx - 60 * e} ${cy - 60 * e}) scale(${e}) rotate(${inclinacion} 60 62)`;
  const anchos = 6, x0 = 16, paso = 88 / anchos, base = 44, rc = paso / 2;
  let rayas = "", ondas = "";
  for (let i = 0; i < anchos; i++) {
    const color = i % 2 ? rayaB : rayaA;
    rayas += `<rect x="${x0 + i * paso}" y="0" width="${paso}" height="${base}" fill="${color}"/>`;
    ondas += `<circle cx="${x0 + i * paso + rc}" cy="${base}" r="${rc}" fill="${color}"/>`;
  }
  return `<g transform="${tr}">
    <rect x="30" y="20" width="60" height="92" rx="13" fill="${cuerpo}"/>
    <rect x="36" y="56" width="48" height="49" rx="7" fill="${pantalla}"/>
    <clipPath id="${id}"><path d="M28 12 H92 L104 ${base} H16 Z"/></clipPath>
    <g clip-path="url(#${id})">${rayas}</g>${ondas}
    <circle cx="60" cy="81" r="13" fill="${punto}" fill-opacity=".22"${animado ? ' class="onda"' : ""}/>
    <circle cx="60" cy="81" r="7.5" fill="${punto}"${animado ? ' class="late"' : ""}/>
  </g>`;
}

const svg = (w, h, c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${c}</svg>`;

// Archivos sueltos.
writeFileSync(path.join(aqui, "puesto-marca.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${marca()}</svg>`);
const icono = (fondo, extra = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${fondo}"/>${marca({ cx: 512, cy: 520, t: 900, ...extra })}</svg>`;
writeFileSync(path.join(aqui, "puesto-icono-limon.svg"), icono(C.limon, { rayaB: "#FFFFFF" }));
writeFileSync(path.join(aqui, "puesto-icono-lapacho.svg"), icono(C.lapacho, { rayaA: "#FFFFFF", rayaB: C.limon }));

// ===== Lámina (fondo noche) =====
const W = 2400, H = 3200;
const tinta = "#F8EFF4";
const rot = (x, y, t, a = "start", s = 26, o = 0.6, c = tinta) =>
  `<text x="${x}" y="${y}" text-anchor="${a}" font-family="Mono" font-size="${s}" fill="${c}" fill-opacity="${o}" letter-spacing="1">${t}</text>`;

const T = 1180, cx = 1200, cy = 1110; // marca grande
const e = T / 120;
const X = (u) => cx - 60 * e + u * e;
const Y = (v) => cy - 60 * e + v * e;
const fino = `stroke="${tinta}" stroke-opacity=".2" stroke-width="1.4" fill="none"`;
let con = "";
// grilla de 12 módulos de 10 unidades
for (let i = 0; i <= 12; i++) {
  con += `<line x1="${X(i * 10)}" y1="${Y(0)}" x2="${X(i * 10)}" y2="${Y(120)}" ${fino} stroke-opacity=".07"/>`;
  con += `<line x1="${X(0)}" y1="${Y(i * 10)}" x2="${X(120)}" y2="${Y(i * 10)}" ${fino} stroke-opacity=".07"/>`;
}
con += `<rect x="${X(0)}" y="${Y(0)}" width="${120 * e}" height="${120 * e}" ${fino} stroke-dasharray="3 9"/>`;
// eje de inclinación
const rad = (-9 * Math.PI) / 180;
const ex = (d) => X(60) + d * Math.sin(-rad), ey = (d) => Y(62) - d * Math.cos(-rad);
con += `<line x1="${ex(-70 * e)}" y1="${ey(-70 * e)}" x2="${ex(72 * e)}" y2="${ey(72 * e)}" ${fino} stroke-opacity=".35" stroke-dasharray="2 8"/>`;
con += `<line x1="${X(60)}" y1="${Y(-8)}" x2="${X(60)}" y2="${Y(128)}" ${fino} stroke-opacity=".35"/>`;
const notas =
  rot(X(60) + 60, Y(-6), "−9° · el puesto se inclina hacia quien mira", "start", 24, 0.6) +
  rot(X(0) - 30, Y(44) + 8, "toldo · 6 paños", "end", 24, 0.6) +
  rot(X(120) + 30, Y(82) + 8, "vivo · late", "start", 24, 0.6) +
  rot(X(0) - 30, Y(100), "pantalla = mostrador", "end", 24, 0.6);

const firmaY = 2040;
const firma =
  marca({ cx: 760, cy: firmaY - 34, t: 200, cuerpo: tinta, pantalla: C.noche }) +
  `<text x="880" y="${firmaY + 10}" font-family="Display" font-size="132" fill="${tinta}" letter-spacing="-5">tu feria <tspan fill="${C.limon}">live</tspan></text>`;

// íconos
const tam = [256, 128, 64, 32, 20];
const hueco = (1660 - 300 - tam.reduce((a, b) => a + b, 0)) / (tam.length - 1);
let fila = "", x = 300;
const yI = 2420;
for (const t of tam) {
  fila += `<rect x="${x}" y="${yI - t / 2}" width="${t}" height="${t}" rx="${t * 0.2237}" fill="${C.limon}"/>`;
  fila += marca({ cx: x + t / 2, cy: yI + t * 0.01, t: t * 0.9, rayaB: "#FFFFFF" });
  fila += rot(x + t / 2, yI + 174, `${t} px`, "middle", 22, 0.5);
  x += t + hueco;
}
const nx = 1972;
fila += `<rect x="${nx - 128}" y="${yI - 128}" width="256" height="256" rx="${256 * 0.2237}" fill="${C.lapacho}"/>`;
fila += marca({ cx: nx, cy: yI + 2, t: 230, rayaA: "#FFFFFF", rayaB: C.limon });
fila += rot(nx, yI + 174, "variante lapacho", "middle", 22, 0.5);

const paleta = [["Lapacho", C.lapacho], ["Limón", C.limon], ["Noche", C.noche], ["Pantalla", C.pantalla], ["Vivo", C.vivo]];
let chips = "";
paleta.forEach(([nombre, hex], i) => {
  const px = 300 + i * 372, py = 2790;
  chips += `<circle cx="${px + 44}" cy="${py}" r="44" fill="${hex}" stroke="${tinta}" stroke-opacity="${hex === C.noche ? 0.3 : 0}" stroke-width="1.5"/>`;
  chips += `<text x="${px + 112}" y="${py - 6}" font-family="Sans" font-size="30" fill="${tinta}">${nombre}</text>`;
  chips += rot(px + 112, py + 32, hex, "start", 22, 0.5);
});

const marco =
  rot(300, 230, "Tu Feria Live · estudio de marca n.º 2", "start", 24, 0.55) +
  rot(2100, 230, "Puesto de bolsillo", "end", 24, 0.55) +
  `<line x1="300" y1="262" x2="2100" y2="262" stroke="${tinta}" stroke-opacity=".18" stroke-width="1.5"/>` +
  `<line x1="300" y1="2960" x2="2100" y2="2960" stroke="${tinta}" stroke-opacity=".18" stroke-width="1.5"/>` +
  `<text x="300" y="3030" font-family="Serif" font-style="italic" font-size="40" fill="${tinta}" fill-opacity=".85">La feria entera cabe en la mano.</text>` +
  rot(2100, 3028, "Tucumán · 2026", "end", 22, 0.5);

const lamina = svg(W, H, `<rect width="${W}" height="${H}" fill="${C.noche}"/>${con}${marca({ cx, cy, t: T, cuerpo: tinta, pantalla: C.noche })}${notas}${firma}${fila}${chips}${marco}`);
const html = `<!doctype html><html><head><style>
@font-face{font-family:Display;src:url(${urlFuente("BricolageGrotesque-Bold.ttf")})}
@font-face{font-family:Sans;src:url(${urlFuente("InstrumentSans-Regular.ttf")})}
@font-face{font-family:Serif;font-style:italic;src:url(${urlFuente("InstrumentSerif-Italic.ttf")})}
@font-face{font-family:Mono;src:url(${urlFuente("DMMono-Regular.ttf")})}
html,body{margin:0}</style></head><body>${lamina}</body></html>`;
const archivo = path.join(aqui, "lamina-puesto.html");
writeFileSync(archivo, html);
const nav = await chromium.launch();
const pag = await nav.newPage({ viewport: { width: W, height: H } });
await pag.goto(pathToFileURL(archivo).href);
await pag.evaluate(() => document.fonts.ready);
await pag.screenshot({ path: path.join(aqui, "lamina-puesto-de-bolsillo.png") });
await nav.close();
console.log("listo");

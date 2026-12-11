// Logo "Visor TFL": las siglas dentro del visor de la cámara del celular.
// La T lleva toldo de feria, la L es la esquina del visor y el punto rojo es "grabando".
// Uso: node docs/marca/generar-siglas.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const aqui = path.dirname(fileURLToPath(import.meta.url));
const fuentes = path.join(process.env.USERPROFILE, ".claude/skills/canvas-design/canvas-fonts");
const urlFuente = (f) => pathToFileURL(path.join(fuentes, f)).href;

const C = { lapacho: "#B0135F", limon: "#F5D90A", noche: "#20131C", berenjena: "#3A0E3F", papel: "#FBF6F8", vivo: "#FF3B30", tinta: "#F8EFF4" };

let n = 0;
// Monograma en caja de 120×120. `fondo` = color del ícono (o null para transparente).
export function monograma({ cx = 60, cy = 60, t = 120, fondo = C.noche, letras = C.tinta, l = C.limon, raya = [C.lapacho, C.limon], visor = C.tinta, punto = C.vivo, redondo = true } = {}) {
  const id = `m${n++}`;
  const e = t / 120;
  let s = `<g transform="translate(${cx - 60 * e} ${cy - 60 * e}) scale(${e})">`;
  if (fondo) s += `<rect width="120" height="120" rx="${redondo ? 27 : 0}" fill="${fondo}"/>`;
  // visor: dos esquinas finas; la tercera es la L y la cuarta el punto de "grabando"
  const g = 4.2, b = 12, a = 14, z = 104, base = 104, alto = 33;
  const esq = (x, y, dx, dy) => `<path d="M${x} ${y + dy * b} V${y} H${x + dx * b}" fill="none" stroke="${visor}" stroke-opacity=".5" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += esq(a, a, 1, 1) + esq(a, z, 1, -1);
  // T con toldo: travesaño a rayas con ondas
  const tx = 21, tw = 32, th = 10, k = 5, p = tw / k;
  s += `<rect x="${tx + tw / 2 - 4.5}" y="${alto + 4}" width="9" height="${base - alto - 4}" rx="1.5" fill="${letras}"/>`;
  s += `<clipPath id="${id}"><rect x="${tx}" y="${alto}" width="${tw}" height="${th + p / 2}" rx="2"/></clipPath><g clip-path="url(#${id})">`;
  for (let i = 0; i < k; i++) s += `<rect x="${tx + i * p}" y="${alto}" width="${p}" height="${th}" fill="${raya[i % 2]}"/>`;
  s += `</g>`;
  for (let i = 0; i < k; i++) s += `<circle cx="${tx + i * p + p / 2}" cy="${alto + th}" r="${p / 2}" fill="${raya[i % 2]}"/>`;
  // F
  const fx = 58;
  s += `<rect x="${fx}" y="${alto}" width="9" height="${base - alto}" rx="1.5" fill="${letras}"/>`;
  s += `<rect x="${fx}" y="${alto}" width="22" height="9" rx="1.5" fill="${letras}"/>`;
  s += `<rect x="${fx}" y="63" width="17" height="8.5" rx="1.5" fill="${letras}"/>`;
  // L = cierra el visor abajo a la derecha; misma altura que las letras, en limón
  s += `<path d="M90 ${alto + 5} V${base - 5} H106" fill="none" stroke="${l}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
  // grabando: la cuarta esquina
  s += `<circle cx="${z}" cy="${a + 2}" r="8" fill="${punto}" fill-opacity=".25" class="onda"/>`;
  s += `<circle cx="${z}" cy="${a + 2}" r="4.6" fill="${punto}" class="late"/>`;
  return s + `</g>`;
}

const svg = (w, h, c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${c}</svg>`;
writeFileSync(path.join(aqui, "siglas-icono.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${monograma({ redondo: false, fondo: C.berenjena })}</svg>`);
writeFileSync(path.join(aqui, "siglas-marca.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${monograma()}</svg>`);

// ===== Lámina (fondo lapacho) =====
const W = 2400, H = 3200, tinta = C.tinta;
const rot = (x, y, t, a = "start", s = 26, o = 0.7) =>
  `<text x="${x}" y="${y}" text-anchor="${a}" font-family="Mono" font-size="${s}" fill="${tinta}" fill-opacity="${o}" letter-spacing="1">${t}</text>`;

const T = 1100, cx = 1200, cy = 1090, e = T / 120;
const X = (u) => cx - 60 * e + u * e, Y = (v) => cy - 60 * e + v * e;
const linea = (x1, y1, x2, y2, o = 0.45) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${tinta}" stroke-opacity="${o}" stroke-width="1.4"/>`;
const punto = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="${tinta}" fill-opacity=".8"/>`;
let notas = "";
// T
notas += linea(X(27), Y(38), X(-6), Y(38)) + punto(X(27), Y(38)) + rot(X(-6) - 14, Y(38) + 9, "T · el travesaño es un toldo", "end");
// F
notas += linea(X(80), Y(37), X(126), Y(37)) + punto(X(80), Y(37));
// grabando
notas += rot(X(126) + 14, Y(37) + 9, "F", "start", 26);
notas += linea(X(112), Y(18), X(126), Y(14)) + rot(X(126) + 14, Y(14) + 9, "grabando · late", "start");
// L
notas += linea(X(95), Y(80), X(126), Y(80)) + punto(X(90), Y(80)) + rot(X(126) + 14, Y(80) + 9, "L · cierra el visor", "start");
notas += linea(X(14), Y(104), X(-6), Y(110)) + punto(X(14), Y(104)) + rot(X(-6) - 14, Y(110) + 9, "visor de la cámara", "end");

const firmaY = 2010;
const firma =
  monograma({ cx: 790, cy: firmaY - 40, t: 200 }) +
  `<text x="930" y="${firmaY + 4}" font-family="Display" font-size="128" fill="${tinta}" letter-spacing="-5">tu feria <tspan fill="${C.limon}">live</tspan></text>`;

const tam = [256, 128, 64, 32, 20];
const hueco = (1660 - 300 - tam.reduce((a, b) => a + b, 0)) / (tam.length - 1);
let fila = "", x = 300;
const yI = 2420;
for (const t of tam) {
  fila += monograma({ cx: x + t / 2, cy: yI, t });
  fila += rot(x + t / 2, yI + 174, `${t} px`, "middle", 22, 0.6);
  x += t + hueco;
}
fila += monograma({ cx: 1972, cy: yI, t: 256, fondo: C.papel, letras: C.noche, visor: C.noche, raya: [C.lapacho, C.limon], l: C.lapacho });
fila += rot(1972, yI + 174, "versión clara", "middle", 22, 0.6);

const paleta = [["Lapacho", C.lapacho], ["Limón", C.limon], ["Noche", C.noche], ["Papel", C.papel], ["Grabando", C.vivo]];
let chips = "";
paleta.forEach(([nombre, hex], i) => {
  const px = 300 + i * 372, py = 2790;
  chips += `<circle cx="${px + 44}" cy="${py}" r="44" fill="${hex}" stroke="${tinta}" stroke-opacity="${hex === C.lapacho ? 0.5 : 0}" stroke-width="1.5"/>`;
  chips += `<text x="${px + 112}" y="${py - 6}" font-family="Sans" font-size="30" fill="${tinta}">${nombre}</text>`;
  chips += rot(px + 112, py + 32, hex, "start", 22, 0.6);
});

const marco =
  rot(300, 230, "Tu Feria Live · estudio de marca n.º 3", "start", 24, 0.65) +
  rot(2100, 230, "Visor TFL", "end", 24, 0.65) +
  linea(300, 262, 2100, 262, 0.25) + linea(300, 2960, 2100, 2960, 0.25) +
  `<text x="300" y="3030" font-family="Serif" font-style="italic" font-size="40" fill="${tinta}" fill-opacity=".9">Todo lo que entra en cuadro, se vende.</text>` +
  rot(2100, 3028, "Tucumán · 2026", "end", 22, 0.6);

const lamina = svg(W, H, `<rect width="${W}" height="${H}" fill="${C.lapacho}"/>${monograma({ cx, cy, t: T })}${notas}${firma}${fila}${chips}${marco}`);
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Display;src:url(${urlFuente("BricolageGrotesque-Bold.ttf")})}
@font-face{font-family:Sans;src:url(${urlFuente("InstrumentSans-Regular.ttf")})}
@font-face{font-family:Serif;font-style:italic;src:url(${urlFuente("InstrumentSerif-Italic.ttf")})}
@font-face{font-family:Mono;src:url(${urlFuente("DMMono-Regular.ttf")})}
html,body{margin:0}</style></head><body>${lamina}</body></html>`;
const archivo = path.join(aqui, "lamina-siglas.html");
writeFileSync(archivo, html);
const nav = await chromium.launch();
const pag = await nav.newPage({ viewport: { width: W, height: H } });
await pag.goto(pathToFileURL(archivo).href);
await pag.evaluate(() => document.fonts.ready);
await pag.screenshot({ path: path.join(aqui, "lamina-visor-tfl.png") });
await nav.close();
console.log("listo");

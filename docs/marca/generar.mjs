// Genera el logo "Sombrilla de lapacho" (SVG) y la lámina de estudio (PNG).
// Uso: node docs/marca/generar.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const aqui = path.dirname(fileURLToPath(import.meta.url));
const fuentes = path.join(process.env.USERPROFILE, ".claude/skills/canvas-design/canvas-fonts");
const urlFuente = (f) => pathToFileURL(path.join(fuentes, f)).href;

const C = {
  lapacho: "#B0135F",
  pliegue: "#7E0C44",
  limon: "#F5D90A",
  noche: "#20131C",
  papel: "#FBF6F8",
  rosa: "#FCE4EE",
};

const r = (n) => Math.round(n * 100) / 100;
const pto = (cx, cy, d, grados) => {
  const a = (grados * Math.PI) / 180;
  return [r(cx + d * Math.cos(a)), r(cy + d * Math.sin(a))];
};

// Proporciones (en fracciones del radio R hasta las varillas).
export const P = {
  arco: 0.66, // radio de cada paño
  centro: 0.205, // disco limón
  aro: 0.045, // separación entre el disco y los paños
  varilla: 0.028, // ancho de la separación entre paños
};

function geometria(cx, cy, R) {
  const medio = R * Math.sin(Math.PI / 5); // media cuerda
  const ra = R * P.arco;
  const sagita = ra - Math.sqrt(ra * ra - medio * medio);
  const punta = R * Math.cos(Math.PI / 5) + sagita;
  return { ra, punta, sagita };
}

// Marca: 5 paños, cada uno partido en mitad clara y mitad en sombra.
export function marca({ cx = 0, cy = 0, R = 100, claro = C.lapacho, sombra = C.pliegue, centro = C.limon, fondo = C.papel } = {}) {
  const { ra, punta } = geometria(cx, cy, R);
  let s = "";
  for (let k = 0; k < 5; k++) {
    const a = -90 + 72 * k;
    const [vx, vy] = pto(cx, cy, R, a);
    const [mx, my] = pto(cx, cy, punta, a + 36);
    const [wx, wy] = pto(cx, cy, R, a + 72);
    s += `<path d="M${cx} ${cy} L${vx} ${vy} A${r(ra)} ${r(ra)} 0 0 1 ${mx} ${my} Z" fill="${claro}"/>`;
    s += `<path d="M${cx} ${cy} L${mx} ${my} A${r(ra)} ${r(ra)} 0 0 1 ${wx} ${wy} Z" fill="${sombra}"/>`;
  }
  for (let k = 0; k < 5; k++) {
    const [vx, vy] = pto(cx, cy, R * 1.02, -90 + 72 * k);
    s += `<line x1="${cx}" y1="${cy}" x2="${vx}" y2="${vy}" stroke="${fondo}" stroke-width="${r(R * P.varilla)}" stroke-linecap="round"/>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="${r(R * (P.centro + P.aro))}" fill="${fondo}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r(R * P.centro)}" fill="${centro}"/>`;
  return s;
}

const svg = (w, h, cuerpo, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${extra}>${cuerpo}</svg>`;

// Archivos sueltos del logo.
const R0 = 200;
const caja = 2 * geometria(0, 0, R0).punta + 20;
const vb = `viewBox="${-caja / 2} ${-caja / 2 + 8} ${caja} ${caja}"`;
writeFileSync(path.join(aqui, "logo-marca.svg"), `<svg xmlns="http://www.w3.org/2000/svg" ${vb}>${marca({ R: R0, fondo: "#FFFFFF" }).replaceAll('stroke="#FFFFFF"', 'stroke="#FFFFFF"')}</svg>`);
const icono = (fondoIcono, claro, sombra) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${fondoIcono}"/>${marca({ cx: 512, cy: 530, R: 330, claro, sombra, fondo: fondoIcono })}</svg>`;
writeFileSync(path.join(aqui, "logo-icono-app.svg"), icono(C.lapacho, "#FFFFFF", "#F4BCD5"));
writeFileSync(path.join(aqui, "logo-icono-noche.svg"), icono(C.noche, C.lapacho, C.pliegue));

// ===== Lámina de estudio =====
const W = 2400, H = 3200;
const cx = 1200, cy = 1080, R = 470;
const g = geometria(cx, cy, R);
let con = ""; // líneas de construcción
const fino = `stroke="${C.noche}" stroke-opacity=".28" stroke-width="1.4" fill="none"`;
con += `<circle cx="${cx}" cy="${cy}" r="${R}" ${fino} stroke-dasharray="3 9"/>`;
con += `<circle cx="${cx}" cy="${cy}" r="${r(g.punta)}" ${fino}/>`;
con += `<circle cx="${cx}" cy="${cy}" r="${r(R * P.centro)}" ${fino} stroke-dasharray="3 9"/>`;
const vertices = [0, 1, 2, 3, 4].map((k) => pto(cx, cy, R, -90 + 72 * k));
con += `<polygon points="${vertices.map((v) => v.join(",")).join(" ")}" ${fino} stroke-dasharray="3 9"/>`;
// centros de los arcos de cada paño
for (let k = 0; k < 5; k++) {
  const dCentro = g.punta - g.ra;
  const [ax, ay] = pto(cx, cy, dCentro, -90 + 72 * k + 36);
  con += `<circle cx="${ax}" cy="${ay}" r="${r(g.ra)}" ${fino} stroke-opacity=".12"/>`;
  con += `<circle cx="${ax}" cy="${ay}" r="5" fill="${C.noche}" fill-opacity=".45"/>`;
}
// ejes
for (let k = 0; k < 10; k++) {
  const [x2, y2] = pto(cx, cy, g.punta + 70, -90 + 36 * k);
  con += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" ${fino} stroke-opacity=".14"/>`;
}
// arco de 72°
const [a1x, a1y] = pto(cx, cy, R + 120, -90);
const [a2x, a2y] = pto(cx, cy, R + 120, -18);
con += `<path d="M${a1x} ${a1y} A${R + 120} ${R + 120} 0 0 1 ${a2x} ${a2y}" ${fino} stroke-opacity=".5"/>`;
const [tx, ty] = pto(cx, cy, R + 160, -54);

const rotulo = (x, y, t, anchor = "start", size = 26, op = 0.62) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Mono" font-size="${size}" fill="${C.noche}" fill-opacity="${op}" letter-spacing="1">${t}</text>`;

let notas = "";
notas += rotulo(tx + 6, ty, "72°", "start", 28, 0.75);
const [px, py] = pto(cx, cy, g.punta + 16, -90 + 36 + 72 * 1);
notas += rotulo(px + 24, py + 8, "punta · 1,17 R", "start");
const [vx, vy] = vertices[4];
notas += rotulo(vx - 40, vy - 70, "varilla · R", "end");
{ const lx = cx - R - 60, ly = cy + R * 0.62; notas += `<line x1="${cx - R * P.centro * 0.7}" y1="${cy + R * P.centro * 0.7}" x2="${lx + 12}" y2="${ly - 8}" stroke="${C.noche}" stroke-opacity=".35" stroke-width="1.4"/><circle cx="${cx - R * P.centro * 0.7}" cy="${cy + R * P.centro * 0.7}" r="4" fill="${C.noche}" fill-opacity=".6"/>`; notas += rotulo(lx, ly, "centro · 0,205 R", "end"); }

// tamaños de ícono
const tam = [256, 128, 64, 32, 20];
let fila = "";
const hueco = (1720 - 300 - tam.reduce((a, b) => a + b, 0)) / (tam.length - 1);
let x = 300;
const yIcono = 2330;
for (const t of tam) {
  const radio = t * 0.2237;
  fila += `<g><rect x="${x}" y="${yIcono - t / 2}" width="${t}" height="${t}" rx="${r(radio)}" fill="${C.lapacho}"/>`;
  fila += marca({ cx: x + t / 2, cy: yIcono + t * 0.02, R: t * 0.355, claro: "#FFFFFF", sombra: "#F4BCD5", fondo: C.lapacho });
  fila += `</g>`;
  fila += rotulo(x + t / 2, yIcono + 128 + 46, `${t} px`, "middle", 22, 0.5);
  x += t + hueco;
}
// sobre noche
const nx = 1972, nt = 256;
fila += `<rect x="${nx - nt / 2}" y="${yIcono - nt / 2}" width="${nt}" height="${nt}" rx="${nt * 0.2237}" fill="${C.noche}"/>`;
fila += marca({ cx: nx, cy: yIcono + nt * 0.02, R: nt * 0.355, claro: C.lapacho, sombra: C.pliegue, fondo: C.noche });
fila += rotulo(nx, yIcono + 128 + 46, "noche", "middle", 22, 0.5);

// paleta
const paleta = [
  ["Lapacho", C.lapacho],
  ["Pliegue", C.pliegue],
  ["Limón", C.limon],
  ["Noche", C.noche],
  ["Papel", C.papel],
];
let chips = "";
paleta.forEach(([n, hex], i) => {
  const px = 300 + i * 372, py = 2700;
  chips += `<circle cx="${px + 44}" cy="${py}" r="44" fill="${hex}" stroke="${C.noche}" stroke-opacity="${hex === C.papel ? 0.25 : 0}" stroke-width="1.5"/>`;
  chips += `<text x="${px + 112}" y="${py - 6}" font-family="Sans" font-size="30" fill="${C.noche}">${n}</text>`;
  chips += rotulo(px + 112, py + 32, hex, "start", 22, 0.5);
});

// firma (marca + nombre)
const firmaY = 1880;
const firma =
  marca({ cx: 836, cy: firmaY + 4, R: 74 }) +
  `<text x="950" y="${firmaY + 40}" font-family="Display" font-size="118" fill="${C.noche}" letter-spacing="-4">tu feria <tspan fill="${C.lapacho}">live</tspan></text>`;

const pie =
  rotulo(300, 230, "Tu Feria Live · estudio de marca n.º 1", "start", 24, 0.55) +
  rotulo(2100, 230, "Sombrilla de lapacho", "end", 24, 0.55) +
  `<line x1="300" y1="262" x2="2100" y2="262" stroke="${C.noche}" stroke-opacity=".18" stroke-width="1.5"/>` +
  `<line x1="300" y1="2960" x2="2100" y2="2960" stroke="${C.noche}" stroke-opacity=".18" stroke-width="1.5"/>` +
  `<text x="300" y="3030" font-family="Serif" font-style="italic" font-size="40" fill="${C.noche}" fill-opacity=".8">Cinco paños, un centro. Sin que nadie te corte.</text>` +
  rotulo(2100, 3028, "Tucumán · 2026", "end", 22, 0.5);

const lamina = svg(
  W,
  H,
  `<rect width="${W}" height="${H}" fill="${C.papel}"/>${con}${marca({ cx, cy, R })}${notas}${firma}${fila}${chips}${pie}`,
);

const html = `<!doctype html><html><head><style>
@font-face{font-family:Display;src:url(${urlFuente("BricolageGrotesque-Bold.ttf")})}
@font-face{font-family:Sans;src:url(${urlFuente("InstrumentSans-Regular.ttf")})}
@font-face{font-family:Serif;font-style:italic;src:url(${urlFuente("InstrumentSerif-Italic.ttf")})}
@font-face{font-family:Mono;src:url(${urlFuente("DMMono-Regular.ttf")})}
html,body{margin:0}</style></head><body>${lamina}</body></html>`;
const archivoHtml = path.join(aqui, "lamina.html");
writeFileSync(archivoHtml, html);

const nav = await chromium.launch();
const pag = await nav.newPage({ viewport: { width: W, height: H } });
await pag.goto(pathToFileURL(archivoHtml).href);
await pag.evaluate(() => document.fonts.ready);
await pag.screenshot({ path: path.join(aqui, "lamina-sombrilla-de-lapacho.png") });
await nav.close();
console.log("listo");

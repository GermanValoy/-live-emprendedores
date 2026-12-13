// Colores de la marca (los mismos que están en globals.css) y el cálculo de contraste.
export const COLORES = {
  fondo: "#1E0820",
  berenjena: "#3A0E3F",
  berenjenaClara: "#4A1550",
  texto: "#F8EFF4",
  textoSuave: "#CDB5C8",
  lapacho: "#B0135F",
  rosa: "#E0549A",
  limon: "#F5D90A",
  vivo: "#FF3B30",
  /** Rojo para fondos con letras blancas (contraste 5 a 1). */
  vivoFuerte: "#D7261E",
  exito: "#5BBF60",
} as const;

// Luminancia relativa según WCAG 2.x.
function luminancia(hex: string): number {
  const n = parseInt(hex.replace("#", ""), 16);
  const lineal = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const r = lineal((n >> 16) & 255);
  const g = lineal((n >> 8) & 255);
  const b = lineal(n & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Relación de contraste WCAG entre dos colores hex (de 1 a 21). */
export function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

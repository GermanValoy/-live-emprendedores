/**
 * Qué ítem del carrusel se ve, según cuánto se desplazó (paso = ancho de un ítem + el espacio).
 * `maxScroll` (scrollWidth - clientWidth): si ya se llegó al final, es el último, aunque el
 * desplazamiento no alcance a (total - 1) pasos porque en la pantalla entra más de una tarjeta.
 */
export function indiceVisible(scrollLeft: number, paso: number, total: number, maxScroll?: number): number {
  if (total <= 0 || paso <= 0) return 0;
  if (maxScroll !== undefined && maxScroll > 0 && scrollLeft >= maxScroll - 1) return total - 1;
  return Math.min(total - 1, Math.max(0, Math.round(scrollLeft / paso)));
}

/** El ítem que sigue; después del último vuelve al primero. */
export function siguiente(indice: number, total: number): number {
  if (total <= 0) return 0;
  return (indice + 1) % total;
}

/** A dónde desplazar en el próximo avance automático: al principio si ya está al final; si no, al ítem que sigue sin pasarse del final. */
export function destinoAvance(scrollLeft: number, paso: number, total: number, maxScroll: number): number {
  if (total < 2 || paso <= 0) return 0;
  if (scrollLeft >= maxScroll - 1) return 0;
  const proximo = siguiente(indiceVisible(scrollLeft, paso, total, maxScroll), total);
  return Math.min(proximo * paso, maxScroll);
}

/** Qué ítem del carrusel se ve, según cuánto se desplazó (paso = ancho de un ítem + el espacio). */
export function indiceVisible(scrollLeft: number, paso: number, total: number): number {
  if (total <= 0 || paso <= 0) return 0;
  return Math.min(total - 1, Math.max(0, Math.round(scrollLeft / paso)));
}

/** El ítem que sigue; después del último vuelve al primero. */
export function siguiente(indice: number, total: number): number {
  if (total <= 0) return 0;
  return (indice + 1) % total;
}

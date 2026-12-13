/**
 * Qué mensajes se ven sobre la cámara del estudio: los últimos `maximo`, pero los propios que
 * todavía se están enviando o que fallaron (con "Reintentar") no se pierden nunca.
 * Se devuelven en el mismo orden en que llegaron.
 */
export function mensajesVisibles<T extends { estado: "ok" | "pendiente" | "error" }>(mensajes: T[], maximo: number): T[] {
  const quedan = new Set<number>();
  mensajes.forEach((m, i) => {
    if (m.estado !== "ok") quedan.add(i);
  });
  // El resto del lugar se llena con los más nuevos.
  for (let i = mensajes.length - 1; i >= 0 && quedan.size < maximo; i--) quedan.add(i);
  return mensajes.filter((_, i) => quedan.has(i));
}

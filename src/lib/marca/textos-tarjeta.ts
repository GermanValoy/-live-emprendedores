// Títulos y descripciones de la vista previa que muestra WhatsApp al compartir un link.

export type TipoTarjeta = "puesto" | "vivo" | "prenda";

export function textosTarjeta(
  tipo: TipoTarjeta,
  datos: { nombre: string; descripcion?: string | null; prenda?: string },
): { title: string; description: string } {
  const { nombre } = datos;
  switch (tipo) {
    case "puesto":
      return { title: `${nombre} en Tu Feria Live`, description: datos.descripcion || "Mirá sus productos y sus vivos." };
    case "vivo":
      return { title: `Vivo de ${nombre} · Tu Feria Live`, description: "Entrá a ver el vivo y comprá con un código." };
    case "prenda":
      return { title: `${datos.prenda} · ${nombre} en Tu Feria Live`, description: `Mirá esta prenda en el puesto de ${nombre}.` };
  }
}

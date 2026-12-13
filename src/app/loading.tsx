import { Cargando } from "@/components/marca/cargando";

/** Mientras se abre cualquier página: la misma animación de la apertura (el logo TFL se arma). */
export default function CargandoPagina() {
  return (
    <main className="flex min-h-[70dvh] items-center justify-center">
      <Cargando />
    </main>
  );
}

import { LogoTfl } from "@/components/marca/logo-tfl";

/**
 * Cargando de la marca: la misma animación de la apertura (el logo TFL se arma y "tu feria live" sube),
 * y después el punto de grabar sigue latiendo mientras dura la carga. Quieto si se pidió reducir movimiento.
 * Tapa toda la pantalla (barra de arriba y de abajo incluidas), como la apertura: mientras carga, solo se ve esto.
 */
export function Cargando({
  texto,
  chico = false,
  enLinea = false,
}: {
  texto?: string;
  /** Logo chico dentro de una lista (panel de administración). */
  chico?: boolean;
  /** Dentro de la página en vez de tapar toda la pantalla (solo para la muestra de /diseno). */
  enLinea?: boolean;
}) {
  const pantallaCompleta = !chico && !enLinea;
  return (
    <div
      role="status"
      aria-label={texto ? undefined : "Cargando"}
      className={`flex flex-col items-center ${chico ? "gap-1 py-3" : "gap-4 py-12"} ${pantallaCompleta ? "fixed inset-0 z-[90] justify-center bg-background" : ""}`}
    >
      <LogoTfl
        tamano={chico ? 56 : 288}
        conFondo={false}
        className={chico ? "apertura-logo" : "apertura-logo h-auto w-[min(288px,78vw)]"}
      />
      <div
        aria-hidden="true"
        className={`apertura-palabra flex gap-[.25em] font-extrabold tracking-tight text-foreground ${chico ? "text-base" : "text-[min(3.75rem,15vw)] leading-none"}`}
      >
        <span>tu</span>
        <span>feria</span>
        <span className="text-limon">live</span>
      </div>
      {texto ? <p className="mt-1 text-sm text-muted-foreground">{texto}</p> : null}
    </div>
  );
}

import { LogoTfl } from "@/components/marca/logo-tfl";

/**
 * Cargando de la marca: la misma animación de la apertura (el logo TFL se arma y "tu feria live" sube),
 * y después el punto de grabar sigue latiendo mientras dura la carga. Quieto si se pidió reducir movimiento.
 */
export function Cargando({ texto, chico = false }: { texto?: string; chico?: boolean }) {
  return (
    <div
      role="status"
      aria-label={texto ? undefined : "Cargando"}
      className={`flex flex-col items-center ${chico ? "gap-1 py-3" : "gap-2 py-10"}`}
    >
      <LogoTfl tamano={chico ? 56 : 96} conFondo={false} className="apertura-logo" />
      <div
        aria-hidden="true"
        className={`apertura-palabra flex gap-[.25em] font-extrabold tracking-tight text-foreground ${chico ? "text-base" : "text-xl"}`}
      >
        <span>tu</span>
        <span>feria</span>
        <span className="text-limon">live</span>
      </div>
      {texto ? <p className="mt-1 text-sm text-muted-foreground">{texto}</p> : null}
    </div>
  );
}

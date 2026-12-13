import { LogoTfl } from "./logo-tfl";
import { COLORES } from "@/lib/marca/colores";

/** Píldora roja "EN VIVO" con el logo chico y animado (decorativo: el texto es lo que se lee). */
export function EnVivo({ chico = false, tiempo }: { chico?: boolean; tiempo?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full bg-vivo-fuerte font-extrabold tracking-wide text-white ${chico ? "py-0.5 pl-0.5 pr-2 text-[10px]" : "py-1 pl-1 pr-3 text-xs"}`}
    >
      <LogoTfl tamano={chico ? 14 : 18} fondo={COLORES.fondo} animado className="rounded-[4px]" />
      {tiempo ? `EN VIVO · ${tiempo}` : "EN VIVO"}
    </span>
  );
}

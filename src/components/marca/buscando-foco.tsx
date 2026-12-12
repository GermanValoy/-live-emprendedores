import type { CSSProperties } from "react";
import { Foto } from "@/components/fotos/foto";

/** Las cuatro esquinas del visor: cada una se acerca 10 px hacia el centro (--dx, --dy) y vuelve. */
const ESQUINAS: { clase: string; mueve: [string, string] }[] = [
  { clase: "top-0 left-0 rounded-tl-lg border-t-[5px] border-l-[5px] border-white/90", mueve: ["10px", "10px"] },
  { clase: "top-0 right-0 rounded-tr-lg border-t-[5px] border-r-[5px] border-white/90", mueve: ["-10px", "10px"] },
  { clase: "bottom-0 left-0 rounded-bl-lg border-b-[5px] border-l-[5px] border-white/90", mueve: ["10px", "-10px"] },
  { clase: "right-0 bottom-0 rounded-br-lg border-r-[5px] border-b-[5px] border-limon", mueve: ["-10px", "-10px"] },
];

/**
 * "Reconectando": el visor del logo busca foco sobre la foto del puesto y el punto de grabar titila.
 * La foto no se desenfoca (cuesta mucho en el celular): solo se mueven las esquinas, con transform.
 */
export function BuscandoFoco({ texto, fotoPath }: { texto: string; fotoPath: string | null }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/4 z-10 flex justify-center">
      <div className="relative h-64 w-52">
        <div
          className="absolute inset-[18px] overflow-hidden rounded-[14px]"
          style={{ background: "linear-gradient(150deg, #E0549A, #3A0E3F)" }}
        >
          {fotoPath && <Foto path={fotoPath} tamano="grande" alt="" className="size-full object-cover" />}
          <p
            role="status"
            className="absolute inset-0 grid place-items-center bg-black/45 p-3 text-center text-[15px] leading-snug font-extrabold text-balance wrap-anywhere text-white"
          >
            {texto}
          </p>
        </div>
        {ESQUINAS.map((e) => (
          <i
            key={e.clase}
            aria-hidden="true"
            className={`foco-esquina absolute size-[34px] ${e.clase}`}
            style={{ "--dx": e.mueve[0], "--dy": e.mueve[1] } as CSSProperties}
          />
        ))}
        {/* El punto titila entre gris y rojo: dos puntos apilados y solo cambia la opacidad del rojo. */}
        <i aria-hidden="true" className="absolute -top-1.5 -right-1.5 size-3.5 rounded-full bg-[#8A7A83]" />
        <i aria-hidden="true" className="foco-punto absolute -top-1.5 -right-1.5 size-3.5 rounded-full bg-[#FF3B30] opacity-0" />
      </div>
    </div>
  );
}

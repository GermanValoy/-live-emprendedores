import { Foto } from "@/components/fotos/foto";
import { formatARS } from "@/lib/format/plata";

const COLORES = ["#B0135F", "#F5D90A", "#FFFFFF", "#FF5A8F"];
const PIEZAS = 26;

/** Cada pieza sale en círculo (un poco aplastado y hacia abajo), con giro y demora propios. */
const CONFETI = Array.from({ length: PIEZAS }, (_, i) => {
  const angulo = (i / PIEZAS) * Math.PI * 2 + (i % 3) * 0.2;
  const distancia = 110 + ((i * 37) % 70);
  return {
    color: COLORES[i % 4],
    x: Math.round(Math.cos(angulo) * distancia),
    y: Math.round(Math.sin(angulo) * distancia * 0.8 + 60),
    giro: ((i * 97) % 540) - 270,
    demora: 400 + (i % 5) * 20,
  };
});

/** Las cuatro esquinas del visor; se cierran sobre la foto. */
const ESQUINAS = [
  { clase: "top-0 left-0 rounded-tl-lg border-t-[5px] border-l-[5px] border-[#f8eff4]", dx: -18, dy: -18 },
  { clase: "top-0 right-0 rounded-tr-lg border-t-[5px] border-r-[5px] border-[#f8eff4]", dx: 18, dy: -18 },
  { clase: "bottom-0 left-0 rounded-bl-lg border-b-[5px] border-l-[5px] border-[#f8eff4]", dx: -18, dy: 18 },
  { clase: "bottom-0 right-0 rounded-br-lg border-b-[5px] border-r-[5px] border-limon", dx: 18, dy: 18 },
];

/**
 * La prenda ganada como foto instantánea: el visor se cierra, flash, la foto queda torcida,
 * estalla confeti con forma de onda de toldo y aparece la píldora con el código y el precio.
 * Es decorativa: el título y el plazo los dicen el `h2` y la cuenta del panel de pago.
 * Con `quieto` se ve el resultado final sin animación (y sin confeti).
 */
export function GanasteFoto({
  fotoPath, etiqueta, precioCentavos, quieto = false,
}: { fotoPath: string | null; etiqueta: string; precioCentavos: number; quieto?: boolean }) {
  return (
    <div aria-hidden="true" className={`ganaste relative mx-auto flex flex-col items-center gap-3 ${quieto ? "" : "ganaste-anima"}`}>
      <div className="relative h-[200px] w-[170px]">
        <div className="ganaste-foto absolute inset-3.5 -rotate-4 rounded-2xl bg-white p-2 pb-8 shadow-[0_18px_30px_-12px_rgba(0,0,0,0.6)]">
          {fotoPath ? (
            <Foto path={fotoPath} tamano="chica" alt="" className="size-full rounded-lg object-cover" />
          ) : (
            <div className="size-full rounded-lg bg-linear-to-br from-rosa to-lapacho" />
          )}
        </div>
        {ESQUINAS.map((e, i) => (
          <i
            key={i}
            className={`ganaste-esquina absolute size-[34px] ${e.clase}`}
            style={{ ["--dx" as string]: `${e.dx}px`, ["--dy" as string]: `${e.dy}px` }}
          />
        ))}
        {!quieto && (
          <div className="absolute top-[38%] left-1/2 size-0">
            {CONFETI.map((c, i) => (
              <i
                key={i}
                data-confeti=""
                className="ganaste-confeti pointer-events-none absolute opacity-0 -top-[7px] -left-[5px] h-3.5 w-2.5 rounded-b-md"
                style={{
                  background: c.color,
                  animationDelay: `${c.demora}ms`,
                  ["--x" as string]: `${c.x}px`,
                  ["--y" as string]: `${c.y}px`,
                  ["--r" as string]: `${c.giro}deg`,
                }}
              />
            ))}
          </div>
        )}
      </div>
      <span className="ganaste-pildora rounded-[10px] bg-limon px-3 py-1.5 text-[15px] font-extrabold text-background">
        {`${etiqueta} · ${formatARS(precioCentavos)}`}
      </span>
      {!quieto && <div className="ganaste-flash pointer-events-none absolute -inset-5 bg-white opacity-0" />}
    </div>
  );
}

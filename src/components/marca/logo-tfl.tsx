import { useId } from "react";
import { COLORES } from "@/lib/marca/colores";

const TINTA = COLORES.texto;
const RAYAS = [COLORES.lapacho, COLORES.limon];

type Props = {
  tamano?: number;
  conFondo?: boolean;
  fondo?: string;
  animado?: boolean;
  className?: string;
  titulo?: string;
};

/**
 * Logo "Visor TFL": las siglas dentro del visor de la cámara del celular.
 * La T lleva toldo de feria, la L es la esquina del visor y el punto rojo es "grabando".
 * Geometría igual a `monograma()` de docs/marca/generar-siglas.mjs.
 */
export function LogoTfl({ tamano = 32, conFondo = true, fondo = COLORES.berenjena, animado = false, className, titulo }: Props) {
  const idClip = useId();
  const g = 4.2;
  const b = 12;
  const a = 14;
  const z = 104;
  const base = 104;
  const alto = 33;
  const tx = 21;
  const tw = 32;
  const th = 10;
  const k = 5;
  const p = tw / k;
  const fx = 58;
  const esquina = (x: number, y: number, dx: number, dy: number) => (
    <path
      className="logo-esq"
      d={`M${x} ${y + dy * b} V${y} H${x + dx * b}`}
      fill="none"
      stroke={TINTA}
      strokeOpacity={0.5}
      strokeWidth={g}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
  const a11y = titulo ? { role: "img" as const, "aria-label": titulo } : { "aria-hidden": true as const };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width={tamano}
      height={tamano}
      className={className}
      {...a11y}
    >
      {conFondo && <rect width="120" height="120" rx="27" fill={fondo} />}
      {esquina(a, a, 1, 1)}
      {esquina(a, z, 1, -1)}
      <rect className="logo-palo" x={tx + tw / 2 - 4.5} y={alto + 4} width="9" height={base - alto - 4} rx="1.5" fill={TINTA} />
      <clipPath id={idClip}>
        <rect x={tx} y={alto} width={tw} height={th + p / 2} rx="2" />
      </clipPath>
      <g clipPath={`url(#${idClip})`}>
        {Array.from({ length: k }, (_, i) => (
          <rect key={i} className="logo-raya" x={tx + i * p} y={alto} width={p} height={th} fill={RAYAS[i % 2]} />
        ))}
      </g>
      {Array.from({ length: k }, (_, i) => (
        <circle key={i} className="logo-raya" cx={tx + i * p + p / 2} cy={alto + th} r={p / 2} fill={RAYAS[i % 2]} />
      ))}
      <g className="logo-brazo" fill={TINTA}>
        <rect x={fx} y={alto} width="9" height={base - alto} rx="1.5" />
        <rect x={fx} y={alto} width="22" height="9" rx="1.5" />
        <rect x={fx} y="63" width="17" height="8.5" rx="1.5" />
      </g>
      <path
        className="logo-ele"
        d={`M90 ${alto + 5} V${base - 5} H106`}
        fill="none"
        stroke={COLORES.limon}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="logo-rec-onda" cx={z} cy={a + 2} r="8" fill={COLORES.vivo} fillOpacity={0.25} />
      <circle
        className={`logo-rec${animado ? " logo-late" : ""}`}
        cx={z}
        cy={a + 2}
        r="4.6"
        fill={COLORES.vivo}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />
    </svg>
  );
}

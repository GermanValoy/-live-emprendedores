import { COLORES } from "@/lib/marca/colores";

/** Cargando de la marca: un toldo de 5 ondas que sube y baja, escalonadas (como en la maqueta). */
export function Cargando({ texto }: { texto?: string }) {
  return (
    <div
      role="status"
      aria-label={texto ? undefined : "Cargando"}
      className="flex flex-col items-center gap-3 py-8"
    >
      <svg viewBox="0 -4 120 50" width={120} aria-hidden="true" className="h-auto w-[120px]">
        <rect x="-2" y="-4" width="124" height="6" rx="3" fill={COLORES.berenjenaClara} />
        {[0, 1, 2, 3, 4].map((i) => {
          const color = i % 2 ? COLORES.limon : COLORES.lapacho;
          return (
            <g key={i} className="toldo-ola">
              <rect x={i * 24} y="0" width="24.5" height="30" fill={color} />
              <circle cx={i * 24 + 12} cy="30" r="12" fill={color} />
            </g>
          );
        })}
      </svg>
      {texto ? <p className="text-sm text-muted-foreground">{texto}</p> : null}
    </div>
  );
}

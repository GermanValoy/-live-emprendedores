import type { ReactNode } from "react";
import { COLORES } from "@/lib/marca/colores";

/**
 * Círculo con borde de 3 px. En vivo, el borde (lapacho/limón) gira y el contenido
 * gira al revés para quedar quieto; si no, el borde va en berenjena clara.
 * La rotación vive en globals.css y respeta "reducir movimiento".
 */
export function AroVivo({
  enVivo,
  children,
  tamano = 58,
}: {
  enVivo: boolean;
  children: ReactNode;
  tamano?: number;
}) {
  return (
    <div
      className={`shrink-0 rounded-full p-[3px] ${enVivo ? "aro-vivo-gira" : ""}`}
      style={{
        width: tamano,
        height: tamano,
        background: enVivo
          ? `conic-gradient(${COLORES.limon}, ${COLORES.lapacho}, ${COLORES.limon}, ${COLORES.lapacho}, ${COLORES.limon})`
          : COLORES.berenjenaClara,
      }}
    >
      <div
        className={`size-full overflow-hidden rounded-full border-[3px] border-background ${enVivo ? "aro-vivo-contra" : ""}`}
      >
        {children}
      </div>
    </div>
  );
}

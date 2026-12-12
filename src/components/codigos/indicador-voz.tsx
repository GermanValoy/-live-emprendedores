"use client";

import { Mic, MicOff } from "lucide-react";
import type { EstadoVoz } from "./use-voz";

/**
 * El micrófono chico de la fila de arriba: prende o apaga "escuchar códigos" con un toque.
 * Mientras oye una frase, las barritas limón suben y bajan.
 */
export function ChipVoz({ estado, alCambiar }: { estado: EstadoVoz; alCambiar(prender: boolean): void }) {
  const prendida = estado !== "apagada";
  const oyendo = estado === "escuchando";
  return (
    <button
      type="button"
      aria-pressed={prendida}
      aria-label="Escuchar códigos"
      onClick={() => alCambiar(!prendida)}
      // Se ve chico como las otras píldoras, pero el área para tocar es de 44 px (el ::after).
      className={`relative flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 backdrop-blur outline-none transition-[scale] duration-(--duracion-instant) ease-out after:absolute after:-inset-2 focus-visible:ring-3 focus-visible:ring-white/70 motion-safe:active:scale-95 ${
        prendida ? "bg-background/60 text-limon" : "bg-background/60 text-white/60"
      }`}
    >
      {prendida ? <Mic aria-hidden="true" className="size-3.5" /> : <MicOff aria-hidden="true" className="size-3.5" />}
      {prendida && (
        <span aria-hidden="true" className="flex h-3 items-center gap-0.5">
          {oyendo ? (
            <>
              <i className="voz-barra" />
              <i className="voz-barra" />
              <i className="voz-barra" />
            </>
          ) : (
            <>
              <i className="block h-1 w-[3px] rounded-sm bg-white/45" />
              <i className="block h-1.5 w-[3px] rounded-sm bg-white/45" />
              <i className="block h-1 w-[3px] rounded-sm bg-white/45" />
            </>
          )}
        </span>
      )}
    </button>
  );
}

type PropsAvisos = {
  estado: EstadoVoz;
  /** Por qué está apagada sin que ella la haya apagado (límite del día, celular sin audio). */
  aviso: string | null;
  /** Lo último que entendió la voz. */
  escuche?: string | null;
};

/** Debajo de la fila de arriba: "Escuché: «…»" y los avisos de por qué la voz no anda. */
export function AvisosVoz({ estado, aviso, escuche = null }: PropsAvisos) {
  const mensaje = estado === "sin-servicio" ? "La voz no responde ahora. Usá + Nuevo código." : aviso;
  if (!escuche && !mensaje) return null;
  return (
    <div className="flex max-w-full flex-col items-start gap-1.5">
      {escuche && (
        <p aria-live="polite" className="line-clamp-2 max-w-full rounded-2xl bg-background/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
          Escuché: «{escuche}»
        </p>
      )}
      {mensaje && (
        <p role="status" className="max-w-full rounded-2xl border border-limon/50 bg-berenjena px-3 py-2 text-xs font-semibold text-white shadow-lg">
          {mensaje}
        </p>
      )}
    </div>
  );
}

"use client";

import type { EstadoVoz } from "./use-voz";

type Props = {
  estado: EstadoVoz;
  /** Por qué está apagada sin que ella la haya apagado (límite del día, celular sin audio). */
  aviso: string | null;
  /** Lo último que entendió la voz. */
  escuche?: string | null;
  alCambiar(prender: boolean): void;
};

/** "🎤 Escuchando códigos" con su interruptor. Mientras oye una frase, las barritas limón suben y bajan. */
export function IndicadorVoz({ estado, aviso, escuche = null, alCambiar }: Props) {
  const prendida = estado !== "apagada";
  const oyendo = estado === "escuchando";
  const mensaje = estado === "sin-servicio" ? "La voz no responde ahora. Usá + Nuevo código." : aviso;
  return (
    <div className="flex flex-col items-start gap-1.5">
      <button
        type="button"
        role="switch"
        aria-checked={prendida}
        onClick={() => alCambiar(!prendida)}
        className="pointer-events-auto flex min-h-11 max-w-full items-center gap-2 rounded-full whitespace-nowrap bg-background/75 py-1 pr-1.5 pl-3 text-sm font-bold text-white backdrop-blur outline-none focus-visible:ring-3 focus-visible:ring-white/70"
      >
        <span
          aria-hidden="true"
          className={`size-2.5 shrink-0 rounded-full transition-colors duration-(--duracion-instant) ${
            oyendo ? "bg-vivo motion-safe:animate-pulse" : prendida ? "bg-white/70" : "bg-white/25"
          }`}
        />
        <span className={`min-w-0 truncate ${prendida ? "" : "opacity-60"}`}>🎤 Escuchando códigos</span>
        {oyendo && (
          <span aria-hidden="true" className="flex h-4 shrink-0 items-center gap-0.5">
            <i className="voz-barra" />
            <i className="voz-barra" />
            <i className="voz-barra" />
            <i className="voz-barra" />
          </span>
        )}
        <span
          aria-hidden="true"
          className={`flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-(--duracion-instant) ${prendida ? "bg-limon" : "bg-white/25"}`}
        >
          <span
            className={`size-5 rounded-full transition-transform duration-(--duracion-instant) ease-out ${
              prendida ? "translate-x-4 bg-background" : "translate-x-0 bg-white"
            }`}
          />
        </span>
      </button>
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

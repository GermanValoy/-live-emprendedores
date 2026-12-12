import { cn } from "cn";
import { normalizarCodigo } from "@/lib/codigos/reclamo";
import type { MensajeChat } from "@/lib/chat/tipos";

type Props = {
  mensaje: MensajeChat;
  /** Mi mensaje, todavía enviándose. */
  pendiente?: boolean;
  /** Mi mensaje, que no salió: se toca para reintentar. */
  error?: boolean;
  /** Si hay, la burbuja es un botón (el estudio la usa para moderar). */
  alTocar?: () => void;
  /** La palabra del código activo: si el mensaje es justo esa palabra, se resalta en una píldora limón. */
  codigoActivo?: string | null;
  /** Dónde se dibuja: la sala de quien mira (mensajes flotando) o el estudio de la feriante (cada mensaje en su caja). */
  variante: "sala" | "estudio";
};

/** Un mensaje del chat sobre el video. No se anima: aparece y listo. */
export function Burbuja({ mensaje, pendiente, error, alTocar, codigoActivo, variante }: Props) {
  // Misma normalización que usa el detector de reclamos.
  const esElCodigo = Boolean(codigoActivo) && normalizarCodigo(mensaje.body) !== "" && normalizarCodigo(mensaje.body) === normalizarCodigo(codigoActivo ?? "");
  const contenido = (
    <>
      <b className={cn("font-semibold", mensaje.is_seller ? "text-limon" : "text-muted-foreground")}>
        {mensaje.author_name}
        {mensaje.is_seller && <span aria-label="del puesto"> ✔</span>}
      </b>{" "}
      <span className={cn("wrap-anywhere", esElCodigo && "rounded-md bg-limon px-1.5 py-px font-extrabold text-background")}>{mensaje.body}</span>
    </>
  );
  // En la sala el mensaje flota sin fondo; el botón de moderar del estudio conserva su caja.
  // En el estudio todos los mensajes (de la feriante, de otras y los que se están enviando) llevan la misma caja berenjena.
  const caja = cn(
    "pointer-events-auto w-fit max-w-[88%] text-left text-[13px] leading-snug",
    variante === "estudio"
      ? "rounded-2xl bg-background/70 px-3 py-1.5 backdrop-blur"
      : alTocar
        ? "rounded-2xl bg-black/50 px-3 py-1.5 backdrop-blur"
        : "[text-shadow:0_1px_3px_rgba(0,0,0,0.75)]",
    pendiente && "opacity-60",
    error && "rounded-2xl px-3 py-1.5 ring-1 ring-red-400",
  );
  return (
    <li data-testid="burbuja" data-estado={pendiente ? "pendiente" : error ? "error" : "ok"} className="flex flex-col items-start gap-1">
      {alTocar && !error ? (
        <button type="button" onClick={alTocar} className={cn(caja, "min-h-11 outline-none focus-visible:ring-3 focus-visible:ring-white/70")}>
          {contenido}
        </button>
      ) : (
        <p className={caja}>{contenido}</p>
      )}
      {error && alTocar && (
        <button
          type="button"
          onClick={alTocar}
          className="pointer-events-auto min-h-11 rounded-full bg-limon px-4 text-sm font-extrabold text-background outline-none focus-visible:ring-3 focus-visible:ring-white/70"
        >
          Reintentar
        </button>
      )}
    </li>
  );
}

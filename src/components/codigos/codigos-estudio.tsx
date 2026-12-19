"use client";

import { type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { lanzarCodigo } from "@/app/mi-puesto/vivo/acciones-codigos";
import { fotoDelVideo } from "@/lib/codigos/foto-video";
import { normalizarCodigo } from "@/lib/codigos/reclamo";
import type { Codigo } from "@/lib/codigos/tipos";
import { ErrorDeFoto } from "@/lib/fotos/comprimir";
import { subirFoto } from "@/lib/fotos/subir";
import type { Transmisor } from "@/lib/vivos/transmisor";
import type { ConfigDetector } from "@/lib/voz/detector";
import { PanelDarPrenda, type Destinataria } from "./panel-dar-prenda";
import { CodigoActivo } from "./codigo-activo";
import { AvisosVoz, ChipVoz } from "./indicador-voz";
import { PedidosVivo } from "./pedidos-vivo";
import { usePedidosPuesto } from "./use-pedidos-puesto";
import { type Borrador, PanelCodigo, type ProductoResumen } from "./panel-codigo";
import { useCodigosVivo } from "./use-codigos-vivo";
import { useVoz } from "./use-voz";

type Props = {
  vivoId: string;
  storeId: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  inicial: Codigo[];
  productos: ProductoResumen[];
  /** El transmisor del estudio: la voz lee una copia de su micrófono. */
  transmisor: Transmisor | null;
  /** Los números del detector de voz (de `code_config`). */
  configVoz: ConfigDetector;
  /** Cuánto espera el cartel de la voz antes de lanzar el código solo (de `code_config`). */
  lanzarSoloMs: number;
  /** A quién se le está dando una prenda (la feriante tocó su mensaje), o null. */
  darA: Destinataria | null;
  alTerminarDarA(): void;
  /** El botón de avisar por WhatsApp: arriba (los primeros minutos del vivo) o al principio de la hoja de Pedidos. */
  avisarWhatsapp?(lugar: "arriba" | "hoja"): ReactNode;
  /** Si el botón de WhatsApp todavía va arriba (los primeros 2 minutos del vivo). */
  avisarArriba?: boolean;
  /** Dónde va el micrófono chico de la voz: en la fila de arriba del estudio (EN VIVO, tiempo, mirando). */
  ranuraVoz?: HTMLElement | null;
  /** Dónde van los avisos de arriba a la izquierda (pagos para revisar, WhatsApp, lo que escuchó la voz). */
  ranuraAvisos?: HTMLElement | null;
  /** El chat del estudio: se dibuja acá para saber cuál es el código activo y si hay una moderación abierta. La tarjeta del código va entre los mensajes y el campo de escribir. */
  renderChat?(datos: { codigoActivo: string | null; alModerar(abierta: boolean): void; tarjetaCodigo: ReactNode }): ReactNode;
};

const BOTON_SECUNDARIO =
  "flex min-h-11 min-w-0 items-center justify-center rounded-2xl border-[1.5px] border-white/30 bg-background/75 px-2 text-[13px] font-extrabold whitespace-nowrap text-white outline-none backdrop-blur focus-visible:ring-3 focus-visible:ring-white/70 motion-safe:active:scale-[0.97]";

/** Cuánto queda en pantalla el aviso de "ya lo usaste". */
const AVISO_REPETIDA_MS = 4500;

/** El cartel abierto. `id` cambia con cada cartel nuevo, así uno nuevo reemplaza al anterior. */
type Panel = { datos: Borrador; id: number };

/** Lo de los códigos en el estudio: el botón para crear uno, el cartel para lanzarlo y la barra del código activo. */
export function CodigosEstudio({ vivoId, storeId, videoRef, inicial, productos, transmisor, configVoz, lanzarSoloMs, darA, alTerminarDarA, avisarWhatsapp, avisarArriba = false, ranuraVoz = null, ranuraAvisos = null, renderChat }: Props) {
  const [moderandoChat, setModerandoChat] = useState(false);
  const { activo, codigos, releer } = useCodigosVivo(vivoId, inicial);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [revisando, setRevisando] = useState(false);
  const [vozActiva, setVozActiva] = useState(true);
  // Cada foto se sube una sola vez, aunque haya que reintentar el lanzamiento.
  const subidas = useRef(new WeakMap<Blob, string>());
  const { pedidos } = usePedidosPuesto(storeId, vivoId);
  const porRevisar = pedidos.filter((p) => p.status === "pago_informado").length;
  const palabrasUsadas = useMemo(() => new Set(codigos.map((c) => normalizarCodigo(c.word))), [codigos]);
  // El aviso de palabra ya usada va en el medio de la pantalla (arriba se pierde mientras vende) y se va solo.
  const [repetida, setRepetida] = useState<{ palabra: string; vez: number } | null>(null);
  const codigoActivo = useMemo(
    () => (activo ? { palabra: normalizarCodigo(activo.word), precioCentavos: activo.price_cents } : null),
    [activo],
  );
  const voz = useVoz({
    transmisor,
    video: videoRef,
    vivoId,
    config: configVoz,
    palabrasUsadas,
    activa: vozActiva,
    codigoActivo,
    alRepetida: (p) => setRepetida((r) => ({ palabra: p.toUpperCase(), vez: (r?.vez ?? 0) + 1 })),
  });

  useEffect(() => {
    if (!repetida) return;
    const t = setTimeout(() => setRepetida(null), AVISO_REPETIDA_MS);
    return () => clearTimeout(t);
  }, [repetida]);

  const mostrar = (datos: Borrador) => setPanel((p) => ({ datos, id: (p?.id ?? 0) + 1 }));

  // Un cartel nuevo de la voz reemplaza al que esté abierto, salvo que repita la misma palabra
  // sin precio ("¡acuérdense, código ROJO!"): así no se pierde lo que ya corrigió.
  const [vozVista, setVozVista] = useState<Borrador | null>(null);
  if (voz.borrador !== vozVista) {
    setVozVista(voz.borrador);
    const nuevo = voz.borrador;
    const repite = nuevo && panel && nuevo.precio === null && normalizarCodigo(panel.datos.palabra) === normalizarCodigo(nuevo.palabra);
    // Con la hoja de "Darle una prenda" abierta no se abre otra encima: ese borrador se ignora.
    if (nuevo && !repite && !darA) mostrar(nuevo);
  }

  function cerrar() {
    setPanel(null);
    voz.descartar();
  }

  async function abrir() {
    // La foto se saca ahora, con lo que está mostrando en cámara.
    const foto = videoRef.current ? await fotoDelVideo(videoRef.current).catch(() => null) : null;
    mostrar({ foto, precio: null, palabra: "", cantidad: 1, productoId: null, porVoz: false });
  }

  async function lanzar(b: Borrador, id: number) {
    if (b.precio === null) throw new Error("Poné el precio.");
    let ruta: string | null = null;
    if (b.foto) {
      try {
        ruta = subidas.current.get(b.foto)
          ?? await subirFoto(storeId, "codigos", new File([b.foto], "codigo.jpg", { type: b.foto.type || "image/jpeg" }));
        subidas.current.set(b.foto, ruta);
      } catch (e) {
        console.error("Código: no se pudo subir la foto", e);
        throw new Error(e instanceof ErrorDeFoto ? e.message : "No se pudo subir la foto. Revisá tu conexión y probá de nuevo.");
      }
    }
    const r = await lanzarCodigo(vivoId, {
      palabra: b.palabra,
      precioCentavos: b.precio,
      cantidad: b.cantidad,
      foto: ruta,
      productoId: b.productoId,
      porVoz: b.porVoz,
    }).catch((e: unknown) => {
      console.error("lanzarCodigo: no respondió el servidor", e);
      return { ok: false as const, error: "No se pudo completar. Revisá tu conexión y probá de nuevo." };
    });
    if (!r.ok) throw new Error(r.error);
    // Si mientras tanto llegó otro cartel de la voz, ese queda abierto.
    setPanel((p) => (p?.id === id ? null : p));
    voz.descartar();
    await releer();
  }

  return (
    <>
      {renderChat?.({
        codigoActivo: activo?.word ?? null,
        alModerar: setModerandoChat,
        tarjetaCodigo: activo ? <CodigoActivo key={activo.id} codigo={activo} alCambiar={releer} /> : null,
      })}
      {/* El micrófono chico va en la fila de arriba, junto a EN VIVO. */}
      {ranuraVoz && createPortal(
        <ChipVoz
          estado={voz.estado}
          alCambiar={(prender) => {
            setVozActiva(prender);
            if (prender) voz.reintentar();
          }}
        />,
        ranuraVoz,
      )}
      {/* Arriba a la izquierda, debajo de la fila: los pagos para revisar, WhatsApp (al empezar) y lo que escuchó la voz. */}
      {ranuraAvisos && createPortal(
        <>
          {(porRevisar > 0 || (avisarArriba && avisarWhatsapp)) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {porRevisar > 0 && (
                <button
                  type="button"
                  onClick={() => setRevisando(true)}
                  className="min-h-9 rounded-full bg-limon px-3 text-xs font-extrabold text-background outline-none focus-visible:ring-3 focus-visible:ring-white/70 motion-safe:active:scale-[0.97]"
                >
                  {`Pagos para revisar (${porRevisar})`}
                </button>
              )}
              {avisarArriba && avisarWhatsapp?.("arriba")}
            </div>
          )}
          <AvisosVoz estado={voz.estado} aviso={voz.aviso} escuche={voz.escuche} />
        </>,
        ranuraAvisos,
      )}

      {/* Abajo, una sola fila: "+ Código" (más ancho), "Dar prenda" y "Pedidos". */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 grid grid-cols-[1.25fr_1fr_1fr] gap-1.5 px-3 pb-[max(env(safe-area-inset-bottom),1rem)] [&>*]:pointer-events-auto">
        <Button
          type="button"
          variant="limon"
          onClick={() => void abrir()}
          className="h-11 min-w-0 rounded-2xl px-2 text-[15px] font-extrabold shadow-lg"
        >
          + Código
        </Button>
        {/* Con la moderación o la hoja de dar prenda abiertas ya está ese botón: no se repite. */}
        {!moderandoChat && !darA ? (
          <button
            type="button"
            onClick={() => toast("Tocá en el chat el mensaje de quien te pidió la prenda.")}
            className={BOTON_SECUNDARIO}
          >
            Dar prenda
          </button>
        ) : (
          <span aria-hidden="true" />
        )}
        <button type="button" onClick={() => setRevisando(true)} className={`${BOTON_SECUNDARIO} gap-1.5`}>
          Pedidos
          {pedidos.length > 0 && (
            <em
              className={`min-w-5 rounded-full px-1.5 text-center text-xs font-extrabold not-italic tabular-nums ${porRevisar > 0 ? "bg-limon text-background" : "bg-white/20 text-white"}`}
            >
              {pedidos.length}
            </em>
          )}
        </button>
      </div>
      {revisando && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-end bg-black/60 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-(--duracion-base)"
          onClick={(e) => { if (e.target === e.currentTarget) setRevisando(false); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pagos para revisar"
            className="flex max-h-[92dvh] w-full flex-col gap-3 overflow-y-auto rounded-t-3xl bg-background p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] text-foreground motion-safe:animate-in motion-safe:slide-in-from-bottom motion-safe:duration-(--duracion-sheet)"
          >
            {/* Pasados los primeros minutos, avisar por WhatsApp queda acá, arriba de todo. */}
            {!avisarArriba && avisarWhatsapp?.("hoja")}
            <PedidosVivo storeId={storeId} vivoId={vivoId} titulo="Pedidos de este vivo" />
            <button type="button" onClick={() => setRevisando(false)} className="flex min-h-11 items-center justify-center rounded-full bg-secondary text-sm font-extrabold text-secondary-foreground">
              Cerrar
            </button>
          </div>
        </div>
      )}
      {repetida && (
        <div className="pointer-events-none absolute inset-x-6 top-1/2 z-20 flex -translate-y-1/2 justify-center">
          <p
            key={repetida.vez}
            role="alert"
            className="max-w-sm rounded-3xl border-2 border-limon bg-berenjena px-6 py-5 text-center text-white shadow-2xl motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:fade-in motion-safe:duration-(--duracion-base)"
          >
            <b className="block text-3xl font-extrabold tracking-wide text-limon">{repetida.palabra}</b>
            <span className="mt-1 block text-lg font-bold text-pretty">ya lo usaste en este vivo.</span>
            <span className="block text-base font-semibold text-white/80">Decí otra palabra.</span>
          </p>
        </div>
      )}
      {darA && <PanelDarPrenda destinataria={darA} codigos={codigos} alCerrar={alTerminarDarA} />}
      {panel && (
        <PanelCodigo
          key={panel.id}
          inicial={panel.datos}
          productos={productos}
          alLanzar={(b) => lanzar(b, panel.id)}
          alCerrar={cerrar}
          lanzarSoloMs={lanzarSoloMs}
          alDescartarSolo={(motivo) => {
            cerrar();
            toast(`No se lanzó: ${motivo}. Decilo de nuevo.`);
          }}
        />
      )}
    </>
  );
}

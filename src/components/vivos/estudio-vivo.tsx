"use client";

import { cn } from "cn";
import { Mic, MicOff, SwitchCamera } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { salirEnVivo, terminarVivo } from "@/app/mi-puesto/vivo/acciones";
import { entrarConGoogle } from "@/app/auth/acciones";
import { EnVivo } from "@/components/marca/en-vivo";
import { LogoTfl } from "@/components/marca/logo-tfl";
import { ChatEstudio } from "@/components/chat/chat-estudio";
import { CodigosEstudio } from "@/components/codigos/codigos-estudio";
import type { Destinataria } from "@/components/codigos/panel-dar-prenda";
import { PedidosVivo } from "@/components/codigos/pedidos-vivo";
import type { ProductoResumen } from "@/components/codigos/panel-codigo";
import type { Codigo } from "@/lib/codigos/tipos";
import type { ConfigDetector } from "@/lib/voz/detector";
import { BotonAvisarWhatsapp } from "@/components/vivos/boton-avisar-whatsapp";
import type { ConfigChat, MensajeChat } from "@/lib/chat/tipos";
import { createClient } from "@/lib/supabase/client";
import { contarMirando } from "@/lib/vivos/presencia";
import { vigilarSalida } from "@/lib/vivos/privacidad";
import { duracionVivoMs } from "@/lib/vivos/sala";
import { crearSenal } from "@/lib/vivos/senal";
import { CAMPOS_VIVO, type ConfigVivo, type Vivo } from "@/lib/vivos/tipos";
import { crearTransmisor, type EstadoTransmision, type Transmisor } from "@/lib/vivos/transmisor";

type Props = {
  tienda: { id: string; handle: string; name: string };
  /** URL para transmitir (WHIP): es una credencial, solo llega a la dueña y nunca se muestra ni se registra. */
  urlTransmitir: string;
  config: ConfigVivo;
  vivoAbierto: Vivo | null;
  chat: { config: ConfigChat; mensajes: MensajeChat[]; userId: string };
  /** `lanzarSoloMs`: la cuenta regresiva del cartel de la voz (de `code_config`). */
  codigos: { iniciales: Codigo[]; productos: ProductoResumen[]; voz: ConfigDetector; lanzarSoloMs: number };
};

/** Cómo terminó la transmisión en este celular. */
type Fin =
  | { tipo: "cerrado"; vivo: Vivo }
  | { tipo: "otro-celular" }
  | { tipo: "sin-sesion" };

type Fase = "vista-previa" | "saliendo" | "en-vivo" | "fin";

const ERROR_RED = "No se pudo completar. Revisá tu conexión y probá de nuevo.";
/** Hasta cuándo "Avisar por WhatsApp" se ve arriba en el vivo (después queda dentro de Pedidos). */
const AVISAR_ARRIBA_MS = 2 * 60_000;

/** Pantalla completa para salir en vivo: vista previa → en vivo → resumen. */
export function EstudioVivo(props: Props) {
  // Cada "Salir en vivo de nuevo" arma una pantalla nueva (cámara, señal y canales desde cero).
  const [intento, setIntento] = useState(0);
  // Next no cierra la pantalla al navegar: la esconde y al volver la muestra como quedó (Activity).
  // Acá cada visita tiene que empezar de cero, con los datos nuevos del servidor, no con el resumen del vivo anterior.
  const [visita, setVisita] = useState(0);
  useLayoutEffect(() => () => {
    setVisita((v) => v + 1);
    setIntento(0);
  }, []);
  // Un toque en "Salir en vivo" (en Mi puesto o "de nuevo") sale en vivo solo, sin otro botón.
  // Con "atrás" del navegador no: bfcacheId cambia solo al entrar con un link, así nadie sale al aire sin querer.
  const { bfcacheId } = useRouter();
  const [salidaSolaHecha, setSalidaSolaHecha] = useState<string | null>(null);
  return (
    <Estudio
      key={`${visita}-${intento}`}
      {...props}
      vivoAbierto={intento === 0 ? props.vivoAbierto : null}
      salirSolo={intento > 0 || salidaSolaHecha !== bfcacheId}
      alSalirSolo={() => setSalidaSolaHecha(bfcacheId)}
      alSalirDeNuevo={() => setIntento((i) => i + 1)}
    />
  );
}

function Estudio({
  tienda, urlTransmitir, config, vivoAbierto, chat, codigos, salirSolo, alSalirSolo, alSalirDeNuevo,
}: Props & { salirSolo: boolean; alSalirSolo(): void; alSalirDeNuevo(): void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const transmisorRef = useRef<Transmisor | null>(null);
  // El mismo transmisor, para la voz (que se suscribe a su micrófono).
  const [transmisor, setTransmisor] = useState<Transmisor | null>(null);
  const senalRef = useRef<{ avisarAhora(): void; detener(): void } | null>(null);
  const limpiezasRef = useRef<(() => void)[]>([]);
  const dispositivoRef = useRef<string | null>(null);
  const finRef = useRef(false);
  const fueraRef = useRef(false);
  const silenciadaRef = useRef(false);
  const mirandoRef = useRef(0);

  const [estadoTx, setEstadoTx] = useState<EstadoTransmision>("preparando");
  const [fase, setFase] = useState<Fase>("vista-previa");
  const [vivo, setVivo] = useState<Vivo | null>(null);
  const [fin, setFin] = useState<Fin | null>(null);
  const [silenciada, setSilenciada] = useState(false);
  const [avisoSilenciada, setAvisoSilenciada] = useState(false);
  const [mirando, setMirando] = useState(0);
  const [ahora, setAhora] = useState(() => Date.now());
  const [espejo, setEspejo] = useState(true);
  const [confirmando, setConfirmando] = useState(false);
  const [terminando, setTerminando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consejo, setConsejo] = useState(false);
  const [darA, setDarA] = useState<Destinataria | null>(null);
  // Lugares de la pantalla donde los códigos dibujan lo suyo: el micrófono en la fila de arriba y los avisos debajo.
  const [ranuraVoz, setRanuraVoz] = useState<HTMLSpanElement | null>(null);
  const [ranuraAvisos, setRanuraAvisos] = useState<HTMLDivElement | null>(null);

  // El consejo de no salir de la pantalla se ve también al arrancar el vivo, unos segundos.
  useEffect(() => {
    if (!consejo) return;
    const fuera = setTimeout(() => setConsejo(false), 10_000);
    return () => clearTimeout(fuera);
  }, [consejo]);

  /** Corta todo lo del vivo en este celular: señal, cuenta de gente, canal y cámara. */
  const cortarTodo = () => {
    for (const limpiar of limpiezasRef.current) limpiar();
    limpiezasRef.current = [];
    senalRef.current = null;
    transmisorRef.current?.detener();
    transmisorRef.current = null;
  };

  const terminarCon = (f: Fin) => {
    if (finRef.current) return;
    finRef.current = true;
    cortarTodo();
    setConfirmando(false);
    setFin(f);
    setFase("fin");
  };

  const alPrenderCamara = useEffectEvent(() => {
    if (!salirSolo) return;
    alSalirSolo();
    void salir();
  });

  // Cámara y privacidad: se arman al entrar y se apagan siempre al salir de la pantalla.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelado = false;
    // Se espera un instante: si React desmonta enseguida (modo desarrollo), no se pide la cámara dos veces.
    let ultimoEstado: EstadoTransmision = "preparando";
    const espera = setTimeout(() => {
      void crearTransmisor(video, (e) => {
        ultimoEstado = e;
        setEstadoTx(e);
      }).then((t) => {
        if (cancelado) { t.detener(); return; }
        if (silenciadaRef.current) t.silenciar(true);
        transmisorRef.current = t;
        setTransmisor(t);
        // Sale en vivo apenas prende la cámara. Sin cámara queda el aviso del permiso; si falla, el botón para reintentar.
        if (ultimoEstado === "vista-previa") alPrenderCamara();
      });
    }, 0);

    // Privacidad (no negociable): si sale de la pantalla, el micrófono se apaga en el acto.
    const dejarDeVigilar = vigilarSalida(
      document,
      () => {
        silenciadaRef.current = true;
        transmisorRef.current?.silenciar(true);
        setSilenciada(true);
        fueraRef.current = true;
        senalRef.current?.avisarAhora();
      },
      () => {
        fueraRef.current = false;
        senalRef.current?.avisarAhora();
        // Sigue silenciada: pudo haber salido por una llamada. Ella decide cuándo vuelve el sonido.
        setAvisoSilenciada(true);
      },
    );

    return () => {
      cancelado = true;
      clearTimeout(espera);
      dejarDeVigilar();
      cortarTodo();
    };
  }, []);

  // iPhone: la cámara de adelante cambia de tamaño (o de giro) después de los primeros cuadros y Safari
  // no vuelve a calcular el "cubrir toda la pantalla" (object-fit): la imagen queda chica, con franjas.
  // Recién se arreglaba al cambiar de cámara. Cada vez que el video avisa un tamaño nuevo, se le cambia
  // el ajuste un instante ("fill") y en el cuadro siguiente se le devuelve el de siempre (el de la clase),
  // así Safari lo recalcula. En los otros navegadores no se nota.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cuadro = 0;
    const recalcular = () => {
      cancelAnimationFrame(cuadro);
      video.style.objectFit = "fill";
      void video.offsetWidth; // fuerza a que el navegador lo acomode ya con "fill"
      cuadro = requestAnimationFrame(() => {
        video.style.objectFit = "";
      });
    };
    video.addEventListener("loadedmetadata", recalcular);
    video.addEventListener("resize", recalcular);
    return () => {
      cancelAnimationFrame(cuadro);
      video.removeEventListener("loadedmetadata", recalcular);
      video.removeEventListener("resize", recalcular);
      video.style.objectFit = "";
    };
  }, []);

  useEffect(() => {
    if (fase !== "en-vivo") return;
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, [fase]);

  const cambiarSilencio = () => {
    const si = !silenciadaRef.current;
    silenciadaRef.current = si;
    transmisorRef.current?.silenciar(si);
    setSilenciada(si);
    if (!si) setAvisoSilenciada(false);
    senalRef.current?.avisarAhora();
  };

  const cambiarCamara = async () => {
    await transmisorRef.current?.cambiarCamara();
    const pista = (videoRef.current?.srcObject as MediaStream | null)?.getVideoTracks()[0];
    // Solo la cámara de adelante se ve espejada (como un espejo); la de atrás, tal cual.
    setEspejo(pista?.getSettings().facingMode !== "environment");
  };

  async function salir() {
    const transmisor = transmisorRef.current;
    if (fase !== "vista-previa" || !transmisor) return;
    setFase("saliendo");
    setError(null);
    const dispositivo = (dispositivoRef.current ??= crypto.randomUUID());
    const r = await salirEnVivo(dispositivo).catch((e: unknown) => {
      console.error("Salir en vivo: no respondió el servidor", e);
      return { ok: false as const, error: ERROR_RED };
    });
    if (finRef.current || transmisorRef.current !== transmisor) {
      // La pantalla se cerró mientras salía en vivo: si el vivo recién se abrió, se cierra (sin imagen no sirve).
      if (r.ok && !vivoAbierto) {
        void terminarVivo(r.vivo.id).catch((e: unknown) => console.error("Cerrar el vivo abandonado", e));
      }
      return;
    }
    if (!r.ok) {
      setError(r.error);
      setFase("vista-previa");
      return;
    }
    const v = r.vivo;
    setVivo(v);
    setAhora(Date.now());
    // El cartel de "Saliste de la pantalla" es solo para cuando sale estando en vivo; el silencio sigue igual.
    setAvisoSilenciada(false);
    setFase("en-vivo");
    setConsejo(true);
    void transmisor.salirEnVivo(urlTransmitir);

    const supabase = createClient();
    const alCambiarVivo = (fila: Vivo) => {
      if (fila.ended_at) {
        terminarCon({ tipo: "cerrado", vivo: fila });
        return;
      }
      // El celular del vivo no se lee desde el navegador: se le pregunta a la base.
      // Un error (por ejemplo, sin conexión) no corta el vivo: eso lo sigue cubriendo la señal.
      void supabase.rpc("vivo_es_de_este_celular", { p_vivo: fila.id, p_device: dispositivo }).then(({ data, error: errorPregunta }) => {
        if (errorPregunta) console.error("Preguntar si el vivo sigue en este celular", errorPregunta);
        else if (data === false) terminarCon({ tipo: "otro-celular" });
      });
    };
    const releer = async () => {
      const { data, error: errorLectura } = await supabase.from("live_sessions").select(CAMPOS_VIVO).eq("id", v.id).maybeSingle();
      if (errorLectura) throw errorLectura;
      if (data) alCambiarVivo(data as Vivo);
      return data as Vivo | null;
    };

    const senal = crearSenal({
      vivoId: v.id,
      dispositivo,
      cadaSegundos: config.senal_cada_segundos,
      leer: () => ({ fuera: fueraRef.current, silenciada: silenciadaRef.current, mirando: mirandoRef.current }),
      renovarSesion: () => supabase.auth.refreshSession(),
      alResultado: (resultado) => {
        if (resultado === "otro_dispositivo") terminarCon({ tipo: "otro-celular" });
        else if (resultado === "sin_sesion") terminarCon({ tipo: "sin-sesion" });
        else if (resultado === "terminado") {
          // Se lee la fila para saber por qué terminó; si no se puede, se muestra el resumen igual.
          void releer().catch((e: unknown) => {
            console.error("Leer cómo terminó el vivo", e);
            return null;
          }).then((fila) => {
            if (!fila?.ended_at) terminarCon({ tipo: "cerrado", vivo: { ...v, ended_at: new Date().toISOString() } });
          });
        }
      },
    });
    senalRef.current = senal;
    senal.avisarAhora();

    const dejarDeContar = contarMirando(supabase, v.id, (n) => {
      mirandoRef.current = n;
      setMirando(n);
    });
    // Si otro celular toma el vivo o la plataforma lo corta, esta pantalla se entera por acá.
    // Nombre único y wait (igual que en la sala): el SUBSCRIBED llega recién cuando la base ya escucha los cambios.
    let cerrando = false;
    const canal = supabase
      .channel(`estudio:${v.id}:${crypto.randomUUID()}`, { config: { postgres_changes_options: { wait: true } } })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "live_sessions", filter: `id=eq.${v.id}` },
        (cambio) => alCambiarVivo(cambio.new as Vivo))
      .subscribe((estado, errorCanal) => {
        // Lo que cambió mientras el canal se conectaba no llega por el canal: se mira una vez.
        if (estado === "SUBSCRIBED") void releer().catch((e: unknown) => console.error("Revisar el vivo al conectar el canal", e));
        else if (estado === "CHANNEL_ERROR") console.error("Estudio: falló el canal del vivo", errorCanal);
        else if (estado === "TIMED_OUT") console.error("Estudio: el canal del vivo no respondió a tiempo");
        else if (estado === "CLOSED" && !cerrando) console.error("Estudio: se cerró el canal del vivo");
      });
    const cerrarCanal = () => { cerrando = true; void supabase.removeChannel(canal); };
    limpiezasRef.current = [senal.detener, dejarDeContar, cerrarCanal];
  }

  async function terminar() {
    if (!vivo || terminando) return;
    setTerminando(true);
    setError(null);
    const r = await terminarVivo(vivo.id).catch((e: unknown) => {
      console.error("Terminar el vivo: no respondió el servidor", e);
      return { ok: false as const, error: ERROR_RED };
    });
    setTerminando(false);
    if (r.ok) terminarCon({ tipo: "cerrado", vivo: r.vivo });
    else if (!finRef.current) {
      setConfirmando(false);
      setError(r.error);
    }
  }

  const enVivo = fase === "en-vivo";
  const camaraLista = estadoTx === "vista-previa" || estadoTx === "conectando" || estadoTx === "en-vivo" || estadoTx === "reconectando";
  const sinCamaraEnPrevia = fase !== "en-vivo" && fase !== "fin" && estadoTx === "sin-camara";
  // Va a salir en vivo solo (o ya está saliendo): todavía no es una vista previa para mirarse.
  const preparando = (fase === "saliendo" || (salirSolo && fase === "vista-previa")) && !sinCamaraEnPrevia && !error;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black text-white">
      <video
        ref={videoRef}
        playsInline
        autoPlay
        muted
        className={cn("absolute inset-0 size-full object-cover", espejo && "-scale-x-100")}
      />

      {fase !== "fin" && (
        <>
          {/* Sombras arriba y abajo para que los textos se lean sobre cualquier imagen. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-linear-to-b from-black/60 to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-linear-to-t from-black/75 to-transparent" />
        </>
      )}

      {fase !== "fin" && (
        <header className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 px-3 pt-[max(env(safe-area-inset-top),0.75rem)]">
          {enVivo && vivo ? (
            <>
              {/* Una fila: EN VIVO, el tiempo, cuántas miran y el micrófono chico de la voz. */}
              <div className="flex min-w-0 items-center gap-1.5">
                <EnVivo />
                <span className="rounded-full bg-background/60 px-2.5 py-1 text-xs font-bold tabular-nums backdrop-blur" aria-label="Tiempo en vivo">
                  {reloj(duracionVivoMs(vivo, ahora))}
                </span>
                <span className="rounded-full bg-background/60 px-2.5 py-1 text-xs font-bold tabular-nums whitespace-nowrap backdrop-blur" aria-label={`${mirando} mirando`}>
                  {`👁 ${mirando}`}
                </span>
                <span ref={setRanuraVoz} className="contents" />
              </div>
            </>
          ) : (
            <>
              {fase === "saliendo" ? (
                // Mientras sale en vivo no se puede irse: quedaría un vivo abierto sin imagen.
                <span className="size-11" aria-hidden="true" />
              ) : (
                <Link
                  href="/mi-puesto"
                  aria-label="Volver a mi puesto"
                  className="flex size-11 items-center justify-center rounded-full bg-black/55 text-xl backdrop-blur outline-none focus-visible:ring-3 focus-visible:ring-white/70"
                >
                  <span aria-hidden="true">✕</span>
                </Link>
              )}
              <span className="mt-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-bold backdrop-blur">
                {preparando
                  ? "Preparando tu vivo…"
                  : vivoAbierto ? "Vista previa · tu vivo sigue abierto" : "Vista previa · nadie te ve todavía"}
              </span>
              <span className="size-11" aria-hidden="true" />
            </>
          )}
        </header>
      )}

      {silenciada && fase !== "fin" && !enVivo && (
        <p className="absolute top-[calc(max(env(safe-area-inset-top),0.75rem)+3.25rem)] left-3 rounded-full bg-limon px-4 py-1.5 text-sm font-extrabold text-background shadow-lg">
          🔇 Silenciada
        </p>
      )}

      {enVivo && (
        // Arriba a la izquierda, debajo de la fila: "Silenciada" y los avisos de los códigos y la voz.
        // A la derecha queda lugar para Terminar y los botones redondos.
        <div data-testid="avisos-estudio" className="pointer-events-none absolute top-[calc(max(env(safe-area-inset-top),0.75rem)+2.75rem)] right-[7.5rem] left-3 z-10 flex flex-col items-start gap-1.5">
          {error && (
            <p role="alert" className="rounded-2xl border border-vivo bg-berenjena px-4 py-3 text-sm font-semibold text-white shadow-lg">
              {error}
            </p>
          )}
          {silenciada && (
            <p className="rounded-full bg-limon px-4 py-1.5 text-sm font-extrabold text-background shadow-lg">
              🔇 Silenciada
            </p>
          )}
          <div ref={setRanuraAvisos} className="flex max-w-full flex-col items-start gap-1.5 [&_button]:pointer-events-auto" />
        </div>
      )}

      {enVivo && (estadoTx === "reconectando" || estadoTx === "conectando") && (
        <p role="status" className="absolute top-1/3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-2xl bg-black/65 px-5 py-3 text-base font-bold backdrop-blur">
          <LogoTfl tamano={24} conFondo={false} className="apertura-logo" />
          {estadoTx === "conectando" ? "Conectando…" : "Reconectando…"}
        </p>
      )}

      {enVivo && avisoSilenciada && silenciada && (
        <div role="status" className="absolute inset-x-6 top-1/3 z-20 flex flex-col items-center gap-3 rounded-3xl border-2 border-limon bg-berenjena p-5 text-center text-white shadow-2xl">
          <p className="text-xl font-extrabold">Estás silenciada</p>
          <p className="text-sm text-white/80">Saliste de la pantalla y apagamos tu micrófono. Nadie te escucha.</p>
          <button type="button" onClick={cambiarSilencio} className="h-12 w-full rounded-full bg-limon text-base font-extrabold text-background outline-none focus-visible:ring-3 focus-visible:ring-white/70">
            Activar sonido
          </button>
        </div>
      )}

      {enVivo && estadoTx === "sin-camara" && (
        <div role="alert" className="absolute inset-x-6 top-1/3 z-20 flex flex-col items-center gap-3 rounded-3xl bg-black/80 p-5 text-center backdrop-blur">
          <p className="text-lg font-extrabold">Se apagó la cámara</p>
          <BotonClaro onClick={() => void transmisorRef.current?.volverATransmitir()}>Volver a transmitir</BotonClaro>
        </div>
      )}

      {sinCamaraEnPrevia && <PermisoCamara alProbar={() => void transmisorRef.current?.volverATransmitir()} />}

      {/* En vivo el error va en la columna de avisos de la izquierda, para no tapar Terminar. */}
      {error && fase !== "fin" && !enVivo && (
        <p role="alert" className="absolute inset-x-4 top-[calc(max(env(safe-area-inset-top),0.75rem)+3.25rem)] z-20 rounded-2xl border border-vivo bg-berenjena px-4 py-3 text-sm font-semibold text-white shadow-lg">
          {error}
        </p>
      )}

      {(fase === "vista-previa" || fase === "saliendo") && !sinCamaraEnPrevia && (
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 px-4 pb-[max(env(safe-area-inset-bottom),1rem)]">
          <ConsejoNoSalir />
          <div className="flex items-end justify-between gap-2">
            <BotonAvisarWhatsapp handle={tienda.handle} momento="antes" />
            <div className="flex gap-3">
              <BotonRedondo icono={<SwitchCamera />} texto="Cámara" etiqueta="Cambiar cámara" onClick={() => void cambiarCamara()} disabled={!camaraLista} />
              <BotonRedondo icono={silenciada ? <MicOff /> : <Mic />} texto={silenciada ? "Activar sonido" : "Silenciar"} onClick={cambiarSilencio} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => void salir()}
            disabled={estadoTx !== "vista-previa" || fase === "saliendo"}
            className="h-16 w-full rounded-full bg-vivo-fuerte text-lg font-extrabold text-white shadow-[0_8px_30px_-6px] shadow-vivo/70 outline-none transition-[scale,opacity] duration-(--duracion-instant) ease-out focus-visible:ring-3 focus-visible:ring-white/70 disabled:opacity-60 motion-safe:active:scale-[0.98]"
          >
            {fase === "saliendo" ? "Saliendo en vivo…" : estadoTx === "preparando" ? "Prendiendo la cámara…" : "Salir en vivo"}
          </button>
        </div>
      )}

      {enVivo && consejo && !confirmando && (
        <div className="absolute inset-x-4 top-1/2 z-10 -translate-y-1/2">
          <ConsejoNoSalir />
        </div>
      )}

      {enVivo && vivo && (
        <CodigosEstudio
          vivoId={vivo.id}
          storeId={tienda.id}
          videoRef={videoRef}
          inicial={codigos.iniciales}
          productos={codigos.productos}
          transmisor={transmisor}
          configVoz={codigos.voz}
          lanzarSoloMs={codigos.lanzarSoloMs}
          darA={darA}
          alTerminarDarA={() => setDarA(null)}
          ranuraVoz={ranuraVoz}
          ranuraAvisos={ranuraAvisos}
          // Avisar por WhatsApp sirve al empezar: los primeros 2 minutos va arriba; después, dentro de Pedidos.
          avisarArriba={duracionVivoMs(vivo, ahora) < AVISAR_ARRIBA_MS}
          avisarWhatsapp={(lugar) => (
            <BotonAvisarWhatsapp
              handle={tienda.handle}
              momento="durante"
              className={lugar === "arriba" ? "min-h-9 px-3 text-xs text-background" : "w-full text-background"}
            />
          )}
          renderChat={({ codigoActivo, alModerar, tarjetaCodigo }) => (
            <ChatEstudio
              vivo={{ id: vivo.id, storeId: tienda.id }}
              inicial={chat.mensajes}
              config={chat.config}
              userId={chat.userId}
              // Justo encima de la fila de botones de abajo (44 px + el espacio entre los dos).
              claseBase="bottom-[calc(max(env(safe-area-inset-bottom),1rem)+3.25rem)]"
              encimaDelCampo={tarjetaCodigo && <div className="flex flex-col gap-1.5">{tarjetaCodigo}</div>}
              alDarPrenda={setDarA}
              codigoActivo={codigoActivo}
              alModerar={alModerar}
            />
          )}
        />
      )}

      {enVivo && (
        // A la derecha, debajo de la fila de arriba: Terminar y, debajo, los botones redondos de sonido y cámara.
        <div className="absolute right-3 top-[calc(max(env(safe-area-inset-top),0.75rem)+2.5rem)] z-10 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmando(true)}
            className="min-h-10 shrink-0 rounded-full border-[1.5px] border-white/30 bg-background/60 px-4 text-[13px] font-bold text-white outline-none backdrop-blur focus-visible:ring-3 focus-visible:ring-white/70 motion-safe:active:scale-[0.97]"
          >
            Terminar
          </button>
          <div className="flex flex-col items-center gap-2">
            <BotonRedondo icono={silenciada ? <MicOff /> : <Mic />} texto={silenciada ? "Activar sonido" : "Silenciar"} sinTexto onClick={cambiarSilencio} />
            <BotonRedondo icono={<SwitchCamera />} texto="Cámara" etiqueta="Cambiar cámara" sinTexto onClick={() => void cambiarCamara()} disabled={!camaraLista} />
          </div>
        </div>
      )}

      {enVivo && confirmando && (
        <div className="absolute inset-0 z-30 flex items-end bg-black/60 p-4 pb-[max(env(safe-area-inset-bottom),1rem)]">
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirmar-fin" className="flex w-full flex-col gap-3 rounded-3xl bg-background p-5 text-foreground">
            <p id="confirmar-fin" className="text-lg font-extrabold">¿Seguro que querés terminar el vivo?</p>
            <p className="text-sm text-muted-foreground">Quien está mirando va a ver que terminó.</p>
            <button
              type="button"
              onClick={() => void terminar()}
              disabled={terminando}
              className="h-12 rounded-full bg-vivo-fuerte text-base font-extrabold text-white outline-none focus-visible:ring-3 focus-visible:ring-vivo/40 disabled:opacity-60"
            >
              {terminando ? "Terminando…" : "Sí, terminar"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              // El foco arranca en la opción segura: un toque sin querer no corta el vivo.
              autoFocus
              className="h-12 rounded-full bg-secondary text-base font-bold text-secondary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Seguir en vivo
            </button>
          </div>
        </div>
      )}

      {fase === "fin" && fin && <PantallaFin fin={fin} storeId={tienda.id} alSalirDeNuevo={alSalirDeNuevo} />}
    </div>
  );
}

function ConsejoNoSalir() {
  return (
    <p className="rounded-2xl border border-limon/50 bg-background/80 px-4 py-3 text-sm leading-snug backdrop-blur">
      <span aria-hidden="true">📌 </span>
      Mientras estés en vivo no salgas de esta pantalla. Si salís, se silencia el micrófono y la gente ve
      “Vuelvo en un momento”.
    </p>
  );
}

/** Botón redondo translúcido. Con `sinTexto` (en vivo) no se ve el texto, pero el lector de pantalla lo lee igual. */
function BotonRedondo({
  icono, texto, etiqueta, onClick, disabled, sinTexto = false,
}: { icono: ReactNode; texto: string; etiqueta?: string; onClick(): void; disabled?: boolean; sinTexto?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={sinTexto ? (etiqueta ?? texto) : etiqueta}
      className="group flex min-w-14 flex-col items-center gap-1 outline-none disabled:opacity-50 [&:focus-visible>span:first-child]:ring-3 [&:focus-visible>span:first-child]:ring-white/70"
    >
      <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-full bg-background/60 backdrop-blur transition-[scale] duration-(--duracion-instant) ease-out motion-safe:group-active:scale-95 [&_svg]:size-5">
        {icono}
      </span>
      {!sinTexto && <span className="text-[11px] font-semibold leading-none drop-shadow">{texto}</span>}
    </button>
  );
}

function BotonClaro({ children, onClick }: { children: ReactNode; onClick(): void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-12 w-full rounded-full bg-limon px-5 text-base font-extrabold text-background outline-none focus-visible:ring-3 focus-visible:ring-white/70"
    >
      {children}
    </button>
  );
}

function PermisoCamara({ alProbar }: { alProbar(): void }) {
  return (
    <div role="alert" className="absolute inset-0 flex flex-col justify-center gap-5 overflow-y-auto bg-black px-6 py-16">
      <h1 className="text-2xl font-extrabold">Necesitamos tu cámara y tu micrófono</h1>
      <p className="text-white/80">Para salir en vivo, el navegador tiene que dejarnos usarlos. Así se habilitan:</p>
      <section className="flex flex-col gap-1">
        <h2 className="font-bold">En iPhone</h2>
        <p className="text-sm text-white/80">Ajustes → Safari → Cámara y Micrófono → Permitir. Después volvé acá.</p>
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="font-bold">En Android</h2>
        <p className="text-sm text-white/80">Tocá el candado de la barra de direcciones → Permisos → activá Cámara y Micrófono.</p>
      </section>
      <BotonClaro onClick={alProbar}>Probar de nuevo</BotonClaro>
      <Link href="/mi-puesto" className="flex h-11 items-center justify-center font-semibold text-white/80 underline-offset-4 hover:underline">
        Volver a mi puesto
      </Link>
    </div>
  );
}

function PantallaFin({ fin, storeId, alSalirDeNuevo }: { fin: Fin; storeId: string; alSalirDeNuevo(): void }) {
  // La hora se toma una sola vez al mostrar el resumen (solo se usa si el vivo no trae su hora de cierre).
  const [ahora] = useState(() => Date.now());
  const volver = (
    <Link
      href="/mi-puesto"
      className="flex h-14 items-center justify-center rounded-full bg-limon text-base font-extrabold text-background outline-none focus-visible:ring-3 focus-visible:ring-white/70"
    >
      Volver a mi puesto
    </Link>
  );

  if (fin.tipo === "otro-celular") {
    return (
      <Aviso titulo="Seguís el vivo en otro celular" texto="Este celular dejó de transmitir. Tu vivo sigue desde el otro.">
        {volver}
      </Aviso>
    );
  }
  if (fin.tipo === "sin-sesion") {
    return (
      <Aviso titulo="Se cerró tu sesión. Volvé a entrar para seguir en vivo." texto="Tu vivo queda abierto unos minutos: entrá y tocá Salir en vivo.">
        <form action={entrarConGoogle}>
          <input type="hidden" name="next" value="/mi-puesto/vivo" />
          <button type="submit" className="flex h-14 w-full items-center justify-center rounded-full bg-limon text-base font-extrabold text-background outline-none focus-visible:ring-3 focus-visible:ring-white/70">
            Entrar con Google
          </button>
        </form>
      </Aviso>
    );
  }

  const { vivo } = fin;
  if (vivo.end_reason === "plataforma") {
    return (
      <Aviso titulo="La plataforma terminó este vivo" texto="Un administrador de Tu Feria Live cortó la transmisión. Quien miraba ya no te ve.">
        {volver}
      </Aviso>
    );
  }

  const porAusencia = vivo.end_reason === "sin_senal";
  return (
    <section className="absolute inset-0 flex flex-col justify-center gap-6 overflow-y-auto bg-primary px-6 py-16 text-primary-foreground">
      <h1 className="text-3xl leading-tight font-extrabold text-balance">
        {porAusencia ? "Tu vivo terminó porque estuviste afuera mucho tiempo" : "¡Terminó tu vivo! 🎉"}
      </h1>
      <dl className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1 rounded-3xl bg-white/12 p-4">
          <dt className="text-sm text-white/80">Duró</dt>
          <dd className="text-2xl leading-tight font-extrabold tabular-nums">{duracionEnPalabras(duracionVivoMs(vivo, ahora))}</dd>
        </div>
        <div className="flex flex-col gap-1 rounded-3xl bg-white/12 p-4">
          <dt className="text-sm text-white/80">Más gente mirando a la vez</dt>
          <dd className="text-3xl font-extrabold tabular-nums">{vivo.peak_viewers}</dd>
        </div>
      </dl>
      <PedidosVivo storeId={storeId} vivoId={vivo.id} titulo="Pedidos de este vivo" />
      <div className="flex flex-col gap-3">
        {porAusencia && (
          <button
            type="button"
            onClick={alSalirDeNuevo}
            className="flex h-14 items-center justify-center rounded-full bg-vivo-fuerte text-base font-extrabold text-white outline-none focus-visible:ring-3 focus-visible:ring-white/70"
          >
            Salir en vivo de nuevo
          </button>
        )}
        {volver}
      </div>
    </section>
  );
}

function Aviso({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <section role="alert" className="absolute inset-0 flex flex-col justify-center gap-4 overflow-y-auto bg-primary px-6 py-16 text-primary-foreground">
      <h1 className="text-3xl leading-tight font-extrabold text-balance">{titulo}</h1>
      <p className="text-white/85">{texto}</p>
      <div className="mt-4 flex flex-col gap-3">{children}</div>
    </section>
  );
}

const dosCifras = (n: number) => String(n).padStart(2, "0");

/** mm:ss (los minutos siguen contando después de la hora). */
function reloj(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${dosCifras(Math.floor(s / 60))}:${dosCifras(s % 60)}`;
}

function duracionEnPalabras(ms: number): string {
  const minutos = Math.round(ms / 60_000);
  if (minutos < 1) return "menos de 1 min";
  if (minutos < 60) return `${minutos} min`;
  const resto = minutos % 60;
  return resto ? `${Math.floor(minutos / 60)} h ${resto} min` : `${Math.floor(minutos / 60)} h`;
}

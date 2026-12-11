"use client";

import { cn } from "cn";
import Link from "next/link";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { CodigosSala } from "@/components/codigos/codigos-sala";
import { PagosTerminado } from "@/components/codigos/pagos-terminado";
import { Foto } from "@/components/fotos/foto";
import { BuscandoFoco } from "@/components/marca/buscando-foco";
import { EnVivo } from "@/components/marca/en-vivo";
import { BotonSeguir } from "@/components/tiendas/boton-seguir";
import { EsperaFeria } from "@/components/vivos/espera-feria";
import { useSalaVivo } from "@/components/vivos/use-sala-vivo";
import type { Codigo } from "@/lib/codigos/tipos";
import type { ConfigChat, MensajeChat, SilencioChat } from "@/lib/chat/tipos";
import { formatARS } from "@/lib/format/plata";
import type { OpcionEntrega } from "@/lib/tiendas/tipos";
import type { ConfigVivo, Vivo } from "@/lib/vivos/tipos";

type Props = {
  tienda: { id: string; handle: string; name: string; zone: string; avatar_path: string | null; cover_path: string | null; live_schedule_note: string | null };
  /** Hasta 3 productos visibles, con su primera foto. */
  productos: { id: string; price_cents: number; foto: string | null }[];
  vivoInicial: Vivo | null;
  config: ConfigVivo;
  siguiendo: boolean;
  /** La sala es de quien mira: no se ofrece seguirla. */
  esMia: boolean;
  conSesion: boolean;
  /** El chat: valores, últimos mensajes, mi silencio y quién soy (null: visitante). */
  chat: { config: ConfigChat; mensajes: MensajeChat[]; silencio: SilencioChat; userId: string | null };
  /** Los códigos del vivo al cargar y cuántos segundos queda el cartel de la ganadora. */
  codigos: { iniciales: Codigo[]; cartelSegundos: number };
  /** Las formas de entrega del puesto, para elegirla al ganar un código. */
  entregas: OpcionEntrega[];
};

/** La sala de la compradora: espera animada, el vivo a pantalla completa y, al terminar, otra vez la espera. Siempre oscura. */
export function SalaVivo(props: Props) {
  // Next no cierra la pantalla al navegar: la esconde y al volver la muestra como quedó (Activity).
  // La sala arranca de cero en cada visita, como recién cargada: sin el cierre del vivo anterior ni su reproductor.
  const [visita, setVisita] = useState(0);
  useLayoutEffect(() => () => setVisita((v) => v + 1), []);
  return <Sala key={visita} {...props} />;
}

function Sala({ tienda, productos, vivoInicial, config, siguiendo, esMia, conSesion, chat, codigos, entregas }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { vivo, estado, mirando, reproduccion, sinSonido, activarSonido, canalListo } = useSalaVivo(tienda.id, vivoInicial, config, videoRef);
  const abierto = estado === "en-vivo" || estado === "vuelve-pronto" || estado === "reconectando-feriante";
  const linkTienda = `/@${tienda.handle}`;

  return (
    // data-canal: avisa (a las pruebas) que los cambios del vivo ya llegan solos.
    <main data-canal={canalListo ? "listo" : "conectando"} className="fixed inset-0 z-50 overflow-hidden bg-black text-white">
      {/* El video está siempre montado (así el reproductor lo encuentra); se ve solo con el vivo abierto. */}
      <video ref={videoRef} playsInline autoPlay className={cn("absolute inset-0 size-full object-cover", !abierto && "hidden")} />

      {abierto && (
        <>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-linear-to-b from-black/60 to-transparent" />
          {/* Fondo suave para que se lea el chat. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-black/50 to-transparent" />
        </>
      )}

      {/* Antes del vivo y después de que terminó, la misma feria: casi nunca vuelve a salir enseguida. */}
      {(estado === "esperando" || estado === "terminado") && (
        <div className="absolute inset-0 overflow-y-auto pt-[calc(max(env(safe-area-inset-top),0.5rem)+3.75rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          <EsperaFeria nombre={tienda.name} termino={estado === "terminado"} />
          <div className="flex flex-col gap-4 px-4 pt-5">
            {tienda.live_schedule_note && (
              <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-pretty wrap-anywhere">
                <span aria-hidden="true">📅 </span>Suele estar en vivo {tienda.live_schedule_note}
              </p>
            )}
            {productos.length > 0 && (
              <section aria-labelledby="mientras-tanto" className="flex flex-col gap-3">
                <h2 id="mientras-tanto" className="font-bold">Mientras tanto, mirá lo que tiene</h2>
                <ul className="grid grid-cols-3 gap-2">
                  {productos.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`${linkTienda}/p/${p.id}`}
                        className="flex flex-col overflow-hidden rounded-xl bg-white/10 outline-none focus-visible:ring-3 focus-visible:ring-white/70"
                      >
                        {p.foto ? (
                          <Foto path={p.foto} tamano="chica" alt="" className="aspect-square w-full object-cover" />
                        ) : (
                          <div className="aspect-square bg-white/5" />
                        )}
                        <b className="px-2 py-1.5 text-sm tabular-nums">{formatARS(p.price_cents)}</b>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {/* Quien ganó una prenda sigue pudiendo pagarla aunque la feriante haya cortado. */}
            {estado === "terminado" && vivo && (
              <PagosTerminado
                key={vivo.id}
                vivoId={vivo.id}
                userId={chat.userId}
                iniciales={codigos.iniciales}
                tienda={{ name: tienda.name, zone: tienda.zone }}
                entregas={entregas}
              />
            )}
            {estado === "terminado" && (
              <Link
                href={linkTienda}
                className="flex h-14 w-full items-center justify-center rounded-full bg-white text-base font-extrabold text-primary outline-none focus-visible:ring-3 focus-visible:ring-white/70"
              >
                Ver su tienda
              </Link>
            )}
          </div>
        </div>
      )}

      <Cabecera tienda={tienda} siguiendo={siguiendo} esMia={esMia} conSesion={conSesion} linkTienda={linkTienda}>
        {abierto && (
          <div className="flex items-center gap-2">
            <EnVivo />
            <span className="rounded-full bg-black/55 px-3 py-1 text-sm font-bold tabular-nums backdrop-blur" aria-label={`${mirando} mirando`}>
              {`👁 ${mirando}`}
            </span>
          </div>
        )}
      </Cabecera>

      {estado === "en-vivo" && vivo?.muted && (
        <p role="status" className="absolute top-[calc(max(env(safe-area-inset-top),0.5rem)+6.5rem)] left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-4 py-1.5 text-sm font-bold whitespace-nowrap backdrop-blur">
          <span aria-hidden="true">🔇 </span>Sin sonido por un momento
        </p>
      )}

      {estado === "en-vivo" && reproduccion === "reconectando" && <Cartel>Reconectando…</Cartel>}
      {estado === "vuelve-pronto" && <BuscandoFoco texto={`${tienda.name} vuelve en un momento`} fotoPath={tienda.cover_path ?? tienda.avatar_path} />}
      {estado === "reconectando-feriante" && <BuscandoFoco texto={`${tienda.name} se está reconectando`} fotoPath={tienda.cover_path ?? tienda.avatar_path} />}

      {/* Con la feriante silenciada no hay sonido para activar: el botón aparece cuando ella vuelve a hablar. */}
      {abierto && sinSonido && !vivo?.muted && (
        <button
          type="button"
          onClick={activarSonido}
          className="absolute bottom-[calc(max(env(safe-area-inset-bottom),1rem)+33dvh+5rem)] left-1/2 min-h-12 -translate-x-1/2 rounded-full bg-white px-6 text-base font-extrabold whitespace-nowrap text-primary shadow-lg outline-none focus-visible:ring-3 focus-visible:ring-white/70 motion-safe:active:scale-[0.97]"
        >
          <span aria-hidden="true">🔊 </span>Tocá para activar el sonido
        </button>
      )}

      {/* El chat vive mientras el vivo está abierto; al terminar se va con el resto de la sala en vivo. */}
      {abierto && vivo && (
        <CodigosSala
          key={vivo.id}
          codigos={{ ...codigos, entregas, tienda: { name: tienda.name, zone: tienda.zone } }}
          vivo={{ id: vivo.id, storeId: tienda.id }}
          inicial={chat.mensajes}
          silencioInicial={chat.silencio}
          config={chat.config}
          userId={chat.userId}
          handle={tienda.handle}
        />
      )}
    </main>
  );
}

function Cabecera({
  tienda, siguiendo, esMia, conSesion, linkTienda, children,
}: Pick<Props, "tienda" | "siguiendo" | "esMia" | "conSesion"> & { linkTienda: string; children: ReactNode }) {
  return (
    <header className="absolute inset-x-0 top-0 z-10 flex flex-col gap-2 bg-black/45 px-3 pt-[max(env(safe-area-inset-top),0.5rem)] pb-2 backdrop-blur">
      <div className="flex items-center gap-2">
        {tienda.avatar_path ? (
          <Foto path={tienda.avatar_path} tamano="chica" alt="" className="size-10 shrink-0 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-accent font-extrabold text-primary">
            {tienda.name.charAt(0)}
          </span>
        )}
        <p className="min-w-0 flex-1 truncate font-bold">{tienda.name}</p>
        {!esMia && (
          <BotonSeguir storeId={tienda.id} handle={tienda.handle} siguiendo={siguiendo} conSesion={conSesion} volverA={`${linkTienda}/vivo`} />
        )}
        <Link
          href={linkTienda}
          aria-label="Cerrar la sala"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-black/55 text-xl outline-none focus-visible:ring-3 focus-visible:ring-white/70"
        >
          <span aria-hidden="true">✕</span>
        </Link>
      </div>
      {children}
    </header>
  );
}

/** Cartel centrado sobre la imagen (sin taparla de negro). Los nombres largos se cortan en renglones. */
function Cartel({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="absolute inset-x-6 top-1/3 mx-auto max-w-sm rounded-2xl border border-berenjena-clara/60 bg-background/80 px-5 py-4 text-center text-lg leading-snug font-bold text-balance wrap-anywhere backdrop-blur">
      {children}
    </p>
  );
}

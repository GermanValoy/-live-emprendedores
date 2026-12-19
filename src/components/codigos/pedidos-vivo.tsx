"use client";

import { Receipt } from "lucide-react";
import { useEffect, useState } from "react";
import { confirmarPago, darMasTiempo, ofrecerAOtra, rechazarPago, urlComprobante } from "@/app/mi-puesto/pedidos/acciones";
import { Foto } from "@/components/fotos/foto";
import { Button } from "@/components/ui/button";
import { COLOR_ESTADO } from "@/lib/codigos/estados";
import type { Pedido } from "@/lib/codigos/tipos";
import { formatFechaTucuman } from "@/lib/format/fecha";
import { formatARS } from "@/lib/format/plata";
import { resumirVivo } from "@/lib/codigos/resumen-vivo";
import { alServidor } from "@/lib/red";
import { type CodigoDePedido, type VivoDePedido, usePedidosPuesto } from "./use-pedidos-puesto";

const BOTON =
  "flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-extrabold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 motion-safe:active:scale-[0.97]";
const ENTREGA: Record<string, string> = { pickup: "Retiro", shipping: "Envío", meetup: "Punto de encuentro" };
const ESTADO: Record<Pedido["status"], string> = {
  por_pagar: "Por pagar",
  pago_informado: "Avisó que pagó",
  en_revision: "En revisión",
  pagado: "Pagado",
  vencido: "Vencido",
  anulado: "Anulado",
};

/** Minutos que le quedan a la compradora para pagar (0 si ya pasó el plazo), al día cada 30 segundos. */
function useMinutosRestantes(deadline: string | null, activo: boolean): number | null {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    if (!activo) return;
    const id = setInterval(() => setAhora(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [activo]);
  if (!activo || !deadline) return null;
  return Math.max(0, Math.ceil((new Date(deadline).getTime() - ahora) / 60_000));
}

/** El link para escribirle a la compradora: con 10 dígitos es un celular argentino sin el 54 9. */
export function linkWhatsapp(numero: string): string {
  const digitos = numero.replace(/\D/g, "");
  return digitos.length === 10 ? `https://wa.me/549${digitos}` : `https://wa.me/${digitos}`;
}

type Resultado = { ok: true } | { ok: false; error: string };

function FilaPedido({ pedido, codigo, inicioVivo, aRevisar = false }: { pedido: Pedido; codigo: CodigoDePedido | undefined; inicioVivo?: string; aRevisar?: boolean }) {
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [masTiempo, setMasTiempo] = useState(false);
  const [confirmaOfrecer, setConfirmaOfrecer] = useState(false);
  const [comprobante, setComprobante] = useState<string | null>(null);

  async function hacer(accion: () => Promise<Resultado>) {
    setTrabajando(true);
    setError(null);
    const r = await alServidor(accion);
    setTrabajando(false);
    if (!r.ok) setError(r.error);
    else {
      setMasTiempo(false);
      setConfirmaOfrecer(false);
    }
  }

  async function verComprobante() {
    setTrabajando(true);
    setError(null);
    const r = await alServidor(() => urlComprobante(pedido.id));
    setTrabajando(false);
    if (!r.ok) setError(r.error);
    else if ("url" in r) setComprobante(r.url);
  }

  const apagado = pedido.status === "vencido" || pedido.status === "anulado";
  const minutos = useMinutosRestantes(pedido.deadline, pedido.status === "por_pagar");
  const puedeConfirmar = pedido.status === "pago_informado" || pedido.status === "en_revision";
  return (
    <li data-estado={pedido.status} className={`flex flex-col gap-2 rounded-2xl border p-3 ${aRevisar ? "border-limon border-2" : "border-border"} ${apagado ? "bg-muted text-muted-foreground" : "bg-card text-card-foreground"}`}>
      <div className="flex items-center gap-3">
        {codigo?.photo_path ? (
          <Foto path={codigo.photo_path} tamano="chica" alt="" className={`size-14 shrink-0 rounded-xl object-cover ${apagado ? "grayscale" : ""}`} />
        ) : (
          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl bg-accent text-xl">🛍️</span>
        )}
        <p className="min-w-0 flex-1 text-sm leading-tight">
          <b className="block truncate text-base">{codigo?.label ?? "Prenda"}</b>
          <span className="block">{pedido.delivery_kind ? ENTREGA[pedido.delivery_kind] : "Entrega sin elegir"}</span>
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <b className={`rounded-full px-2.5 py-0.5 text-xs ${COLOR_ESTADO[pedido.status]}`}>{ESTADO[pedido.status]}</b>
            {minutos !== null && <span className="text-xs font-semibold text-limon">{minutos > 0 ? `quedan ${minutos} min` : "se le acabó el tiempo"}</span>}
          </span>
          {inicioVivo && <span className="block text-xs text-muted-foreground">{`Vivo del ${formatFechaTucuman(inicioVivo)}`}</span>}
          {pedido.given_by_owner && <span className="block text-xs text-muted-foreground">Se la diste vos</span>}
        </p>
        <b className="text-lg tabular-nums">{formatARS(pedido.total_cents)}</b>
      </div>

      {pedido.reported_at && (
        <button
          type="button"
          disabled={trabajando}
          onClick={() => void verComprobante()}
          className={`${BOTON} gap-2 bg-secondary text-secondary-foreground ${aRevisar ? "min-h-24 w-full rounded-2xl border border-dashed border-limon text-base" : "self-start"}`}
        >
          {aRevisar && <Receipt aria-hidden="true" className="size-6" />}
          Ver comprobante
        </button>
      )}

      {(puedeConfirmar || pedido.status === "por_pagar") && (
        <div className={aRevisar ? "grid grid-cols-2 gap-2" : "flex flex-wrap gap-2"}>
          {pedido.status === "pago_informado" && (
            aRevisar ? (
              <Button type="button" variant="secondary" disabled={trabajando} onClick={() => void hacer(() => rechazarPago(pedido.id))} className="h-14 rounded-full text-base font-extrabold">
                No llegó
              </Button>
            ) : (
              <button type="button" disabled={trabajando} onClick={() => void hacer(() => rechazarPago(pedido.id))} className={`${BOTON} bg-secondary text-secondary-foreground`}>
                No llegó
              </button>
            )
          )}
          {puedeConfirmar && (
            aRevisar ? (
              <Button type="button" variant="exito" disabled={trabajando} onClick={() => void hacer(() => confirmarPago(pedido.id))} className={`h-14 rounded-full text-base font-extrabold ${pedido.status === "pago_informado" ? "" : "col-span-2"}`}>
                ✓ Llegó el pago
              </Button>
            ) : (
              <button type="button" disabled={trabajando} onClick={() => void hacer(() => confirmarPago(pedido.id))} className={`${BOTON} bg-exito text-[#1E0820]`}>
                ✓ Llegó el pago
              </button>
            )
          )}
          {pedido.status === "por_pagar" && (
            <button type="button" disabled={trabajando} aria-expanded={masTiempo} onClick={() => { setConfirmaOfrecer(false); setMasTiempo((v) => !v); }} className={`${BOTON} bg-secondary text-secondary-foreground`}>
              Darle más tiempo
            </button>
          )}
          {pedido.status !== "pago_informado" && (
            <button type="button" disabled={trabajando} aria-expanded={confirmaOfrecer} onClick={() => { setMasTiempo(false); setConfirmaOfrecer((v) => !v); }} className={`${BOTON} border border-border bg-background text-foreground`}>
              Ofrecer a otra
            </button>
          )}
        </div>
      )}
      {masTiempo && pedido.status === "por_pagar" && (
        <div className="flex flex-wrap gap-2">
          {[[15, "+15 min"], [60, "+1 hora"], [1440, "+24 horas"]].map(([min, texto]) => (
            <button key={min} type="button" disabled={trabajando} onClick={() => void hacer(() => darMasTiempo(pedido.id, min as number))} className={`${BOTON} bg-accent text-accent-foreground`}>
              {texto}
            </button>
          ))}
        </div>
      )}
      {confirmaOfrecer && pedido.status !== "pago_informado" && (
        <div role="group" aria-label="Confirmar ofrecer a otra" className="flex flex-col gap-2 rounded-xl bg-accent p-3">
          <p className="text-sm font-semibold text-accent-foreground">{`¿Se la ofrecés a otra? A ${pedido.buyer_name} se le anota que no pagó.`}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={trabajando} onClick={() => void hacer(() => ofrecerAOtra(pedido.id))} className={`${BOTON} bg-primary text-primary-foreground`}>
              Sí, ofrecer a otra
            </button>
            <button type="button" disabled={trabajando} onClick={() => setConfirmaOfrecer(false)} className={`${BOTON} bg-secondary text-secondary-foreground`}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}

      {comprobante && (
        <div role="dialog" aria-modal="true" aria-label="Comprobante" className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-black/85 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- link firmado de 60 segundos: no pasa por el optimizador de imágenes */}
          <img src={comprobante} alt="Comprobante de pago" className="max-h-[80dvh] max-w-full rounded-xl object-contain" />
          <button type="button" autoFocus onClick={() => setComprobante(null)} className={`${BOTON} bg-limon text-background`}>
            Cerrar
          </button>
        </div>
      )}
    </li>
  );
}

type Grupo = { compradora: string; nombre: string; whatsapp: string | null; pedidos: Pedido[] };

function agruparPorCompradora(pedidos: Pedido[]): Grupo[] {
  const grupos = new Map<string, Grupo>();
  for (const p of pedidos) {
    const g = grupos.get(p.buyer_id) ?? { compradora: p.buyer_id, nombre: p.buyer_name, whatsapp: null, pedidos: [] };
    g.pedidos.push(p);
    g.whatsapp ??= p.buyer_whatsapp;
    grupos.set(p.buyer_id, g);
  }
  return [...grupos.values()];
}

function Compradoras({ pedidos, codigos, vivos = {}, aRevisar = false }: { pedidos: Pedido[]; codigos: Record<string, CodigoDePedido>; vivos?: Record<string, VivoDePedido>; aRevisar?: boolean }) {
  return (
    <ul className="flex flex-col gap-3">
      {agruparPorCompradora(pedidos).map((g) => (
        <li key={g.compradora} className="flex flex-col gap-2 rounded-3xl bg-background/60 p-2 text-foreground">
          <div className="flex items-center justify-between gap-2 px-1">
            <h3 className="min-w-0 truncate text-base font-extrabold">{g.nombre}</h3>
            {g.whatsapp && (
              <a href={linkWhatsapp(g.whatsapp)} target="_blank" rel="noreferrer" className={`${BOTON} shrink-0 bg-exito text-[#1E0820]`}>
                WhatsApp
              </a>
            )}
          </div>
          <ul className="flex flex-col gap-2">
            {g.pedidos.map((p) => <FilaPedido key={p.id} pedido={p} codigo={codigos[p.code_id]} inicioVivo={aRevisar ? vivos[p.live_session_id]?.started_at : undefined} aRevisar={aRevisar} />)}
          </ul>
        </li>
      ))}
    </ul>
  );
}

type Props = {
  storeId: string;
  /** Con vivo: solo sus pedidos. Sin vivo: todos los del puesto, agrupados por vivo. */
  vivoId?: string;
  titulo?: string;
};

/** Los pedidos del puesto agrupados por compradora, con lo que la feriante puede hacer con cada uno. */
export function PedidosVivo({ storeId, vivoId, titulo }: Props) {
  const { pedidos, codigos, vivos, cargado } = usePedidosPuesto(storeId, vivoId);

  // Pagos para revisar: arriba de todo (solo en Pedidos del puesto; en el estudio ya tienen su panel).
  const estaPorRevisar = (p: Pedido) => p.status === "pago_informado" || p.status === "en_revision";
  const aRevisar = vivoId ? [] : pedidos.filter(estaPorRevisar);
  const resto = vivoId ? pedidos : pedidos.filter((p) => !estaPorRevisar(p));

  const porVivo = new Map<string, Pedido[]>();
  if (!vivoId) for (const p of pedidos) porVivo.set(p.live_session_id, [...(porVivo.get(p.live_session_id) ?? []), p]);
  const ordenados = [...porVivo.entries()].sort(([a], [b]) => (vivos[b]?.started_at ?? "").localeCompare(vivos[a]?.started_at ?? ""));

  return (
    <section className="flex flex-col gap-3">
      {titulo && <h2 className="text-2xl font-extrabold">{titulo}</h2>}
      <p className="rounded-2xl bg-accent p-3 text-sm font-semibold text-accent-foreground">
        Antes de confirmar, revisá en tu banco que la plata haya llegado. Las capturas se pueden falsificar.
      </p>
      {cargado && pedidos.length === 0 && <p className="rounded-2xl bg-background/60 p-4 text-sm text-foreground">Todavía no hay pedidos.</p>}
      {aRevisar.length > 0 && (
        <div className="flex flex-col gap-2" data-seccion="pagos-para-revisar">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            Pagos para revisar
            <span className="grid min-w-6 place-items-center rounded-full bg-limon px-2 text-sm font-extrabold text-[#1E0820]">{aRevisar.length}</span>
          </h2>
          <Compradoras pedidos={aRevisar} codigos={codigos} vivos={vivos} aRevisar />
        </div>
      )}
      {vivoId ? (
        <Compradoras pedidos={pedidos} codigos={codigos} />
      ) : (
        ordenados.map(([id, todos]) => {
          const lista = resto.filter((p) => p.live_session_id === id);
          if (lista.length === 0) return null;
          const { prendas, compradoras, cobradoCents, porCobrarCents } = resumirVivo(todos);
          return (
            <div key={id} className="flex flex-col gap-2 rounded-3xl bg-berenjena p-2" data-vivo={id}>
              <div className="flex flex-col gap-0.5 px-2 pt-1">
                <h2 className="text-lg font-extrabold">{vivos[id] ? `Vivo del ${formatFechaTucuman(vivos[id].started_at)}` : "Vivo"}</h2>
                <p className="text-sm text-muted-foreground">
                  {`${prendas} ${prendas === 1 ? "prenda" : "prendas"} · ${compradoras} ${compradoras === 1 ? "compradora" : "compradoras"}`}
                </p>
                <p className="text-sm text-muted-foreground">
                  <b className="tabular-nums text-foreground">{formatARS(cobradoCents)}</b> cobrado ·{" "}
                  <b className="tabular-nums text-foreground">{formatARS(porCobrarCents)}</b> por cobrar
                </p>
              </div>
              <Compradoras pedidos={lista} codigos={codigos} vivos={vivos} />
            </div>
          );
        })
      )}
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Cargando } from "@/components/marca/cargando";
import { cache, Suspense } from "react";
import { EstadoVacio } from "@/components/estado-vacio";
import { buttonVariants } from "@/components/ui/button";
import { SalaVivo } from "@/components/vivos/sala-vivo";
import { obtenerConfigCodigo } from "@/lib/codigos/config";
import { CAMPOS_CODIGO, type Codigo } from "@/lib/codigos/tipos";
import { obtenerConfigChat } from "@/lib/chat/config";
import { mensajesIniciales, miSilencio } from "@/lib/chat/datos";
import { obtenerUsuarioId } from "@/lib/auth/sesion";
import { textosTarjeta } from "@/lib/marca/textos-tarjeta";
import { createClient } from "@/lib/supabase/server";
import { idsSeguidos, listarProductos, obtenerEntregas, obtenerTiendaPorHandle } from "@/lib/tiendas/datos";
import { handleDeRuta } from "@/lib/tiendas/validacion";
import { obtenerConfigVivo, vivoAbiertoDe } from "@/lib/vivos/datos";

/** Cuántos productos se muestran mientras espera el vivo. */
const PRODUCTOS_EN_ESPERA = 3;

/** La tienda de la dirección, leída una sola vez por pedido (la usan el título y la página). */
const tiendaDeRuta = cache(async (segmento: string) => {
  const handle = handleDeRuta(segmento);
  return handle ? obtenerTiendaPorHandle(await createClient(), handle) : null;
});

export async function generateMetadata({ params }: PageProps<"/tienda/[handle]/vivo">): Promise<Metadata> {
  const tienda = await tiendaDeRuta((await params).handle);
  if (!tienda) return { title: "Puesto no encontrado · Tu Feria Live" };
  const textos = textosTarjeta("vivo", { nombre: tienda.name });
  return { ...textos, openGraph: textos };
}

async function codigosDelVivo(supabase: Awaited<ReturnType<typeof createClient>>, vivoId: string): Promise<Codigo[]> {
  const { data, error } = await supabase.from("live_codes").select(CAMPOS_CODIGO).eq("live_session_id", vivoId).order("created_at");
  if (error) throw error;
  return (data as Codigo[] | null) ?? [];
}

async function Contenido({ params }: { params: Promise<{ handle: string }> }) {
  await connection();
  const { handle } = await params;
  const tienda = await tiendaDeRuta(handle);
  if (!tienda) {
    return (
      <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
        <EstadoVacio texto="No encontramos este puesto." accion={<Link href="/" className={buttonVariants()}>Ir al inicio</Link>} />
      </main>
    );
  }
  const supabase = await createClient();
  const userId = await obtenerUsuarioId(supabase);
  const [productos, vivo, config, seguidos, configChat, configCodigo, entregas] = await Promise.all([
    listarProductos(supabase, tienda.id),
    vivoAbiertoDe(supabase, tienda.id),
    obtenerConfigVivo(supabase),
    userId ? idsSeguidos(supabase, userId) : Promise.resolve(new Set<string>()),
    obtenerConfigChat(),
    obtenerConfigCodigo(),
    obtenerEntregas(supabase, tienda.id),
  ]);
  const [mensajes, silencio, codigos] = await Promise.all([
    vivo ? mensajesIniciales(supabase, vivo.id, configChat.mensajes_al_entrar) : Promise.resolve([]),
    userId ? miSilencio(supabase, tienda.id, userId) : Promise.resolve(null),
    vivo ? codigosDelVivo(supabase, vivo.id) : Promise.resolve([]),
  ]);
  const visibles = productos
    .filter((p) => p.visible)
    .slice(0, PRODUCTOS_EN_ESPERA)
    .map((p) => ({ id: p.id, price_cents: p.price_cents, foto: p.fotos[0]?.path ?? null }));

  return (
    <SalaVivo
      tienda={{
        id: tienda.id, handle: tienda.handle, name: tienda.name, zone: tienda.zone,
        avatar_path: tienda.avatar_path, cover_path: tienda.cover_path, live_schedule_note: tienda.live_schedule_note,
      }}
      productos={visibles}
      vivoInicial={vivo}
      config={config}
      siguiendo={seguidos.has(tienda.id)}
      esMia={tienda.owner_id === userId}
      conSesion={Boolean(userId)}
      chat={{ config: configChat, mensajes, silencio, userId }}
      codigos={{ iniciales: codigos, cartelSegundos: configCodigo.cartel_ganadora_segundos }}
      entregas={entregas}
    />
  );
}

export default function SalaVivoPage({ params }: PageProps<"/tienda/[handle]/vivo">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

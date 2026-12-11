import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Cargando } from "@/components/marca/cargando";
import { EstadoVacio } from "@/components/estado-vacio";
import { BotonAvisarWhatsapp } from "@/components/vivos/boton-avisar-whatsapp";
import { buttonVariants } from "@/components/ui/button";
import { obtenerUsuarioId } from "@/lib/auth/sesion";
import { formatFechaTucuman } from "@/lib/format/fecha";
import { type FilaSilenciada, PersonasSilenciadas } from "./personas-silenciadas";
import { createClient } from "@/lib/supabase/server";
import { obtenerMiTienda } from "@/lib/tiendas/datos";
import { vivoAbiertoDe } from "@/lib/vivos/datos";

async function ContenidoMiPuesto({ searchParams }: { searchParams: Promise<{ listo?: string | string[] }> }) {
  await connection();
  const supabase = await createClient();
  const userId = await obtenerUsuarioId(supabase);
  if (!userId) redirect("/");
  const tienda = await obtenerMiTienda(supabase, userId);
  if (!tienda) {
    return (
      <EstadoVacio
        titulo="Todavía no tenés un puesto."
        texto="Si querés vender en Tu Feria Live, pedí una invitación."
        accion={<Link href="/" className={buttonVariants()}>Ir al inicio</Link>}
      />
    );
  }
  const { listo } = await searchParams;
  const completa = tienda.onboarding_step >= 5;
  const vivoAbierto = completa ? await vivoAbiertoDe(supabase, tienda.id) : null;
  let silenciadas: FilaSilenciada[] = [];
  if (completa) {
    const { data } = await supabase.rpc("silenciadas_de_mi_sala", { p_store: tienda.id });
    silenciadas = ((data as { user_id: string; nombre: string; desde: string }[] | null) ?? []).map((s) => ({
      userId: s.user_id,
      nombre: s.nombre,
      desde: formatFechaTucuman(s.desde),
    }));
  }
  return (
    <>
      <h1 className="text-2xl font-extrabold">Hola, {tienda.name}</h1>
      {listo === "1" && (
        <p role="status" className="rounded-2xl bg-accent p-4 font-semibold">
          ¡Tu puesto está listo!
        </p>
      )}
      {tienda.onboarding_step < 5 && (
        <div className="flex flex-col gap-2 rounded-2xl border p-4">
          <p className="font-semibold">Te falta terminar de armar tu puesto.</p>
          <Link href="/mi-puesto/armar" className={buttonVariants()}>Seguir armando</Link>
        </div>
      )}
      {completa && (
        <section aria-label="En vivo" className="flex flex-col gap-2">
          <Link
            href="/mi-puesto/vivo"
            className="flex h-16 items-center justify-center gap-2 rounded-full bg-vivo text-lg font-extrabold text-white shadow-[0_8px_24px_-8px] shadow-vivo/60 outline-none focus-visible:ring-3 focus-visible:ring-vivo/40 motion-safe:active:scale-[0.98]"
          >
            <span aria-hidden="true" className="size-2.5 rounded-full bg-white motion-safe:animate-pulse" />
            {vivoAbierto ? "Volver a tu vivo" : "Salir en vivo"}
          </Link>
          <BotonAvisarWhatsapp handle={tienda.handle} momento={vivoAbierto ? "durante" : "antes"} />
        </section>
      )}
      <nav aria-label="Opciones del puesto" className="grid gap-2">
        {completa && <Link href="/mi-puesto/pedidos" className={buttonVariants({ variant: "secondary" })}>Pedidos</Link>}
        <Link href="/mi-puesto/productos" className={buttonVariants({ variant: "secondary" })}>Mis productos</Link>
        <Link href="/mi-puesto/tienda" className={buttonVariants({ variant: "secondary" })}>Mi tienda</Link>
        <Link href={`/@${tienda.handle}`} className={buttonVariants({ variant: "ghost" })}>Ver mi tienda como la ven las demás</Link>
      </nav>
      {completa && <PersonasSilenciadas storeId={tienda.id} filas={silenciadas} />}
    </>
  );
}

export default function MiPuestoPage({ searchParams }: PageProps<"/mi-puesto">) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <Suspense fallback={<Cargando />}>
        <ContenidoMiPuesto searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

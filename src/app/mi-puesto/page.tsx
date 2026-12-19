import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Eye, Receipt, Shirt, Store } from "lucide-react";
import { Suspense } from "react";
import { Foto } from "@/components/fotos/foto";
import { Cargando } from "@/components/marca/cargando";
import { EstadoVacio } from "@/components/estado-vacio";
import { BotonAvisarWhatsapp } from "@/components/vivos/boton-avisar-whatsapp";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { obtenerUsuarioId } from "@/lib/auth/sesion";
import { formatFechaTucuman } from "@/lib/format/fecha";
import { type FilaSilenciada, PersonasSilenciadas } from "./personas-silenciadas";
import { createClient } from "@/lib/supabase/server";
import { obtenerMiTienda, resumenPuesto } from "@/lib/tiendas/datos";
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
  const [vivoAbierto, resumen, silenciadasRpc] = await Promise.all([
    completa ? vivoAbiertoDe(supabase, tienda.id) : null,
    completa ? resumenPuesto(supabase, tienda.id) : null,
    completa ? supabase.rpc("silenciadas_de_mi_sala", { p_store: tienda.id }) : null,
  ]);
  const silenciadas: FilaSilenciada[] = (
    (silenciadasRpc?.data as { user_id: string; nombre: string; desde: string }[] | null) ?? []
  ).map((s) => ({
    userId: s.user_id,
    nombre: s.nombre,
    desde: formatFechaTucuman(s.desde),
  }));
  const hayParaRevisar = resumen?.pagosParaRevisar != null && resumen.pagosParaRevisar > 0;
  const algunaFallo = resumen != null && (resumen.pagosParaRevisar == null || resumen.vendidas == null || resumen.productos == null);
  const itemMenu = "relative flex flex-col gap-2.5 rounded-2xl bg-card p-3.5 text-sm font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-[0.98]";
  const icono = "grid size-9 place-items-center rounded-xl bg-secondary text-limon";
  return (
    <>
      <div className="relative -mx-4 -mt-4 h-32 overflow-hidden bg-gradient-to-br from-berenjena-clara to-lapacho">
        {tienda.cover_path && <Foto path={tienda.cover_path} tamano="grande" alt="" className="size-full object-cover" />}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-background" />
      </div>
      <div className="-mt-12 flex items-end gap-3">
        {tienda.avatar_path ? (
          <Foto path={tienda.avatar_path} tamano="chica" alt="" className="relative size-16 shrink-0 rounded-[20px] border-[3px] border-background object-cover" />
        ) : (
          <div aria-hidden="true" className="relative grid size-16 shrink-0 place-items-center rounded-[20px] border-[3px] border-background bg-berenjena-clara text-2xl font-extrabold text-limon">
            {tienda.name.charAt(0)}
          </div>
        )}
        {/* relative: sin esto la portada (que también es relative) se dibuja encima del saludo. */}
        <div className="relative min-w-0">
          <h1 className="truncate text-xl font-extrabold [text-shadow:0_1px_3px_rgba(0,0,0,0.55)]">Hola, {tienda.name}</h1>
          <p className="truncate text-sm text-muted-foreground">
            @{tienda.handle}
            {resumen?.seguidoras != null && ` · ${resumen.seguidoras} ${resumen.seguidoras === 1 ? "seguidora" : "seguidoras"}`}
          </p>
        </div>
      </div>
      {listo === "1" && (
        <p role="status" className="rounded-2xl bg-accent p-4 font-semibold">
          ¡Tu puesto está listo!
        </p>
      )}
      {tienda.onboarding_step < 5 && (
        <div className="flex flex-col gap-2 rounded-2xl bg-card p-4">
          <p className="font-semibold">Te falta terminar de armar tu puesto.</p>
          <Link href="/mi-puesto/armar" className={buttonVariants()}>Seguir armando</Link>
        </div>
      )}
      {completa && resumen && (
        <>
          <section aria-label="En vivo" className="flex flex-col gap-2">
            <Link
              href="/mi-puesto/vivo"
              className={cn(buttonVariants({ variant: "vivo" }), "relative h-16 gap-2.5 overflow-hidden rounded-[22px] text-xl shadow-[0_14px_30px_-12px] shadow-vivo/70")}
            >
              <span aria-hidden="true" className="salir-brillo pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0" />
              <span aria-hidden="true" className="size-3 rounded-full bg-white motion-safe:animate-pulse" />
              {vivoAbierto ? "Volver a tu vivo" : "Salir en vivo"}
            </Link>
            <BotonAvisarWhatsapp handle={tienda.handle} momento={vivoAbierto ? "durante" : "antes"} />
          </section>
          <section aria-label="Resumen del puesto" className="grid grid-cols-3 gap-2">
            <div className={hayParaRevisar ? "rounded-2xl bg-limon p-2.5 text-[#1E0820]" : "rounded-2xl bg-card p-2.5"}>
              <strong className="block text-xl">{resumen.pagosParaRevisar ?? "—"}</strong>
              <span className={hayParaRevisar ? "text-[11px] text-[#4a3a10]" : "text-[11px] text-muted-foreground"}>para revisar</span>
            </div>
            <div className="rounded-2xl bg-card p-2.5">
              <strong className="block text-xl">{resumen.vendidas ?? "—"}</strong>
              <span className="text-[11px] text-muted-foreground">vendidas</span>
            </div>
            <div className="rounded-2xl bg-card p-2.5">
              <strong className="block text-xl">{resumen.productos ?? "—"}</strong>
              <span className="text-[11px] text-muted-foreground">productos</span>
            </div>
          </section>
          {algunaFallo && (
            <p role="status" className="text-xs text-muted-foreground">No pudimos contar todo. Recargá la página.</p>
          )}
        </>
      )}
      <nav aria-label="Opciones del puesto" className="grid grid-cols-2 gap-2">
        {completa && (
          <Link href="/mi-puesto/pedidos" className={itemMenu}>
            <span className="flex items-center justify-between">
              <span className={icono}><Receipt className="size-[18px]" aria-hidden="true" /></span>
              {hayParaRevisar && (
                <span aria-hidden="true" className="rounded-full bg-limon px-2 py-0.5 text-[11px] font-extrabold text-[#1E0820]">{resumen.pagosParaRevisar}</span>
              )}
            </span>
            Pedidos
          </Link>
        )}
        <Link href="/mi-puesto/productos" className={itemMenu}>
          <span className={icono}><Shirt className="size-[18px]" aria-hidden="true" /></span>
          Mis productos
        </Link>
        <Link href="/mi-puesto/tienda" className={itemMenu}>
          <span className={icono}><Store className="size-[18px]" aria-hidden="true" /></span>
          Mi tienda
        </Link>
        <Link href={`/@${tienda.handle}`} className={itemMenu}>
          <span className={icono}><Eye className="size-[18px]" aria-hidden="true" /></span>
          Ver mi tienda como la ven las demás
        </Link>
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

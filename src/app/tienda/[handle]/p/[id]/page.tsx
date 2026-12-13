import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Cargando } from "@/components/marca/cargando";
import { EstadoVacio } from "@/components/estado-vacio";
import { Foto } from "@/components/fotos/foto";
import { buttonVariants } from "@/components/ui/button";
import { CarruselVivos } from "@/components/vivos/carrusel-vivos";
import { formatARS } from "@/lib/format/plata";
import { createClient } from "@/lib/supabase/server";
import { obtenerProducto, obtenerTiendaPorHandle } from "@/lib/tiendas/datos";
import { handleDeRuta } from "@/lib/tiendas/validacion";

async function Contenido({ params }: { params: Promise<{ handle: string; id: string }> }) {
  await connection();
  const { handle, id } = await params;
  const supabase = await createClient();
  const handleTienda = handleDeRuta(handle);
  const tienda = handleTienda ? await obtenerTiendaPorHandle(supabase, handleTienda) : null;
  const producto = tienda ? await obtenerProducto(supabase, tienda.id, id) : null;
  if (!tienda || !producto || !producto.visible) {
    return <EstadoVacio texto="No encontramos este producto." accion={<Link href="/" className={buttonVariants()}>Ir al inicio</Link>} />;
  }
  return (
    <>
      {producto.fotos.length ? (
        <CarruselVivos
          automatico={false}
          claseItem="w-[85%]"
          items={producto.fotos.map((f, i) => (
            <Foto key={f.id} path={f.path} tamano="grande" alt={`${producto.name}, foto ${i + 1}`} className="aspect-square w-full rounded-2xl object-cover" />
          ))}
        />
      ) : (
        <div className="aspect-square w-full rounded-2xl bg-berenjena" />
      )}
      <h1 className="text-2xl font-extrabold">{producto.name}</h1>
      <p className="text-2xl font-extrabold tabular-nums text-limon">{formatARS(producto.price_cents)}</p>
      {producto.description && <p>{producto.description}</p>}
      <p className="text-sm text-muted-foreground">{producto.quantity > 0 ? `Quedan ${producto.quantity}` : "Agotado"}</p>
      <p className="rounded-2xl bg-berenjena p-3 text-sm">Se compra en los vivos de {tienda.name}, con el código que dice en el momento.</p>
      <Link href={`/@${tienda.handle}`} className={buttonVariants({ variant: "secondary" })}>Ver el puesto</Link>
    </>
  );
}

export default function ProductoPage({ params }: PageProps<"/tienda/[handle]/p/[id]">) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <Suspense fallback={<Cargando />}>
        <Contenido params={params} />
      </Suspense>
    </main>
  );
}

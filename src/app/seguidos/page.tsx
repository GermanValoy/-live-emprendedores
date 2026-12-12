import { connection } from "next/server";
import { Suspense } from "react";
import { Esqueleto } from "@/components/marca/esqueleto";
import { entrarConGoogle } from "@/app/auth/acciones";
import { EstadoVacio } from "@/components/estado-vacio";
import { TarjetaPuesto } from "@/components/tiendas/tarjeta-puesto";
import { Button } from "@/components/ui/button";
import { obtenerUsuarioId } from "@/lib/auth/sesion";
import { createClient } from "@/lib/supabase/server";
import { listarSeguidos } from "@/lib/tiendas/datos";
import { idsPuestosEnVivo } from "@/lib/vivos/datos";

async function ContenidoSeguidos() {
  await connection();
  const supabase = await createClient();
  const userId = await obtenerUsuarioId(supabase);
  if (!userId) {
    return (
      <EstadoVacio
        texto="Entrá con Google para ver los puestos que seguís."
        accion={
          <form action={entrarConGoogle}>
            <input type="hidden" name="next" value="/seguidos" />
            <Button type="submit">Entrar con Google</Button>
          </form>
        }
      />
    );
  }
  const enVivo = await idsPuestosEnVivo(supabase);
  const puestos = await listarSeguidos(supabase, userId, enVivo);
  if (!puestos.length) return <EstadoVacio texto="Todavía no seguís ningún puesto. Tocá Seguir en los que te gusten." />;
  return (
    <div className="flex flex-col gap-3">
      {puestos.map((p) => (
        <TarjetaPuesto key={p.id} puesto={p} siguiendo conSesion enVivo={enVivo.has(p.id)} />
      ))}
    </div>
  );
}

export default function SeguidosPage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-extrabold">Seguidos</h1>
      <Suspense
        fallback={
          <div className="flex flex-col gap-3">
            <Esqueleto className="h-24" />
            <Esqueleto className="h-24" />
            <Esqueleto className="h-24" />
          </div>
        }
      >
        <ContenidoSeguidos />
      </Suspense>
    </main>
  );
}

import { connection } from "next/server";
import { Suspense } from "react";
import { Firma } from "@/components/marca/firma";
import { Cargando } from "@/components/marca/cargando";
import { entrarConGoogle } from "@/app/auth/acciones";
import { AvisoAlEntrar } from "@/components/legal/aviso-al-entrar";
import { LinksLegales } from "@/components/legal/links-legales";
import { EstadoVacio } from "@/components/estado-vacio";
import { FilaSeguidos } from "@/components/tiendas/fila-seguidos";
import { TarjetaPuesto } from "@/components/tiendas/tarjeta-puesto";
import { Button } from "@/components/ui/button";
import { VivosAhora } from "@/components/vivos/vivos-ahora";
import { obtenerUsuarioId } from "@/lib/auth/sesion";
import { createClient } from "@/lib/supabase/server";
import { idsSeguidos, listarPuestos } from "@/lib/tiendas/datos";
import { listarVivosAbiertos, obtenerConfigVivo } from "@/lib/vivos/datos";
import { puestosTransmitiendo } from "@/lib/vivos/portada";

type Props = { searchParams: Promise<{ error?: string | string[] }> };

async function MensajeDeError({ searchParams }: Props) {
  const { error } = await searchParams;
  if (error !== "login") return null;
  return (
    <p role="alert" className="rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground">
      No pudimos hacerte entrar. Probá de nuevo.
    </p>
  );
}

async function Puestos() {
  await connection();
  const supabase = await createClient();
  const userId = await obtenerUsuarioId(supabase);
  const [puestos, vivos, seguidos, configVivo] = await Promise.all([
    listarPuestos(supabase),
    listarVivosAbiertos(supabase),
    userId ? idsSeguidos(supabase, userId) : Promise.resolve(new Set<string>()),
    obtenerConfigVivo(supabase),
  ]);
  // En la lista de puestos, "EN VIVO" solo si está transmitiendo (no si la feriante salió o se le cortó la señal).
  const enVivo = puestosTransmitiendo(vivos, configVivo);
  const seguidosFila = puestos
    .filter((p) => seguidos.has(p.id))
    .map((p) => ({ handle: p.handle, name: p.name, avatar_path: p.avatar_path, enVivo: enVivo.has(p.id) }));
  return (
    <>
      {!userId && (
        <div className="flex flex-col gap-2">
          <form action={entrarConGoogle}>
            <Button type="submit" size="lg" className="w-full">Entrar con Google</Button>
          </form>
          <AvisoAlEntrar />
        </div>
      )}
      <FilaSeguidos puestos={seguidosFila} />
      <VivosAhora iniciales={vivos} config={configVivo} />
      <h2 className="text-[17px] font-bold">Puestos</h2>
      {puestos.length === 0 ? (
        <EstadoVacio texto="Pronto vas a ver acá los puestos de Tu Feria Live." />
      ) : (
        <div className="flex flex-col gap-3">
          {puestos.map((p) => (
            <TarjetaPuesto key={p.id} puesto={p} siguiendo={seguidos.has(p.id)} conSesion={Boolean(userId)} enVivo={enVivo.has(p.id)} esMio={p.owner_id === userId} />
          ))}
        </div>
      )}
    </>
  );
}

export default function InicioPage({ searchParams }: Props) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <header className="flex flex-col gap-1 pt-2">
        <h1><Firma tamano="md" /></h1>
        <p className="text-sm text-muted-foreground">Vendé en vivo, sin que nadie te corte</p>
      </header>
      <Suspense fallback={null}>
        <MensajeDeError searchParams={searchParams} />
      </Suspense>
      <Suspense
        fallback={<Cargando />}
      >
        <Puestos />
      </Suspense>
      <footer className="pt-2">
        <LinksLegales />
      </footer>
    </main>
  );
}

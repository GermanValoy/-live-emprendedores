import Link from "next/link";
import { Foto } from "@/components/fotos/foto";
import { EnVivo } from "@/components/marca/en-vivo";
import { formatARS } from "@/lib/format/plata";
import type { VivoEnPortada } from "@/lib/vivos/datos";

/**
 * Tarjeta vertical (214 × 300) de un vivo abierto. WebRTC no da miniaturas: de fondo va la foto del código
 * que se vende, si no la portada del puesto, y si no un degradado berenjena con su foto al centro.
 * `volviendo`: el vivo sigue abierto pero la feriante salió o se le cortó la conexión (no se muestra "EN VIVO").
 */
export function TarjetaVivo({ item, volviendo = false }: { item: VivoEnPortada; volviendo?: boolean }) {
  const { vivo, puesto, codigo } = item;
  const fondo = codigo?.photo_path ?? puesto.cover_path;
  const atenuar = volviendo ? "opacity-60 grayscale-[40%]" : "";
  return (
    <Link
      href={`/@${puesto.handle}/vivo`}
      className="relative block h-[300px] w-[214px] shrink-0 overflow-hidden rounded-[22px] bg-gradient-to-br from-berenjena-clara to-berenjena text-foreground"
    >
      {fondo ? (
        <Foto path={fondo} tamano="grande" alt="" className={`absolute inset-0 size-full object-cover ${atenuar}`} />
      ) : (
        <span className={`absolute inset-0 grid place-items-center ${atenuar}`}>
          {puesto.avatar_path ? (
            <Foto path={puesto.avatar_path} tamano="chica" alt="" className="size-20 rounded-full border-2 border-background object-cover" />
          ) : (
            <span aria-hidden="true" className="grid size-20 place-items-center rounded-full bg-background/50 text-3xl font-extrabold">{puesto.name.charAt(0)}</span>
          )}
        </span>
      )}
      <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.35),transparent_28%,transparent_52%,rgba(20,4,22,.88))]" />
      <span className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1">
        {volviendo ? (
          <span className="rounded-full bg-black/70 px-2 py-1 text-[11px] font-bold leading-tight">Vuelve en un momento</span>
        ) : (
          <EnVivo chico />
        )}
        <span className="rounded-full bg-background/70 px-2 py-1 text-[11px] font-semibold tabular-nums backdrop-blur-sm">
          <span aria-hidden="true">👁 {vivo.viewers}</span>
          <span className="sr-only">{vivo.viewers} mirando</span>
        </span>
      </span>
      <span className="absolute inset-x-3 bottom-3 min-w-0">
        {codigo && (
          <span className="inline-flex max-w-full items-baseline gap-1 rounded-lg bg-limon px-2.5 py-1 text-xs font-extrabold leading-none text-codigo-fondo">
            <b className="truncate">{codigo.label}</b>
            <span aria-hidden="true">·</span>
            <b className="tabular-nums">{formatARS(codigo.price_cents)}</b>
          </span>
        )}
        <span className="mt-2 line-clamp-2 block break-words text-[17px] font-extrabold leading-tight">{puesto.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{puesto.zone}</span>
      </span>
    </Link>
  );
}

import { Foto } from "@/components/fotos/foto";
import type { Codigo } from "@/lib/codigos/tipos";
import { formatARS } from "@/lib/format/plata";

/** El código que se está vendiendo, entre el chat y el campo de escribir. Aparece con un fundido corto. */
export function TarjetaCodigo({ codigo }: { codigo: Codigo }) {
  const quedan = Math.max(codigo.quantity - codigo.sold, 0);
  return (
    <div
      key={codigo.id}
      className="pointer-events-auto flex min-h-14 items-center gap-3 rounded-[18px] border-[1.5px] border-limon/50 bg-background/78 p-2.5 pr-4 backdrop-blur-lg motion-safe:animate-in motion-safe:fade-in duration-(--duracion-base)"
    >
      {codigo.photo_path && (
        <Foto path={codigo.photo_path} tamano="chica" alt="" className="size-12 shrink-0 rounded-xl object-cover" />
      )}
      <p className="min-w-0 flex-1 leading-tight">
        <span className="flex items-baseline gap-2">
          <b className="truncate text-xl font-extrabold tracking-wide text-limon">{codigo.label}</b>
          <b className="text-lg font-extrabold tabular-nums">{formatARS(codigo.price_cents)}</b>
        </span>
        <span className="block text-[11px] font-semibold text-muted-foreground">
          {quedan > 0 ? `Quedan ${quedan}` : "Agotado"}
          <span aria-hidden="true"> · </span>
          Escribilo en el chat
        </span>
      </p>
    </div>
  );
}

import Link from "next/link";
import { Foto } from "@/components/fotos/foto";
import { AroVivo } from "@/components/marca/aro-vivo";

export type PuestoSeguido = { handle: string; name: string; avatar_path: string | null; enVivo: boolean };

/** Fila horizontal con los puestos que sigue la persona: el aro gira si están en vivo. Sin seguidos, no se muestra. */
export function FilaSeguidos({ puestos }: { puestos: PuestoSeguido[] }) {
  if (puestos.length === 0) return null;
  return (
    <nav aria-label="Puestos que seguís" className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {puestos.map((p) => (
        <Link key={p.handle} href={`/@${p.handle}`} className="flex w-[62px] shrink-0 flex-col items-center gap-1 text-center text-[11px] text-muted-foreground">
          <AroVivo enVivo={p.enVivo}>
            {p.avatar_path ? (
              <Foto path={p.avatar_path} tamano="chica" alt="" className="size-full object-cover" />
            ) : (
              <span aria-hidden="true" className="grid size-full place-items-center bg-berenjena-clara font-extrabold text-foreground">{p.name.charAt(0)}</span>
            )}
          </AroVivo>
          <span className="w-full truncate">{p.name}</span>
        </Link>
      ))}
    </nav>
  );
}

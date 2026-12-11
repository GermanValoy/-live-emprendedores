import { cn } from "@/lib/utils";

/** Bloque que brilla mientras carga el contenido real (decorativo). */
export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("brillo-carga rounded-2xl bg-berenjena", className)} />;
}

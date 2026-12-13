"use client";

import { CircleUser, Heart, House, ShoppingBag, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Barra sin pestaña activa: se usa mientras carga la sesión (no lee la dirección actual). */
export function BarraInferiorBase({ esFeriante, ruta }: { esFeriante: boolean; ruta: string | null }) {
  const items = [
    { href: "/", texto: "Inicio", Icono: House },
    esFeriante
      ? { href: "/mi-puesto", texto: "Mi puesto", Icono: Store }
      : { href: "/seguidos", texto: "Seguidos", Icono: Heart },
    { href: "/mis-compras", texto: "Mis compras", Icono: ShoppingBag },
    { href: "/cuenta", texto: "Cuenta", Icono: CircleUser },
  ];
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-berenjena-clara bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ href, texto, Icono }) => {
          const activo = ruta !== null && (href === "/" ? ruta === "/" : ruta.startsWith(href));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={activo ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs transition-colors duration-200 ${
                  activo ? "font-bold text-limon" : "text-muted-foreground"
                }`}
              >
                <Icono aria-hidden="true" className="size-5" />
                {texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Barra con la pestaña activa marcada según la dirección actual. Va dentro de <Suspense>. */
export function BarraInferior({ esFeriante }: { esFeriante: boolean }) {
  return <BarraInferiorBase esFeriante={esFeriante} ruta={usePathname()} />;
}

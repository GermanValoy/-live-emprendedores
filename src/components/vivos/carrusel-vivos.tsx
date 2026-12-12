"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { destinoAvance, indiceVisible } from "@/lib/marca/carrusel";

/** Cada cuánto pasa solo al siguiente vivo. */
const AVANZA_CADA_MS = 3000;

/**
 * Carrusel horizontal de vivos. Con uno solo, lo muestra quieto y sin puntitos. Con dos o más pasa solo
 * cada 3 s; en cuanto la persona lo toca deja de avanzar para siempre. Sin movimiento si se pidió reducirlo.
 */
export function CarruselVivos({ items, automatico = true, claseItem = "" }: { items: ReactNode[]; automatico?: boolean; /** Clases del contenedor de cada ítem (por ejemplo, un ancho fijo para fotos cuadradas). */ claseItem?: string }) {
  const pista = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState(0);
  const tocado = useRef(false);
  const total = items.length;
  const activoVisible = Math.min(activo, Math.max(total - 1, 0));

  const maximo = (el: HTMLElement) => el.scrollWidth - el.clientWidth;

  // Mide el paso real (ancho de la tarjeta + espacio) mirando dónde empiezan las dos primeras.
  const paso = () => {
    const hijos = pista.current?.children;
    if (!hijos || hijos.length < 2) return 0;
    return (hijos[1] as HTMLElement).offsetLeft - (hijos[0] as HTMLElement).offsetLeft;
  };

  useEffect(() => {
    if (total < 2 || !automatico) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const elemento = pista.current;
    if (!elemento) return;
    const parar = () => {
      tocado.current = true;
      clearInterval(reloj);
    };
    const reloj = setInterval(() => {
      if (tocado.current || document.hidden) return;
      const p = paso();
      if (!p) return;
      const destino = destinoAvance(elemento.scrollLeft, p, total, maximo(elemento));
      elemento.scrollTo({ left: destino, behavior: "smooth" });
    }, AVANZA_CADA_MS);
    elemento.addEventListener("pointerdown", parar, { once: true });
    elemento.addEventListener("touchstart", parar, { once: true, passive: true });
    return () => {
      clearInterval(reloj);
      elemento.removeEventListener("pointerdown", parar);
      elemento.removeEventListener("touchstart", parar);
    };
  }, [total, automatico]);

  if (total === 0) return null;
  if (total === 1) return <div className={`flex ${claseItem}`}>{items[0]}</div>;

  return (
    <div className="flex flex-col gap-2.5">
      <div
        ref={pista}
        onScroll={(e) => setActivo(indiceVisible(e.currentTarget.scrollLeft, paso(), total, maximo(e.currentTarget)))}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {Children.toArray(items).map((item, i) => (
          <div key={i} className={`shrink-0 snap-start ${claseItem}`}>{item}</div>
        ))}
      </div>
      <div data-testid="carrusel-puntos" aria-hidden="true" className="flex justify-center gap-1.5">
        {items.map((_, i) => (
          <i key={i} className={`h-1.5 rounded-[3px] transition-[width,background-color] motion-reduce:transition-none ${i === activoVisible ? "w-5 bg-limon" : "w-1.5 bg-berenjena-clara"}`} />
        ))}
      </div>
    </div>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { Firma } from "@/components/marca/firma";
import { ACTUALIZADO_EL, EMAIL_CONTACTO } from "@/lib/legal/version";

/**
 * El marco común de la política de privacidad y los términos: la marca (que vuelve al Inicio),
 * el título, la fecha de la versión y una columna angosta, fácil de leer en el celular.
 */
export function PaginaLegal({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 p-4 pb-10">
      <header className="flex flex-col gap-4 pt-2">
        <Link href="/" aria-label="Volver al Inicio de Tu Feria Live" className="self-start rounded-md">
          <Firma tamano="sm" />
        </Link>
        <div className="flex flex-col gap-2 border-l-4 border-lapacho pl-3">
          <h1 className="font-heading text-2xl font-extrabold text-balance">{titulo}</h1>
          <p className="text-sm text-muted-foreground">Última actualización: {ACTUALIZADO_EL}</p>
        </div>
      </header>

      <div className="flex flex-col gap-7 text-[15px] leading-relaxed">{children}</div>

      <footer className="flex flex-col gap-3 border-t border-border pt-5 text-sm text-muted-foreground">
        <p>
          ¿Te quedó alguna duda? Escribinos a <LinkEmail />.
        </p>
        <Link href="/" className="font-semibold text-primary underline underline-offset-4">
          Volver al Inicio
        </Link>
      </footer>
    </main>
  );
}

/** Una sección: el título en forma de pregunta y el texto debajo. */
export function Seccion({ pregunta, children }: { pregunta: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[17px] font-bold text-balance">{pregunta}</h2>
      {children}
    </section>
  );
}

/** Una lista con viñetas, con aire entre renglones. */
export function Lista({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-rosa">{children}</ul>;
}

/** El email de contacto, para tocarlo y escribir. */
export function LinkEmail() {
  return (
    <a href={`mailto:${EMAIL_CONTACTO}`} className="font-semibold break-all text-primary underline underline-offset-4">
      {EMAIL_CONTACTO}
    </a>
  );
}

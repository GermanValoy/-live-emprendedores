import { LogoTfl } from "./logo-tfl";

const TAMANOS = {
  sm: { logo: 24, texto: "text-base" },
  md: { logo: 32, texto: "text-xl" },
  lg: { logo: 48, texto: "text-3xl" },
} as const;

/** Firma de la marca: el logo + "tu feria live" (con "live" en limón). */
export function Firma({ tamano = "md" }: { tamano?: "sm" | "md" | "lg" }) {
  const t = TAMANOS[tamano];
  return (
    <span className="inline-flex items-center gap-2">
      <LogoTfl tamano={t.logo} />
      <span aria-hidden="true" className={`font-heading font-bold tracking-tight ${t.texto}`}>
        tu feria <span className="text-limon">live</span>
      </span>
      <span className="sr-only">Tu Feria Live</span>
    </span>
  );
}

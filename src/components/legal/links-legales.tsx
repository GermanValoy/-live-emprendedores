import Link from "next/link";
import { EMAIL_CONTACTO } from "@/lib/legal/version";

export function LinksLegales() {
  const link = "underline underline-offset-2";
  return (
    <p className="text-center text-xs text-muted-foreground">
      <Link href="/privacidad" className={link}>Privacidad</Link>
      {" · "}
      <Link href="/terminos" className={link}>Términos</Link>
      {" · "}
      <a href={`mailto:${EMAIL_CONTACTO}`} className={link}>Contacto</a>
    </p>
  );
}

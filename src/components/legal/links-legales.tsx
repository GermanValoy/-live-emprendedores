import Link from "next/link";
import { EMAIL_CONTACTO } from "@/lib/legal/version";

export function LinksLegales() {
  const link = "inline-block py-2 underline underline-offset-2";
  return (
    <p className="text-center text-sm text-muted-foreground">
      <Link href="/privacidad" className={link}>Privacidad</Link>
      {" · "}
      <Link href="/terminos" className={link}>Términos</Link>
      {" · "}
      <a href={`mailto:${EMAIL_CONTACTO}`} className={link}>Contacto</a>
    </p>
  );
}

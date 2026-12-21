import Link from "next/link";

// Va debajo de los botones grandes "Entrar con Google": entrar es aceptar los términos y la política de privacidad.
export function AvisoAlEntrar() {
  return (
    <p className="text-center text-sm text-muted-foreground">
      Al entrar aceptás los{" "}
      <Link href="/terminos" className="inline-block py-1 underline underline-offset-2">Términos</Link> y la{" "}
      <Link href="/privacidad" className="inline-block py-1 underline underline-offset-2">Política de privacidad</Link>
    </p>
  );
}

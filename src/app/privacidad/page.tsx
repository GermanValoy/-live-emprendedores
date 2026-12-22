import type { Metadata } from "next";
import Link from "next/link";
import { LinkEmail, Lista, PaginaLegal, Seccion } from "@/components/legal/pagina-legal";
import { RESPONSABLE } from "@/lib/legal/version";

export const metadata: Metadata = {
  title: "Política de privacidad · Tu Feria Live",
  description: "Qué datos guarda Tu Feria Live, para qué los usa y cómo pedir que los borremos.",
};

// Página estática: no lee la sesión ni la base. El texto se cambia acá y, si cambia, también la fecha en src/lib/legal/version.ts.
export default function PrivacidadPage() {
  return (
    <PaginaLegal titulo="Política de privacidad">
      <p>
        Acá te contamos, con palabras simples, qué datos tuyos guarda Tu Feria Live, para qué los usamos y qué podés
        hacer con ellos.
      </p>

      <Seccion pregunta="¿Quién cuida tus datos?">
        <p>
          El responsable de los datos es <strong>{RESPONSABLE}</strong>, quien creó Tu Feria Live.
        </p>
        <p>
          Para cualquier consulta, escribinos a <LinkEmail />.
        </p>
      </Seccion>

      <Seccion pregunta="¿Qué datos guardamos?">
        <Lista>
          <li>
            <strong>De tu cuenta de Google:</strong> tu nombre, tu email y tu foto. Solo se entra con Google; no
            guardamos tu contraseña.
          </li>
          <li>
            <strong>Si sos feriante:</strong> tu puesto, tus fotos y tus productos, que ve todo el mundo. También tus
            datos de cobro (alias y titular), tu dirección y tus horarios de retiro. El alias y el titular los ve{" "}
            <strong>solo vos</strong> y quien gana una prenda tuya. Tu dirección y tus horarios de retiro los ve solo
            quien ya te pagó, cuando confirmás el pago.
          </li>
          <li>
            <strong>Si comprás:</strong> tus pedidos, tu WhatsApp (para coordinar la entrega) y los comprobantes de
            pago que subís. Tu nombre corto se ve en el chat y, si ganás una prenda, en el cartel de la sala: lo ve
            cualquiera. Tu WhatsApp y tus comprobantes los ven solo vos y la feriante a la que le comprás.
          </li>
          <li>
            <strong>Del chat:</strong> los mensajes que escribís en las salas. Se borran solos a los 30 días.
          </li>
        </Lista>
      </Seccion>

      <Seccion pregunta="¿Qué no guardamos?">
        <Lista>
          <li>
            <strong>Los vivos.</strong> No se graban. Cuando termina un vivo, el video no queda en ningún lado.
          </li>
          <li>
            <strong>El audio de la voz.</strong> Cuando la feriante dice un código en voz alta, el audio se manda a
            Cloudflare para pasarlo a texto y no se guarda. Solo contamos cuántos minutos de voz se usaron por día.
          </li>
          <li>
            <strong>La ubicación de tus fotos.</strong> Las fotos se suben sin esos datos, así nadie puede saber dónde
            se sacaron.
          </li>
        </Lista>
      </Seccion>

      <Seccion pregunta="¿Para qué usamos tus datos?">
        <p>Solo para que la app funcione:</p>
        <Lista>
          <li>para que puedas vender y comprar en los vivos;</li>
          <li>para coordinar la entrega de lo que compraste;</li>
          <li>para cuidar el chat y frenar a quien moleste;</li>
          <li>para resolver reclamos entre feriantes y compradoras.</li>
        </Lista>
        <p>
          <strong>No vendemos tus datos</strong> ni los usamos para publicidad de otras empresas.
        </p>
      </Seccion>

      <Seccion pregunta="¿Con quién compartimos tus datos?">
        <p>Solo con los servicios que hacen andar la app:</p>
        <Lista>
          <li>
            <strong>Supabase:</strong> guarda la base de datos, en São Paulo, Brasil.
          </li>
          <li>
            <strong>Vercel:</strong> publica la página.
          </li>
          <li>
            <strong>Cloudflare:</strong> lleva el video de los vivos y pasa la voz a texto.
          </li>
          <li>
            <strong>Google:</strong> te deja entrar con tu cuenta.
          </li>
        </Lista>
        <p>Algunos de estos servicios están fuera de Argentina, así que tus datos se guardan fuera del país.</p>
      </Seccion>

      <Seccion pregunta="¿Usamos cookies?">
        <p>
          Solo las necesarias: para que no tengas que entrar cada vez y para que la app recuerde cosas, como si ya
          viste la bienvenida. Eso queda guardado en tu celular.
        </p>
        <p>No usamos cookies de publicidad.</p>
      </Seccion>

      <Seccion pregunta="¿Qué podés pedirnos?">
        <p>
          Podés pedir <strong>ver</strong>, <strong>corregir</strong> o <strong>borrar</strong> tus datos, y también
          borrar tu cuenta. Escribinos a <LinkEmail /> desde el email de tu cuenta. Te respondemos en hasta 10 días
          hábiles.
        </p>
        <blockquote className="rounded-xl border border-border bg-card p-4 text-sm leading-relaxed text-muted-foreground">
          El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma
          gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme
          lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326. La AGENCIA DE ACCESO A LA INFORMACIÓN
          PÚBLICA, en su carácter de Órgano de Control de la Ley Nº 25.326, tiene la atribución de atender las denuncias
          y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas
          vigentes en materia de protección de datos personales.
        </blockquote>
      </Seccion>

      <Seccion pregunta="¿Pueden usarla menores de edad?">
        <p>
          No. Tu Feria Live es para personas de <strong>18 años</strong> o más.
        </p>
      </Seccion>

      <Seccion pregunta="¿Qué pasa si cambia esta política?">
        <p>
          Cambia la fecha de arriba y te avisamos en la app. También podés leer los{" "}
          <Link href="/terminos" className="font-semibold text-primary underline underline-offset-4">
            Términos y condiciones
          </Link>
          .
        </p>
      </Seccion>
    </PaginaLegal>
  );
}

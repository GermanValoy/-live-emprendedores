import type { Metadata } from "next";
import Link from "next/link";
import { LinkEmail, Lista, PaginaLegal, Seccion } from "@/components/legal/pagina-legal";
import { RESPONSABLE } from "@/lib/legal/version";

export const metadata: Metadata = {
  title: "Términos y condiciones · Tu Feria Live",
  description: "Las reglas de Tu Feria Live para vender y comprar en vivo.",
};

// Página estática: no lee la sesión ni la base. El texto se cambia acá y, si cambia, también la fecha en src/lib/legal/version.ts.
export default function TerminosPage() {
  return (
    <PaginaLegal titulo="Términos y condiciones">
      <p>
        Estas son las reglas para usar Tu Feria Live. Al entrar con tu cuenta, las aceptás. Las armó{" "}
        <strong>{RESPONSABLE}</strong>, responsable de la plataforma.
      </p>

      <Seccion pregunta="¿Qué es Tu Feria Live?">
        <p>Es un lugar para vender y comprar en vivo: cada feriante tiene su sala, con video, chat y catálogo.</p>
        <p>
          La plataforma <strong>no vende</strong>, <strong>no cobra comisión</strong> y{" "}
          <strong>no toca la plata</strong>. El pago va directo de la compradora a la feriante. Tu Feria Live no es
          parte de la venta.
        </p>
      </Seccion>

      <Seccion pregunta="¿Quién puede usarla?">
        <p>
          Personas de <strong>18 años</strong> o más, para vender y para comprar.
        </p>
        <p>Mientras dure la prueba con las primeras feriantes, los puestos se abren solo con una invitación.</p>
      </Seccion>

      <Seccion pregunta="¿Qué reglas tiene que cumplir la feriante?">
        <Lista>
          <li>Mostrar y describir los productos como son.</li>
          <li>Cumplir con lo que vende y con las entregas que ofrece.</li>
          <li>
            No vender productos prohibidos: armas y municiones, drogas, medicamentos, alcohol y tabaco, animales vivos,
            productos robados, contenido para adultos y cualquier cosa que sea ilegal en Argentina.
          </li>
          <li>
            Se pueden mostrar y vender productos parecidos a los de una marca, pero <strong>no se puede usar el nombre
            de la marca</strong>: ni en el producto, ni en la descripción, ni en el código.
          </li>
          <li>
            Ella es responsable de lo que vende, de sus ventas y de sus obligaciones, como los impuestos.
          </li>
        </Lista>
      </Seccion>

      <Seccion pregunta="¿Qué reglas tiene que cumplir la compradora?">
        <Lista>
          <li>
            Ganar un código es un <strong>compromiso de pagar</strong> dentro del plazo que se muestra en la pantalla.
          </li>
          <li>Si no paga a tiempo, la prenda pasa a la siguiente de la lista y queda registrado como falta.</li>
        </Lista>
      </Seccion>

      <Seccion pregunta="¿Quién se ocupa de los pagos, las entregas y los reclamos?">
        <p>
          Se arreglan entre la feriante y la compradora. La plataforma ayuda mostrando los datos de pago y de entrega,
          pero no garantiza devoluciones de dinero.
        </p>
      </Seccion>

      <Seccion pregunta="¿Cómo hay que portarse en el chat?">
        <Lista>
          <li>Con respeto: sin insultos, sin compartir datos personales y sin estafas.</li>
          <li>Hay un moderador automático, y la feriante puede silenciar a quien moleste en su sala.</li>
          <li>Los mensajes se guardan 30 días para poder resolver reclamos y después se borran.</li>
        </Lista>
      </Seccion>

      <Seccion pregunta="¿Cuándo puede intervenir la plataforma?">
        <p>
          Si un producto o un puesto rompe estas reglas, la plataforma puede quitar el producto o cerrar el puesto,{" "}
          <strong>siempre con aviso y diciendo el motivo</strong>.
        </p>
        <p>Fuera de esos casos, cada feriante maneja su sala como quiere.</p>
      </Seccion>

      <Seccion pregunta="¿Cuánto cuesta?">
        <Lista>
          <li>Mientras dure la prueba, es gratis.</li>
          <li>
            Más adelante las feriantes van a pagar una mensualidad. Lo vamos a avisar con al menos 30 días de
            anticipación.
          </li>
          <li>Nunca va a haber comisión por venta.</li>
        </Lista>
      </Seccion>

      <Seccion pregunta="¿Qué pasa si cambian estos términos?">
        <p>Te avisamos en la app y cambia la fecha de arriba.</p>
      </Seccion>

      <Seccion pregunta="¿Dónde se resuelve un conflicto?">
        <p>Ante cualquier conflicto, intervienen los tribunales de la provincia de Tucumán.</p>
      </Seccion>

      <Seccion pregunta="¿Cómo nos contactás?">
        <p>
          Escribinos a <LinkEmail />. Para saber qué datos guardamos, leé la{" "}
          <Link href="/privacidad" className="font-semibold text-primary underline underline-offset-4">
            Política de privacidad
          </Link>
          .
        </p>
      </Seccion>
    </PaginaLegal>
  );
}

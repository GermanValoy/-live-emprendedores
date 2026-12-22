# Parte 5: Política de privacidad y Términos y condiciones — Diseño

Fecha: 2026-12-21 · Estado: para aprobar

## Para qué

Antes de invitar a las feriantes del piloto, la plataforma necesita reglas claras y públicas:
- qué datos guarda y para qué (lo pide la Ley 25.326 de Protección de Datos Personales);
- qué se puede vender, cómo funciona un código ganado y que la plataforma no toca la plata.

Los textos tienen que entenderlos personas mayores, poco acostumbradas a la tecnología: lenguaje simple, voseo, oraciones cortas y títulos que se lean como preguntas ("¿Qué datos guardamos?").

**No es** un texto revisado por un abogado. Hay que hacerlo revisar antes de cobrar la mensualidad (queda anotado en los pendientes).

## Decisiones del dueño

- **Responsable de los datos**: Augusto German Valoy. Contacto: tuferialive@gmail.com. Los dos aparecen en las páginas.
- **Edad mínima**: 18 años para vender y para comprar. Se dice en los términos, **sin validación** en la app.
- **Productos prohibidos**: armas y municiones, drogas, medicamentos, alcohol y tabaco, animales vivos, productos robados, contenido para adultos y cualquier cosa ilegal en Argentina.
- **Marcas**: se pueden mostrar y vender productos parecidos a los de una marca, pero **no se puede usar el nombre de la marca**, ni en el producto, ni en la descripción, ni en el código. La feriante es responsable de lo que vende.
- **Borrar la cuenta**: se pide por email a tuferialive@gmail.com. Se responde en hasta 10 días hábiles. No hay botón en la app por ahora.
- **Jurisdicción**: tribunales de la provincia de Tucumán.

## Formas de hacerlo (consideradas)

1. **Páginas de la app con el texto escrito en el código (elegida).** Se publican con el resto, se prueban como cualquier página, quedan en el historial de cambios y usan la marca y la letra de la app.
2. **Documento externo (Google Docs o similar) enlazado.** Es más fácil de editar, pero se sale de la app, no lleva la marca y se puede cambiar sin que quede registro.
3. **Generador de políticas en línea.** Da un texto genérico y con jerga, que no explica lo propio de Tu Feria Live: códigos, alias, vivos sin grabar y la voz.

## Qué se construye

### 1. Dos páginas públicas

`/privacidad` y `/terminos`. Se abren sin cuenta, con el estilo Vidriera y en una sola columna legible. Arriba dicen "Última actualización: 21 de diciembre de 2026".

La fecha vive en una sola constante, `src/lib/legal/version.ts` (`VERSION_TERMINOS = "2026-12-21"`). La usan las dos páginas y lo que se guarda cuando la feriante acepta.

**`/privacidad` cuenta:**
- **Quién es el responsable** y cómo contactarlo.
- **Qué datos guardamos:**
  - de la cuenta de Google: nombre, email y foto;
  - de la feriante: su puesto, fotos y productos, y sus datos de cobro, dirección y horarios, que **solo ve ella** y, cuando gana, la compradora;
  - de la compradora: sus pedidos, su WhatsApp para coordinar la entrega y los comprobantes de pago, que solo ven ella y la feriante;
  - del chat: los mensajes, que se borran a los 30 días.
- **Lo que no guardamos:**
  - los vivos (no se graban);
  - el audio de la voz: se manda a Cloudflare para pasarlo a texto y no se guarda, solo se cuenta cuánto se usó;
  - la ubicación de las fotos, porque se suben sin esos datos.
- **Para qué** se usa cada dato: que funcione la venta, la entrega, la moderación y los reclamos. No se venden ni se usan para publicidad de terceros.
- **Con quién se comparte**, de forma general y solo para que la app funcione:
  - Supabase (base de datos, en São Paulo, Brasil);
  - Vercel (la página);
  - Cloudflare (el video y la voz);
  - Google (para entrar).
  - Como algunos de esos servicios están fuera de Argentina, se dice que los datos se guardan fuera del país.
- **Cookies y datos en el celular:** solo los necesarios para mantener la sesión y recordar cosas de la app, como si ya viste la bienvenida. No hay cookies de publicidad.
- **Tus derechos:** ver, corregir y borrar tus datos, escribiendo a tuferialive@gmail.com, con respuesta en hasta 10 días hábiles. Se incluye **textual** la leyenda obligatoria de la Agencia de Acceso a la Información Pública (AAIP), el órgano de control de la Ley 25.326, sobre el derecho de acceso gratuito y dónde hacer denuncias.
- **Menores:** la plataforma es para mayores de 18.
- **Cambios:** si la política cambia, cambia la fecha de arriba y se avisa en la app.

**`/terminos` cuenta:**
- **Qué es Tu Feria Live:** un lugar para vender y comprar en vivo. La plataforma **no vende, no cobra comisión y no toca la plata**: el pago va directo de la compradora a la feriante. La plataforma no es parte de la venta.
- **Quién puede usarla:** mayores de 18. Durante el piloto, los puestos se abren solo con invitación.
- **Reglas para feriantes:**
  - describir los productos como son;
  - cumplir con lo que vende y con las entregas;
  - la lista de productos prohibidos y la regla de marcas;
  - ella es responsable de sus ventas y de sus obligaciones, como los impuestos.
- **Reglas para compradoras:**
  - ganar un código es un compromiso de pagar dentro del plazo que se muestra;
  - si no paga, la prenda pasa a la siguiente y queda registrado como falta.
- **Pagos, entregas y reclamos:** se arreglan entre la feriante y la compradora. La plataforma ayuda mostrando los datos, pero no garantiza reembolsos.
- **El chat:**
  - respeto, sin insultos, sin datos personales y sin estafas;
  - hay un moderador automático, y la feriante puede silenciar personas en su sala;
  - los mensajes se guardan 30 días para resolver reclamos y después se borran (pendiente anotado en el CLAUDE.md).
- **Moderación de la plataforma:** puede quitar productos o cerrar puestos que rompan estas reglas, **siempre con aviso y el motivo**. Fuera de esos casos, cada feriante controla su sala.
- **Precio:**
  - durante el piloto es gratis;
  - cuando se cobre la mensualidad, se avisará con al menos 30 días de anticipación;
  - nunca habrá comisión por venta.
- **Cambios en los términos:** se avisa en la app, con la fecha nueva.
- **Jurisdicción:** tribunales de Tucumán.
- **Contacto:** tuferialive@gmail.com.

### 2. Links a las páginas

- **Pie del Inicio:** "Privacidad · Términos · Contacto". Contacto abre `mailto:tuferialive@gmail.com`.
- **Debajo de los botones grandes de "Entrar con Google"** (Inicio, invitación, Mis compras y Seguidos), en letra chica: "Al entrar aceptás los Términos y la Política de privacidad", con los dos links. Es un componente compartido en `src/components/legal/`.
  - Los botones chicos para entrar (en el chat, en "Seguir" y en el estudio) no lo llevan, para no amontonar. Llamada mía: el pie del Inicio y Mi cuenta ya los muestran.
- **Mi cuenta:** los dos links al final.

### 3. La feriante acepta al abrir su puesto

- En el paso "Tu puesto" de la invitación hay una casilla: "Leí y acepto los Términos y la Política de privacidad", con links que abren en una pestaña nueva, para no perder lo que ya escribió.
- Sin tildarla, el botón para abrir el puesto no avanza y muestra el error "Para abrir tu puesto tenés que aceptar los términos.".
- **El servidor también lo valida:** `abrirPuesto` recibe `acepta: boolean` y, si no es `true`, devuelve ese mismo error.
- **Se guarda cuándo aceptó y qué versión** en dos columnas nuevas de `store_private_info`:
  - `terms_accepted_at` (fecha y hora);
  - `terms_version` (texto, por ejemplo `"2026-12-21"`).
  - Van ahí y no en `stores` porque `stores` la puede leer cualquiera, y `store_private_info` solo la dueña.
  - Las escribe la función de la base que canjea la invitación (`canjear_invitacion`), que recibe la versión. Se cambia con una migración nueva, nunca editando la 0003.
  - La compradora acepta al entrar con Google (la frase de arriba). No se guarda nada aparte para ella.

## Lo que no se hace

- Un botón para borrar la cuenta (se hace a mano, por email).
- Pedirles de nuevo que acepten a los puestos que ya existen: son de prueba.
- Un cartel de cookies: no hay cookies de publicidad ni de terceros.
- Validar la edad.

## Pendientes para el dueño (fuera del código)

- Registrar la base de datos en el Registro Nacional de Bases de Datos de la AAIP. Es gratis y se hace en línea. Lo pide la Ley 25.326 a quien guarda datos personales.
- Hacer revisar los textos por un abogado antes de cobrar la mensualidad.
- Revisar seguido la casilla tuferialive@gmail.com: ahí llegan los pedidos de borrado.
- Cuando se sumen Sentry y PostHog, agregarlos a "Con quién se comparte" y cambiar la fecha.

## Lo que queda a criterio de quien lo construya

- La redacción final de cada sección, respetando lo de arriba, el voseo y las oraciones cortas.
- Una sección breve "Cómo borrar una cuenta" en `docs/produccion.md`, con los pasos en el panel de Supabase. Hay que revisar qué se borra en cascada y qué queda, por ejemplo los pedidos que la feriante necesita para sus cuentas.
- **Pruebas:**
  - Playwright: las dos páginas abren sin sesión y muestran el responsable y el email; el pie del Inicio enlaza a las dos; y abrir el puesto sin tildar muestra el error, mientras que tildando avanza.
  - Integración: canjear una invitación guarda `terms_accepted_at` y `terms_version`, y otra persona no los puede leer.

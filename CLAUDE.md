# Tu Feria Live — Guía del proyecto

> Este archivo es la referencia principal del proyecto. Leelo completo antes de cualquier tarea.
> Idioma de trabajo: **español (Argentina)**. Toda la interfaz, mensajes y textos al usuario van en español rioplatense (voseo).
> El dueño del proyecto no es programador de profesión: explicá cada decisión técnica en lenguaje simple.

## 1. Qué es

Plataforma de ventas en vivo para emprendedoras y feriantes de **Tucumán, Argentina**. Alternativa a Facebook Live donde cada emprendedora tiene **su propia sala**: video en vivo, chat, catálogo y una forma ordenada de vender, con control total de su sala (sin cierres ni baneos arbitrarios).

**Principios de producto**
- No cambiarle la costumbre a nadie: replicar cómo ya venden en Facebook, pero automatizando el trabajo manual.
- Mobile-first: la mayoría transmite y compra desde el celular.
- Asequible: costos de infraestructura bajos y variables durante el piloto.
- Reglas claras y moderación humana de la plataforma (productos prohibidos, términos y condiciones), pero la emprendedora controla su sala.

## 2. Marca

- **Nombre**: Tu Feria Live.
- **Eslogan (provisorio)**: "Vendé en vivo, sin que nadie te corte".
- **Origen**: Tucumán, pero el nombre no menciona la provincia a propósito, para poder expandirse a otras regiones sin cambiar de marca.
- **Dominio candidato**: `tuferia.live`.
- **Logo "Visor TFL"** (elegido el 2026-12-11): las letras TFL dentro del visor de una cámara, con un punto rojo de "grabando" y rayas de toldo en lapacho y limón. Vive en `src/components/marca/logo-tfl.tsx`.
- **Estilo "Vidriera"**: fondo berenjena oscuro, toldo de rayas, el limón y el rojo vivo solo para lo que importa (EN VIVO, códigos, precios).
- **Paleta**: Fondo `#1E0820` · Berenjena `#3A0E3F` · Berenjena clara `#4A1550` · Texto `#F8EFF4` · Texto suave `#CDB5C8` · Lapacho `#B0135F` · Rosa `#E0549A` · Limón `#F5D90A` · Rojo vivo `#FF3B30` · Éxito `#5BBF60`. Los valores están en `src/app/globals.css` y `src/lib/marca/colores.ts`.

## 3. Modelo de negocio

- **Mensualidad fija** que paga cada emprendedora. **La plataforma NO cobra comisión por venta** y no toca el dinero de las ventas.
- Etapa inicial **gratuita**: el abono recién se cobra cuando la plataforma esté funcional y con clientas usándola.
- El monto se define más adelante, tras un análisis de mercado.
- El cobro de la mensualidad (suscripciones) se implementa en una fase posterior; no forma parte del MVP.

## 4. Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js (App Router) + TypeScript estricto |
| UI | Tailwind CSS + shadcn/ui · PWA instalable · la app es **siempre oscura** (no hay modo claro ni selector de tema) |
| Backend | Route Handlers / Server Actions de Next.js |
| Base de datos | PostgreSQL en Supabase (región São Paulo) + Drizzle ORM |
| Auth | Supabase Auth: Google (Fase 0) + código por email (Fase 1). Sin SMS: el WhatsApp se pide como dato de contacto para las entregas, sin verificar |
| Tiempo real | Supabase Realtime (chat, códigos, pedidos) |
| Video | Cloudflare Stream — Live Inputs con WebRTC (WHIP para transmitir, WHEP para ver). RTMP opcional para OBS/Larix. Activado en la Fase 1 con el plan **Images & Stream de 0 USD/mes** (se paga 1 USD cada 1.000 minutos mirados; sin almacenamiento contratado). WebRTC es oficial desde el 2026-10-15, pero **no graba, no genera miniaturas ni informa cuánta gente mira** (eso lo resuelve la app). La URL para transmitir (WHIP) es una credencial: solo la ve la dueña del puesto |
| Voz | Whisper de Cloudflare Workers AI (`CLOUDFLARE_AI_API_TOKEN`, solo en el servidor): la feriante dice "código rojo, ocho mil" y la app arma el código. Corta el audio en el celular, lo manda a `/mi-puesto/vivo/voz` y tiene un tope diario (`voice_usage`, valores en `code_config`) |
| Archivos | Supabase Storage: bucket público `tienda-fotos` (fotos comprimidas en el celular a 400 y 1200 px, sin datos EXIF, carpeta por tienda). Comprobantes de pago en bucket privado (Fase 1, Parte 4) |
| Tests | Vitest (unitarios) + Playwright (end-to-end) |
| Observabilidad | Sentry (errores) + PostHog (métricas) — se configuran antes del piloto (Fase 1, Parte 5) |
| Deploy | Vercel |

Antes de usar cualquier API de estas librerías, **consultar documentación actualizada con Context7**. No asumir firmas de funciones de memoria.

### Variables de entorno (`.env.local`, nunca se sube al repo)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
DATABASE_URL=
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_STREAM_API_TOKEN=   # se crea en la Fase 1
CLOUDFLARE_AI_API_TOKEN=       # Parte 4: la voz (Whisper de Cloudflare Workers AI); solo en el servidor
CRON_SECRET=                   # solo letras y números; solo en Vercel (Production): protege /api/despierta
SUPABASE_URL_PRODUCCION=       # dirección de la base de producción; en .env.local y en los secretos de GitHub, para que las pruebas se nieguen a correr contra producción
```

Hay **dos proyectos de Supabase**: pruebas (`.env.local`, CI, Preview/Development de Vercel) y producción (`.env.produccion.local`, solo lo leen los comandos de `scripts/produccion/`, y las variables Production de Vercel). Guía para el dueño: `docs/produccion.md`.

Mantener un `.env.example` con los nombres y sin valores.

## 5. Glosario del dominio

- **Emprendedora / vendedora**: dueña de una tienda; transmite en vivo.
- **Tienda (store) / puesto**: perfil público de la emprendedora en `/@usuario`, con catálogo y formas de entrega. Sus datos de cobro (alias, titular) y su dirección son **privados**: solo los ve ella (y, desde la Parte 4, quien le compra).
- **Invitación**: link de un solo uso, que vence a los 7 días, con el que una feriante abre su puesto durante el piloto. Lo crea un administrador en `/admin`.
- **Sala**: la página del vivo de una tienda (video + chat + producto/código activo).
- **Vivo (live_session)**: una transmisión concreta, con inicio y fin. En la Fase 1 no se graba (las repeticiones son de la Fase 2).
- **Ayudante / moderador**: persona autorizada por la emprendedora para cargar códigos y moderar el chat.
- **Código en vivo (live_code)**: palabra clave que dice la vendedora ("ROJO") asociada a un producto, precio, foto y stock.
- **Reclamo (claim)**: cuando una compradora escribe un código válido en el chat. La primera (hora del servidor) gana; el resto queda en lista de espera.
- **Carrito del vivo**: modo en que los códigos ganados se acumulan y se pagan todos juntos al final.
- **Falta**: reclamo ganado y no pagado; afecta la reputación de la compradora.

## 6. Función estrella: "Código en vivo"

Flujo actual en Facebook: la vendedora muestra el producto, dice "se lo lleva con el código ROJO", la primera que lo escribe en el chat gana, la vendedora le pasa el alias por mensaje y espera la transferencia. Todo manual.

Flujo en la plataforma:
1. La vendedora (o su ayudante) toca **Nuevo código**: captura del video como foto, precio, código. Menos de 5 segundos. También puede precargar productos.
2. El código se muestra superpuesto en el video ("Código ROJO – $8.000").
3. Las compradoras escriben el código en el chat. Detección automática tolerante a mayúsculas, tildes y signos.
4. Adjudicación **atómica en PostgreSQL** (función con transacción y bloqueo de fila): nunca dos ganadoras para la misma unidad.
5. La ganadora recibe un aviso con los **datos de pago** (ver sección 7) y un plazo configurable.
6. Si vence el plazo sin pago informado → pasa automáticamente a la siguiente de la lista de espera y se registra una falta.
7. La forma de entrega se elige al ganar, antes de pagar, porque el envío puede sumar costo: retiro en el domicilio de la feriante (la mayoría vende desde su casa; la dirección exacta solo la ve quien ya pagó), envío (gratis, monto fijo o a coordinar) o punto de encuentro. Pago confirmado → pedido "Pagado" → se muestran los datos de la entrega y se pide el WhatsApp para coordinar.
8. Al terminar el vivo, la vendedora recibe un resumen agrupado por compradora.

Configuraciones de la vendedora: **pago por prenda** o **carrito del vivo**; plazo de pago; asignación manual; anular/liberar código; stock > 1 por código.

## 7. Pagos

**La plataforma no procesa ni intermedia pagos.** El dinero va siempre directo de la compradora a la emprendedora.

### MVP: modo alias (lo que ya usan hoy)
- La emprendedora carga en su tienda su **alias** (y titular) de banco o billetera.
- Al ganar un código, la compradora ve automáticamente el alias, el titular y el **monto exacto**, con botón para copiar el alias.
- La compradora toca **"Ya pagué"** y puede adjuntar el comprobante (imagen guardada en bucket privado; solo la ven ella y la vendedora).
- La vendedora confirma el pago con un toque desde su panel. Solo la vendedora (o su ayudante) puede marcar un pedido como pagado.

### Más adelante: QR interoperable (Transferencias 3.0)
- QR de cobro con monto exacto que funciona entre todas las billeteras y bancos (Mercado Pago, Naranja X, apps bancarias), con confirmación automática.
- Proveedores a evaluar: MODO, Mobbex, Talo, Mercado Pago. Pendiente confirmar qué billeteras usan las feriantes (Naranja X tiene mucha presencia en Tucumán).
- Si el comprador mira desde el celular no puede escanear un QR de su propia pantalla: ofrecer siempre también un **botón/link de pago**.

### Regla de arquitectura
Programar los pagos como un **módulo intercambiable** (`lib/payments/` con una interfaz común, ej. `PaymentMethod`), donde el modo alias es la primera implementación. El resto de la app no debe depender de un proveedor concreto.

## 8. Modelo de datos inicial

**Ya creadas** (migraciones en `drizzle/`, hasta la 0034):
- Fase 0: `users` (perfil público; se crea solo al registrarse).
- Fase 1, Parte 1: `platform_admins` (administradores de la plataforma; el primero se carga a mano por SQL, sin escribir el email en el código), `invitations`, `stores` (con `handle` = @usuario y `onboarding_step` del recorrido de 4 pasos), `store_private_info` (alias, titular, dirección y horarios de retiro: **solo la dueña**), `store_delivery_options` (retiro en domicilio, envío gratis/fijo/a coordinar, punto de encuentro), `products`, `product_photos` (hasta 4 por producto), `follows`.
- Fase 1, Parte 2: `live_sessions` (cada vivo, con su inicio y su fin), `store_streams` (la transmisión de cada tienda en Cloudflare, con la URL para transmitir (WHIP), que es una credencial: **solo la lee el servidor**) y `live_config` (los tiempos de la sala: 300 s sin conexión, 900 s fuera de pantalla y señal de vida cada 20 s; se cambian con un `UPDATE` en `live_config`, nunca en el código).
- Fase 1, Parte 3: `chat_messages` (cada mensaje de la sala, con el nombre corto de quien lo escribió, si es de la feriante y si el moderador lo ocultó o alguien lo borró), `chat_silences` (personas silenciadas: por el moderador automático, por la feriante en su puesto o por la plataforma), `moderation_actions` (registro de cada cosa que se moderó: quién, a quién, qué mensaje), `chat_config` (los números del chat: 200 caracteres, 5 mensajes en 10 s, 3 frenados en 10 min silencian 10 min, 50 mensajes al entrar y 30 días de guardado; se cambian con un `UPDATE` en `chat_config`, nunca en el código) y `chat_blocked_words` (la lista de palabras del moderador; se amplía con un `INSERT`). `chat_config` y `chat_blocked_words` no se pueden leer desde el navegador, solo desde el servidor.

- Fase 1, Parte 4: `code_config` (los números del código en vivo y de la voz: plazo de 15 minutos para pagar, cartel de la ganadora de 18 s, lista de espera de 5, si se aceptan códigos "casi" bien escritos, y los ajustes de la voz con su tope de 3 horas por día; se cambian con un `UPDATE` en `code_config`, nunca en el código; solo el servidor la lee), `live_codes` (cada código lanzado en un vivo: palabra, precio, foto, stock y estado), `claims` (cada reclamo: ganadora, en espera, anulada o caducada), `orders` (un pedido por prenda ganada, con su estado `por_pagar`, `pago_informado`, `en_revision`, `pagado`, `vencido` o `anulado`, y una **copia del alias** con el que se ganó), `payment_reports` (el "Ya pagué" con su comprobante; el WhatsApp de la compradora está en `orders.buyer_whatsapp`), `voice_usage` (cuánta voz se usó por día), `chat_silenced_attempts` (reclamos de personas silenciadas, para limitarles la ráfaga) y la columna `stores.payment_minutes` (el plazo de pago propio de cada feriante). Las funciones de la base (`lanzar_codigo`, `cerrar_codigo`, `anular_codigo`, `reclamar_codigo`, las de pedidos y `sumar_voz`) hacen el trabajo atómico; `vencer_pedidos` corre sola **cada minuto** (cron) y pasa la prenda a la siguiente de la lista. Comprobantes en el bucket **privado** `comprobantes`. Un pedido es una prenda de un código (pago por prenda): **no hay `order_items`** (llegan con el carrito del vivo, Fase 2). Una **falta** no tiene tabla: se deriva (pedido `vencido`, o `anulado` por "Ofrecer a otra").

- Darle una prenda (PR #9): la función `dar_prenda` (la feriante le da una prenda a una compradora sin esperar un código) y la columna `orders.given_by_owner` (migraciones 0027 y 0028_seguridad_dar_prenda). La 0029 baja la frase más larga de la voz a 7 s (`voz_maximo_ms`). La 0031 y la 0032_seguridad_voz_lanzar suman `code_config.voz_lanzar_ms` (5000, entre 1 y 30 s): la cuenta regresiva del cartel de la voz antes de lanzarse solo.
- Privacidad del vivo (migración `0030_seguridad_columnas_vivo`): desde el navegador, `live_sessions` solo deja leer las columnas públicas; `device_id`, `ended_by`, `signal_window_start` y `signal_count` quedan ocultas. Por eso, **una columna nueva de `live_sessions` no se ve desde el navegador hasta que una migración nueva la habilite** (y si se suma a `CAMPOS_VIVO` sin ese permiso, se rompen todas las lecturas). La función `vivo_es_de_este_celular(p_vivo, p_device)` (solo responde a la dueña) la usa el estudio para saber si el vivo está abierto en "otro celular".

**Planeadas**: `store_members` (ayudantes, Fase 2), `buyer_reputation` (Fase 2), `reports` (plataforma).

- Row Level Security activado en **todas** las tablas (RLS automático habilitado en Supabase; las tablas nuevas NO se exponen automáticamente a la Data API: dar permisos explícitos en cada migración).
- Montos en **centavos enteros (ARS)**, nunca en float.
- Fechas en UTC; mostrar en zona `America/Argentina/Tucuman`.

## 9. Seguridad (no negociable)

- Secretos solo en variables de entorno; `.env.local` en `.gitignore`.
- `SUPABASE_SECRET_KEY` y tokens de Cloudflare: **solo en el servidor**, nunca en código de cliente. Los archivos que los leen llevan `import "server-only"`, y nunca se les pone el prefijo `NEXT_PUBLIC_` (lo que lo lleva va al navegador). La prueba `tests/e2e/claves.spec.ts` revisa en cada cambio que ninguna clave secreta aparezca en lo que recibe el navegador.
- Comprobantes de pago en bucket privado con URLs firmadas de corta duración.
- Rate limiting en chat y reclamos de códigos.
- Para reclamar un código hay que tener sesión iniciada; mirar y comentar puede ser libre.
- Validar en el servidor todo lo que llega del cliente.
- **Datos privados de las feriantes** (alias, titular, dirección exacta) en tablas separadas que solo lee la dueña; la base de datos lo hace cumplir (RLS), no solo la pantalla.
- **Fotos**: se suben sin datos EXIF (sin ubicación GPS); cada tienda solo escribe en su carpeta de Storage.
- **@usuario reservados** (`admin`, `soporte`, `tuferialive` y otros) para que nadie se haga pasar por la plataforma.
- **Credenciales**: nunca se piden ni se pegan en el chat; el dueño las carga en `.env.local` y se verifican sin mostrarlas. Las contraseñas de la base deben ser solo letras y números.

## 10. Plan por fases

**Estado (2026-11-05)**: Fase 0 publicada · Fase 1: Parte 0 (pantallas), Parte 1 (tiendas y productos), Parte 2 (sala en vivo) y **Parte 3 (chat)** publicadas en `tuferialive.vercel.app` (la Parte 2, probada en celulares reales Android e iPhone el 2026-10-29; la Parte 3, el 2026-11-05). Arreglados después: el Inicio ya no muestra "EN VIVO" mientras el vivo espera que vuelva la feriante, y la dueña no puede seguir su propio puesto.

**Estado (2026-11-19)**: la **Parte 4 (código en vivo y pagos)** se unió a `main` y está **publicada** (PR #8), después de probarla el dueño en celulares reales Android e iPhone. La función **"Darle una prenda"** (la feriante le da una prenda a quien preguntó en el chat, sin esperar un código) se construyó en la rama `fase-1-dar-una-prenda` (publicada después, ver abajo): la función de la base `dar_prenda` y la columna `orders.given_by_owner` (migraciones 0027 y 0028_seguridad_dar_prenda), el panel `src/components/codigos/panel-dar-prenda.tsx`, la lógica `src/lib/codigos/prendas.ts`, la acción `darPrenda` en `src/app/mi-puesto/vivo/acciones-codigos.ts` y el aviso por voz cuando la feriante repite una palabra ya usada. Lo siguiente: Parte 5 (preparación del piloto).

**Estado (2026-12-11)**: **"Darle una prenda" está publicada** (PR #9), probada por el dueño en celulares. Con ella: el cartel grande en el medio cuando la feriante dice por voz un código ya usado (uno viejo, o el que está en pantalla con otro precio), la voz entiende el precio antes o después de "código", la línea "Escuché: «…»" con lo que entendió y frases de voz de 7 s como máximo (anduvo con la feriante lejos del celular). Lo siguiente: Parte 5 (preparación del piloto).

**Estado (2026-12-13)**: el **rediseño visual está publicado** (PR #10), probado por el dueño en celulares: logo Visor TFL, estilo Vidriera, "¡Ganaste!" con la foto de la prenda, estudio despejado (3 mensajes del chat, controles arriba y a la derecha), rojo `vivo-fuerte` (#D7261E) donde lleva letras blancas, y toda carga muestra la animación de la apertura a pantalla completa (`Cargando` y `src/app/loading.tsx`). Lo siguiente: Parte 5 (preparación del piloto).

**Estado (2026-12-18)**: en la rama `fase-1-parte-5-arreglos` (antes del piloto): Next.js 16.5.3; Mi puesto muestra «—» y un aviso si falla una cuenta (ya no un 0); el vivo ya no muestra públicamente `device_id`, `ended_by` ni los contadores de señales (migración 0030); si se corta la conexión al abrir el puesto, el reintento lleva al puesto; Pedidos dice de qué vivo es cada pago para revisar y separa "cobrado" de "por cobrar"; al compartir por WhatsApp salen tarjetas de la marca (Inicio, puesto, vivo y prenda); y se anotó el cupo del tiempo real en `docs/produccion.md`. Falta que el dueño, **en este orden**: una el PR → espere que Vercel diga Ready en Production → corra `npm run db:migrate:produccion` → corra `npm run copia:produccion` → pruebe en el celular (si la migración 0030 corre antes de que Vercel publique, el Inicio, la sala y el estudio fallan con un error de permiso hasta que termine la publicación). Lo siguiente: resto de la Parte 5 (`/privacidad`, términos).

**Estado (2026-12-19)**: PR #13 publicado. En la rama `fase-1-codigo-automatico`, por pedido del dueño después de probar:
- el cartel de la voz se lanza solo tras una cuenta regresiva de 5 s (`code_config.voz_lanzar_ms`). Si la feriante lo toca, la cuenta se frena. Si al terminar falta el precio o la palabra, se descarta con un aviso;
- decir por voz el código que está en pantalla **con precio** (aunque sea el mismo) muestra el cartel "ya lo usaste"; sin precio sigue siendo un recordatorio.

Orden para producción: **primero** `npm run db:migrate:produccion`, **después** unir el PR (el código nuevo lee la columna nueva).

**Estado (2026-12-21)**: en la rama `fase-1-parte-5-privacidad`: páginas `/privacidad` y `/terminos` (`src/app/privacidad`, `src/app/terminos`; textos, fecha y contacto en `src/lib/legal/version.ts`; piezas en `src/components/legal/`), links en el pie del Inicio, un aviso bajo los botones de Google al entrar y en Mi cuenta, y una casilla "Leí y acepto…" en el paso 1 de la invitación. Migraciones nuevas: la 0033 suma `store_private_info.terms_accepted_at` y `terms_version` (cuándo y qué versión de los términos aceptó la feriante), y la 0034_seguridad_terminos reemplaza `canjear_invitacion` por una de 6 parámetros (suma `p_terms_version`; sin versión falla con `terminos_sin_aceptar`) y agrega el disparador `proteger_aceptacion_terminos`, que impide cambiar esas dos columnas después. Guía para borrar una cuenta: `docs/produccion.md`.

Orden para producción: **primero** `npm run db:migrate:produccion`, **después** unir el PR (el código nuevo llama a la función de 6 parámetros). Acá va primero la migración aunque quita la función vieja: el código nuevo necesita la función nueva, y cualquier orden deja una ventana; esta es la más corta. Después de migrar, corré `npm run copia:produccion` como siempre. No mandes invitaciones entre la migración y que Vercel diga Ready: en ese rato abrir un puesto falla. Lo siguiente: resto de la Parte 5 (Sentry y PostHog).

**Fase 0 – Bases**: proyecto Next.js + Supabase + Drizzle, sistema de diseño (colores, tipografía, componentes base), login, estructura de carpetas, CI con tests, deploy en Vercel.

**Fase 1 – MVP para que las feriantes lo prueben (gratis)**: portada **"En vivo ahora"** con puestos debajo, tienda y productos (tiendas por invitación durante el piloto), seguir puestos, sala en vivo con WebRTC (activar Cloudflare Stream; **sin grabación**, porque WebRTC no se graba y las repeticiones son de la Fase 2), chat con moderación básica, Código en vivo con pago por prenda, **modo alias** con "Ya pagué" y confirmación de la vendedora. Piloto con 5–10 feriantes reales. Se construye en 6 partes (0 pantallas · 1 tiendas y productos · 2 sala en vivo · 3 chat · 4 código en vivo y pagos · 5 preparación del piloto); las pantallas están en `docs/superpowers/specs/2026-10-14-fase-1-parte-0-pantallas-design.md` y cada parte tiene su diseño y su plan en `docs/superpowers/`.

**Fase 2 – Experiencia completa**: carrito del vivo, reputación y faltas, repeticiones con productos marcados (requiere grabar por RTMP u otra alternativa, con borrado automático), notificaciones push a seguidores, vivos programados, ayudantes, panel de ventas.

**Fase 3 – Monetización y crecimiento**: suscripción mensual de las emprendedoras (monto según análisis de mercado), QR interoperable con confirmación automática, descubrimiento por categoría, publicidad, agentes de IA, apps nativas si hace falta.

## 11. Ideas pendientes (se definen en el camino)

### Pendientes conocidos (detalles menores anotados en las revisiones)

- En escritorio todo se ve en una columna angosta (pensado primero para celular).
- Editar un producto no es "todo o nada": si falla a mitad de camino puede perder sus fotos.
- Fotos sueltas en Storage cuando se abandona un formulario: hace falta una limpieza periódica.
- La consulta del Inicio trae más datos de los necesarios (optimizar cuando haya muchas tiendas).
- La base no controla el formato de las rutas de fotos ni impide saltar pasos del recorrido manipulando el navegador.
- Pasar la base de producción al plan Pro de Supabase cuando el piloto ande y se empiece a cobrar, pase los 400 MB, haya más de 150 personas conectadas a la vez o haya una pausa inesperada (ver `docs/produccion.md`).
- Los comandos de copia y restauración (`scripts/produccion/`) dependen de detalles internos de postgres.js 3.4.9 (reanudar el flujo pausado de `COPY` y atrapar el rechazo de `COPY FROM`): revisarlos si se actualiza postgres.js.
- Si la feriante cierra la página, el vivo queda como "vuelve en un momento" hasta 15 minutos (en vez de 5): el celular no distingue bien entre cerrar y salir un rato.
- Si la transmisión no llega a Cloudflare (por ejemplo, Cloudflare caído), el vivo figura "EN VIVO" con la imagen en negro mientras su página esté abierta: mandar en la señal si realmente está transmitiendo.
- Antes de cobrar la mensualidad: que un abogado revise `/privacidad` y `/terminos` (son textos propios, no asesoramiento legal).
- Registrar la base de datos de personas en la AAIP (Agencia de Acceso a la Información Pública), como pide la ley argentina de datos personales.
- Cuando se sumen Sentry y PostHog (Parte 5), agregarlos a la política de privacidad (qué datos reciben) y subir la versión en `src/lib/legal/version.ts`.
- `/privacidad` dice «Solo se entra con Google»: si se suma el código por email (Fase 1), actualizar ese texto y la fecha de la versión.
- Los puestos creados antes de la migración 0034 no tienen aceptación de términos registrada, y el disparador impide anotarla después: haría falta una migración nueva.
- El límite de señales (30 por minuto) está escrito en la función de la base y no en `live_config`.
- Si a la compradora la silencian o termina el vivo mientras escribe, se pierde lo que estaba escribiendo.
- El moderador oculta cualquier @usuario (también si una compradora nombra a otra); revisar en el piloto si molesta.
- Si se corta la conexión de la compradora, los mensajes que la feriante borró mientras tanto le siguen apareciendo hasta que recargue.
- La portada y la sala reciben cada cambio de todos los vivos (optimizar cuando haya muchos).
- Si la compradora entra a un vivo que ya perdió la señal, el aviso "se está reconectando" tarda hasta 40 s en aparecer.
- Idea del dueño (2026-10-29): programar vivos (ya está en la Fase 2 como "vivos programados").
- El chat usa los cambios de la tabla en tiempo real: cada mensaje se entrega a cada persona que mira. Con salas muy concurridas (por ejemplo 200 personas y 10 mensajes por segundo) puede pasarse del cupo de mensajes por segundo de Supabase. Revisado el 2026-12-18: el plan gratis permite 200 conexiones a la vez, 100 mensajes por segundo y 2 millones por mes, y cada cambio cuenta una vez por cada persona que lo recibe (50 personas × 2 mensajes por segundo = 100). Alcanza para el piloto; el riesgo es un vivo de más de ~40 personas con chat muy activo. Cómo mirar el uso y qué hacer (plan Pro o pasar el chat a Broadcast): `docs/produccion.md`.

- Balance de ventas del vivo (total vendido, por compradora): va a la Fase 2 (panel de ventas); hoy la feriante ve los pedidos por vivo en Pedidos.
- Códigos "casi acertados" (ej. "rojoo"): hoy están apagados (`aceptar_casi` en `code_config`); definir con las feriantes si conviene prenderlos.
- Si otro celular abre el vivo con la misma cuenta, se queda con la transmisión sin preguntar, y el primero tardó ~30 s en enterarse: pedir confirmación ("Ya estás en vivo desde otro celular. ¿Pasar el vivo a este?") y revisar el aviso instantáneo.
- Un silencio puesto por la plataforma igual deja reclamar códigos: confirmar si debe impedirlo.
- El Inicio se recarga con cada cambio de códigos de toda la plataforma (optimizar cuando haya muchos vivos).
- `chat_silenced_attempts` no tiene limpieza periódica (sumarla a la que borra el chat viejo).
- Los comprobantes subidos cuando "Ya pagué" falla quedan sueltos en Storage (misma limpieza periódica que las fotos).
- La voz usa `ScriptProcessor` (está obsoleto, pero es lo que funcionó en el Android real); cambiar a `AudioWorklet` cuando haya tiempo.
- Algunas pruebas de pantalla fallan de vez en cuando por tiempos y pasan al repetirlas: `chat-estudio.spec.ts` ("la feriante lee y responde" y "silenciar 10 minutos"), `mis-compras.spec.ts` ("sin sesión", al borrar el usuario de prueba) y `sala-vivo.spec.ts` ("cuenta como mirando", la primera vez con el servidor en frío). Hacerlas más estables.
- Next.js ya está en 16.5.3. Queda un aviso de seguridad solo de desarrollo (esbuild, vía `drizzle-kit`) que solo se arregla con `--force`: no afecta a la app publicada.
- En `next dev`, cuando pasa el rastreador de WhatsApp por una página con `generateMetadata` dinámico, sale en la consola "InvariantError ... did not produce a static shell". Es solo de desarrollo (no pasa en `next start`).
- Si la foto de perfil de un puesto no carga, la tarjeta de WhatsApp muestra la tarjeta general en vez de la inicial del puesto: decidir con el dueño si conviene la inicial.
- La tarjeta de WhatsApp de un puesto o de una prenda puede tardar hasta 1 hora en actualizarse después de un cambio (la caché de la red de Vercel guarda la imagen 1 hora, `s-maxage=3600`), además de la caché propia de WhatsApp.
- Las pruebas de integración comparten la base con el cron `vencer_pedidos` de cada minuto: rara vez una falla por el momento justo; repetirla sola.
- Rediseño visual (detalles anotados en la revisión, 2026-12-11):
  - Decidido por el dueño (2026-12-13): rojo #D7261E (`vivo-fuerte`) donde lleva letras blancas, "No llegó" / "✓ Llegó el pago" en Pedidos, "Usá + Código." en los avisos de la voz, y toda carga usa la animación de la apertura (el logo TFL se arma; `Cargando` y `src/app/loading.tsx`).
  - Para revisar en el celular: la barra de arriba del iPhone con la app instalada (hoy negra), los bordes de los campos al sol, la entrada del chat sobre video claro y los carteles de arriba a la izquierda del estudio cuando aparecen todos juntos.
  - Para más adelante:
    - cambiar los emojis que hacen de íconos (👁, 🎤, 🔇, ➤ y otros) por íconos dibujados;
    - el indicador de carga al salir en vivo y al subir una foto;
    - el micrófono con ondas en la voz;
    - el aro rosa en los puestos en vivo fuera de la fila de seguidos;
    - una sola foto de producto queda corrida a la izquierda;
    - `BuscandoFoco` carga la foto grande.

- Si una compradora paga unos segundos después de que venció el plazo, la prenda ya pasó a otra y no tiene cómo avisar: decidir con las feriantes (por ejemplo, unos minutos de gracia o que le escriba por el chat).

- Agentes de IA como moderadores del chat y asistentes de la vendedora.
- Más seguridad para emprendedoras y compradoras (verificación de identidad de la vendedora, reputación pública, denuncias).
- Videos promocionales para invitar feriantes (posible uso de HyperFrames).

## 12. Forma de trabajo

- Usar **Superpowers**: brainstorming → writing-plans → ejecución con TDD → verificación antes de dar algo por terminado.
- **Planificar antes de construir**: no escribir código sin un plan aprobado por el dueño del proyecto.
- **Context7** para documentación de librerías.
- **Frontend Design** para todas las pantallas: diseño profesional, cálido y cercano, que no parezca plantilla genérica.
- **Playwright** para probar los flujos críticos: entrar a la sala, reclamar código, informar pago.
- Commits pequeños y descriptivos en español.
- Avanzar de a un paso y mostrar qué cambió antes de seguir.

## 13. Mapa del proyecto

Next.js es "todo en uno": cada pantalla y las acciones del servidor que usa viven juntas. No hay carpetas "Frontend" y "Backend" separadas a propósito (decisión del 2026-10-15): separarlas obligaría a mantener dos aplicaciones sin beneficio para las usuarias.

### Carpetas

| Carpeta | Qué hay | Rol |
|---|---|---|
| `src/app/` | Una carpeta por dirección de la app. Adentro: `page.tsx` (la pantalla) y, si guarda datos, `acciones.ts` (Server Actions: el "backend" de esa pantalla) | Pantallas + servidor |
| `src/components/` | Piezas visuales reutilizables, agrupadas por tema: `ui/` (shadcn), `legal/` (página legal, aviso al entrar y links a privacidad y términos), `marca/` (logo, firma, EN VIVO, aro, cargando, esqueleto, `BuscandoFoco` —la foto del puesto con el visor buscando foco, para "vuelve en un momento" y "se está reconectando"— y la apertura; la letra de las tarjetas de WhatsApp está en `src/app/fonts/`), `navegacion/`, `fotos/`, `tiendas/`, `vivos/`, `chat/` (burbujas, chat de la sala y del estudio, panel para moderar), `codigos/` (crear y lanzar códigos, cartel y panel de pago, pedidos de la feriante, Mis compras, `panel-dar-prenda`: darle una prenda a quien preguntó por el chat) | Interfaz |
| `src/lib/` | Lógica sin pantalla, por tema: `tiendas/` (validaciones, entregas, lecturas de datos, tipos), `vivos/` (Cloudflare Stream, transmitir y mirar con WebRTC, presencia, señal de vida, privacidad, reconexión y lecturas de datos), `chat/` (moderador, nombre corto, configuración y lecturas del chat), `fotos/` (compresión, subida, rutas), `format/` (plata y fechas), `auth/`, `supabase/` (conexiones), `codigos/` (reclamos, tipos, textos y lecturas de códigos y pedidos), `payments/` (módulo intercambiable de pagos: interfaz común y modo alias), `voz/` (detector de voz del micrófono, WAV y armado del código a partir de lo que se dijo), `legal/` (versión de los términos, fecha, responsable y email de contacto), `marca/` (colores, apertura y carrusel de la marca, y la lógica de las tarjetas de WhatsApp: `tarjeta.tsx`, `tarjetas-tienda.tsx`, `textos-tarjeta.ts`, `url-sitio.ts`), `red.ts` (errores de conexión) | Reglas del negocio |
| `src/db/schema.ts` | Descripción de las tablas (Drizzle) | Base de datos |
| `drizzle/` | Migraciones numeradas: las `seguridad_*.sql` tienen los permisos (RLS), funciones y reglas de Storage | Base de datos |
| `src/proxy.ts` | Corre antes de cada página: renueva la sesión y protege `/cuenta` y `/mi-puesto` | Seguridad |
| `tests/` | `e2e/` (Playwright, como una persona usando la app), `integracion/` (reglas de la base contra Supabase), `helpers/` (usuarios y tiendas de prueba). Las pruebas unitarias van junto al archivo que prueban (`*.test.ts`) | Calidad |
| `docs/superpowers/` | `specs/` (documentos de diseño) y `plans/` (planes de implementación) | Documentación |
| `assets/`, `scripts/`, `public/icons/` | Ícono de la app en SVG, el script que genera los PNG y los PNG generados | Marca |
| `.claude/skills/` | Skills del proyecto (diseño, animaciones, UI/UX) | Herramientas |

### Direcciones de la app → archivos

| Dirección | Archivo | Quién la ve |
|---|---|---|
| `/` | `src/app/page.tsx` (con su tarjeta de vista previa en `opengraph-image.tsx`) | Todos (Inicio con Puestos) |
| `/@usuario` y `/@usuario/p/[id]` | `src/app/tienda/[handle]/…` (reescritura en `next.config.ts`, porque en Next las carpetas con `@` son otra cosa); el puesto, el vivo y cada prenda tienen su `opengraph-image.tsx` (la tarjeta que sale en WhatsApp) | Todos |
| `/seguidos` | `src/app/seguidos/` | Compradoras |
| `/mi-puesto` y debajo (`armar`, `tienda`, `productos`) | `src/app/mi-puesto/…` | Feriantes |
| `/mi-puesto/vivo` (con el chat y la moderación de un toque) y "Personas silenciadas" en Mi puesto | `src/app/mi-puesto/vivo/` | Feriantes |
| `/mi-puesto/pedidos` | `src/app/mi-puesto/pedidos/` (los pagos para revisar y los pedidos agrupados por vivo; sus acciones están en `acciones.ts`) | Feriantes |
| `/mi-puesto/vivo/voz` (solo POST) | `src/app/mi-puesto/vivo/voz/route.ts` (manda el audio a Whisper de Cloudflare y devuelve el texto; la clave nunca llega al navegador) | Servidor |
| `/mis-compras` (con la tarjeta de pago de cada pedido) y el pago desde la sala | `src/app/mis-compras/`, `src/app/pedidos/acciones.ts` | Compradoras |
| `/@usuario/vivo` | `src/app/tienda/[handle]/vivo/` | Todos |
| `/invitacion/[token]` | `src/app/invitacion/[token]/` | Quien recibe una invitación |
| `/admin` | `src/app/admin/` | Solo administradores (los demás ven "no encontrada"); incluye "Cuentas para revisar" del chat |
| `/privacidad` y `/terminos` | `src/app/privacidad/`, `src/app/terminos/` (textos; versión y contacto en `src/lib/legal/version.ts`) | Todos |
| `/cuenta` | `src/app/cuenta/` | Con sesión |
| `/auth/callback` | `src/app/auth/callback/route.ts` | Vuelta del login de Google |
| `/diseno` | `src/app/diseno/` | Muestra interna del sistema de diseño |

### Dónde cambiar cada cosa

- **Un texto de una pantalla**: en el `page.tsx` o en el componente de `src/components/` que la dibuja.
- **Un mensaje de error de un formulario**: en `src/lib/tiendas/validacion.ts` (formatos) o en el `acciones.ts` de esa pantalla.
- **Colores, letra, animaciones**: `src/app/globals.css` (ver la sección 5 de `docs/superpowers/specs/2026-12-11-rediseno-visual-design.md`) y `src/lib/marca/colores.ts`.
- **El logo, el punto de EN VIVO, los indicadores de carga o la apertura**: `src/components/marca/`; la lógica de la apertura y del carrusel, en `src/lib/marca/`.
- **Quién puede ver o editar un dato**: en la migración `seguridad_*.sql` correspondiente, con una migración nueva (nunca editando una ya aplicada).
- **Una tabla o columna**: `src/db/schema.ts` + `npm run db:generate` + migración de seguridad + `npm run db:migrate`.
- **Producción** (`scripts/produccion/`, guía en `docs/produccion.md`; los comandos con `--` se corren desde Git Bash):
  - `npm run db:migrate:produccion`: aplica las migraciones a la base de producción (pide escribir `produccion`).
  - `npm run produccion:revisar` (con `-- --pruebas` revisa la de pruebas): revisa que la base esté completa; solo lee.
  - `npm run copia:produccion`: copia semanal (tablas, cuentas y archivos) a `Documentos/TuFeriaLive-copias/`, fuera del repo.
  - `npm run copia:restaurar -- <carpeta> --destino produccion|pruebas [--vaciar | --solo-archivos]`.
  - `/api/despierta` + `vercel.json`: tarea diaria que evita que la base gratis se pause.

### Dónde va el código nuevo

Cada función nueva del producto (por ejemplo, los vivos de la Parte 2) sigue el mismo patrón: pantallas en `src/app/<dirección>/`, sus acciones en un `acciones.ts` al lado, lógica en `src/lib/<tema>/`, componentes en `src/components/<tema>/`, tablas en `src/db/schema.ts` + `drizzle/`, y pruebas en `tests/` o junto al archivo.

# Fase 1, Parte 5 — Arreglos antes del piloto y actualización de Next.js

> Estado: **en revisión del dueño (2026-12-18)**. Segunda pieza de la Parte 5 (ver el orden en `2026-12-17-fase-1-parte-5-presentacion-design.md`, sección 1). Rama: `fase-1-parte-5-arreglos`.

## 1. Para qué

El dueño invita a 5–10 feriantes reales en un par de semanas y quiere todo "bien armado, limpio". Estos son los detalles anotados en las revisiones que una feriante o una compradora pueden encontrarse en los primeros días, más la actualización de seguridad de Next.js. El dueño eligió los siete arreglos de abajo (2026-12-18).

**Éxito**: ninguna feriante ve un número falso, un error que no le corresponde ni datos ajenos. La app queda en una versión de Next.js sin avisos de seguridad conocidos. Cuando comparte su link por WhatsApp, se ve una tarjeta prolija de la marca.

**No es**: un rediseño, ni la imagen negra cuando Cloudflare falla, ni el aviso "otro celular tomó tu vivo" con confirmación, ni el pago que llega tarde (eso se decide con las feriantes), ni las pruebas que fallan de vez en cuando. Todo eso sigue anotado en CLAUDE.md §11.

**Sería un fracaso aunque funcione** si:
- la actualización rompe la sala, el estudio o el chat;
- ocultar columnas del vivo corta el tiempo real de la portada o de la sala;
- la tarjeta de WhatsApp muestra datos privados (alias, dirección) o "EN VIVO" cuando el vivo ya terminó.

## 2. Los siete arreglos

### 2.1 Actualizar Next.js (seguridad)

- `next` de 16.4.3 a **16.5.3** (la versión que `npm audit` da como arreglo; hoy tiene 7 avisos, todos de nivel moderado: caché, imágenes SVG, cookies en Edge).
- De paso, `npm audit fix` **sin `--force`** para las dependencias indirectas con avisos (`cross-spawn` crítico, `semver`, `minimatch`, `ts-morph`). Si alguna solo se arregla con `--force` (cambio grande), se anota y no se toca.
- `eslint-config-next` y paquetes de la misma familia, a la versión que pida Next.
- **Se considera hecho** cuando pasan las pruebas unitarias, de tipos, de estilo, el armado (`npm run build`) y las pruebas de pantalla (Playwright). Además, `npm audit --omit=dev` no muestra avisos de `next`.
- Se lee el registro de cambios de 16.5 (Context7) antes de subir, por si algo de `cacheComponents` cambió.

### 2.2 Mi puesto: un error al contar no se muestra como 0

- Hoy `resumenPuesto` (`src/lib/tiendas/datos.ts`) devuelve 0 si la consulta falla. Pasa a devolver `null` en `vendidas`, `pagosParaRevisar` y `productos`, como ya hace `seguidoras`.
- En `src/app/mi-puesto/page.tsx`, un `null` se muestra como **"—"**. Si falló alguna cuenta, debajo de las tres cajitas aparece una línea chica: **"No pudimos contar todo. Recargá la página."** La insignia amarilla de Pedidos no aparece si la cuenta falló.
- Prueba unitaria de `resumenPuesto` con una consulta que falla.

### 2.3 Cupo del tiempo real (revisión, sin cambios en la app)

Límites del plan gratis de Supabase (documentación oficial, 2026-12-18): **200 conexiones a la vez**, **100 mensajes por segundo**, **2 millones de mensajes por mes**.

Ojo: cada cambio que se manda en tiempo real cuenta **una vez por cada persona que lo recibe**. Con 50 personas mirando y 2 mensajes de chat por segundo ya son 100 por segundo. Pasado el límite, Supabase corta conexiones (se reconectan solas) y, si se abusa mucho, suspende el proyecto.

- Se anota en `docs/produccion.md`: los números, cómo ver el uso en el panel de Supabase y qué hacer si se acerca (pasar al plan Pro o mover el chat a Broadcast, que ya figura en §11).
- Se actualiza el pendiente de CLAUDE.md §11 con lo revisado.
- Para 5–10 feriantes con pocas compradoras a la vez alcanza; el riesgo aparece con un vivo de más de ~40 personas con chat muy activo.

### 2.4 Privacidad del vivo: ocultar columnas internas

Hoy cualquiera puede leer de `live_sessions`: `ended_by` (qué administrador cortó el vivo), `device_id` (el identificador del celular de la feriante), `signal_window_start` y `signal_count`.

- **Migración nueva** de seguridad: se quita el permiso de lectura general sobre `live_sessions` a `anon` y `authenticated` y se da lectura **solo de las columnas públicas**: `id, store_id, whep_url, started_at, ended_at, end_reason, last_signal_at, away_since, muted, viewers, peak_viewers`. La política "Vivos públicos" queda como está. `service_role` sigue con todo.
- `CAMPOS_VIVO` (`src/lib/vivos/tipos.ts`) y el tipo `Vivo` pierden `device_id`.
- **El aviso "otro celular"** en el estudio (`src/components/vivos/estudio-vivo.tsx`) hoy compara `fila.device_id` con el del celular cuando llega un cambio en tiempo real. Pasa a: cuando llega un cambio del vivo abierto (y no terminó), el estudio pregunta a una función nueva de la base, solo para la dueña, si el vivo sigue siendo de este celular (`vivo_es_de_este_celular(p_vivo uuid, p_device uuid) → boolean`, `SECURITY DEFINER`, con `search_path = ''`, que devuelve falso si quien pregunta no es la dueña). Si da falso, muestra "otro celular". La señal de vida sigue avisando `otro_dispositivo` como hasta ahora.
- **Riesgo a comprobar primero**: la documentación de Supabase no dice claramente si el tiempo real (`postgres_changes`) respeta los permisos por columna. El plan arranca con una prueba de integración que se suscribe como visitante y revisa dos cosas: que **siguen llegando** los cambios de `live_sessions`, y que **no traen** `device_id` ni `ended_by`. Si el tiempo real deja de mandar cambios, se usa la opción `select` de columnas en las suscripciones (supabase-js ≥ 2.109; el proyecto tiene 2.117). Si aun así manda las columnas ocultas, se para y se consulta al dueño antes de seguir.
- Pruebas de integración: un visitante no puede leer `device_id`, `ended_by`, `signal_count` ni `signal_window_start`; sí las columnas públicas. La función nueva da verdadero a la dueña con el celular correcto, falso con otro celular y falso a otra persona.

### 2.5 Invitación: reintento después de un corte

Si la respuesta de "Abrir mi puesto" se pierde (corte de señal) y la feriante vuelve a tocar el botón, hoy ve "Esta invitación ya se usó." aunque su tienda se creó.

- En `abrirPuesto` (`src/app/invitacion/[token]/acciones.ts`), si la base responde `invitacion_usada` o `ya_tiene_tienda`, se busca si **la persona que pregunta** ya tiene tienda (`obtenerMiTienda`). Si la tiene, se devuelve `{ ok: true, storeId }` como si hubiera salido bien, y el formulario sigue al paso siguiente del recorrido.
- Si la invitación la usó otra persona, el mensaje sigue igual.
- Prueba: la feriante canjea, vuelve a llamar a `abrirPuesto` con el mismo token y recibe `ok: true` con el mismo `storeId`. Otra persona con el mismo token sigue viendo "ya se usó".

### 2.6 Pedidos: de qué vivo es cada pago y qué se cobró

En `src/components/codigos/pedidos-vivo.tsx`:

- En **"Pagos para revisar"**, cada pedido muestra una línea chica con su vivo: **"Vivo del 12/12 19:30"** (con `formatFechaTucuman`, lo mismo que los títulos de cada vivo). Si no se sabe el vivo, la línea no aparece.
- El resumen de cada vivo deja de sumar todo junto y separa:
  ```
  Vivo del 12/12 19:30
  5 prendas · 3 compradoras
  $24.000 cobrado · $8.000 por cobrar
  ```
  - **Cobrado**: pedidos `pagado`.
  - **Por cobrar**: `por_pagar`, `pago_informado` y `en_revision`.
  - Vencidos y anulados no cuentan, como hoy.
  - Si una de las dos partes es $0, se muestra igual ("$0 por cobrar"), para que la cuenta se lea siempre igual.
- La suma se saca a una función pura en `src/lib/codigos/` con su prueba unitaria.

### 2.7 Vista previa en WhatsApp: tarjeta de la marca

El dueño eligió una **tarjeta armada con la marca** (2026-12-18), en vez de usar la foto tal cual.

- **Dónde**:
  - `/@usuario` (el puesto) y `/@usuario/vivo` (el link de "Avisar por WhatsApp"): la tarjeta del puesto.
  - `/@usuario/p/[id]` (una prenda): la tarjeta lleva la foto de esa prenda.
  - El Inicio y el resto: una tarjeta general con el logo y el eslogan.
- **Cómo se arma**: con la imagen que genera Next (`ImageResponse` de `next/og`, archivos `opengraph-image.tsx` junto a cada página), de **1200 × 630**. Se acompaña con `title` y `description` por página (`generateMetadata`).
- **Qué lleva la tarjeta del puesto**:
  - fondo berenjena (`#1E0820`) con el toldo de rayas lapacho y limón arriba;
  - la foto del puesto (perfil o, si no hay, la inicial en limón como en Mi puesto);
  - el nombre del puesto grande y `@usuario`;
  - el logo Visor TFL y "Tu Feria Live".
  - La de la prenda suma la foto de la prenda grande, su nombre y su precio, si tiene.
- **Qué NO lleva**: "EN VIVO" (WhatsApp guarda la vista previa un tiempo y quedaría vieja), alias, titular, dirección ni nada de `store_private_info`. Solo datos que ya son públicos.
- **Texto**:
  - Puesto: título "{Nombre} en Tu Feria Live" y la descripción del puesto o, si no tiene, "Mirá sus productos y sus vivos."
  - Vivo: "Vivo de {Nombre} · Tu Feria Live" y "Entrá a ver el vivo y comprá con un código."
- **Dirección completa**: se agrega `metadataBase` en `src/app/layout.tsx` con la dirección del sitio. En producción es `https://tuferialive.vercel.app`; en las vistas previas de Vercel, la de esa vista previa (variables `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`). Así WhatsApp recibe direcciones completas de la imagen.
- **Letra**: Bricolage Grotesque (la de la app), cargada como archivo para `ImageResponse`.
- **Si un puesto no existe o falla la lectura**: la tarjeta general, nunca un error.
- **Pruebas**:
  - Playwright: pide `/@usuario`, `/@usuario/vivo` y una prenda, y revisa que el HTML tenga `og:image` con dirección completa y `og:title` correcto.
  - Playwright: pide la imagen y revisa que responde 200 con `image/png`.
  - Prueba unitaria de la función que arma los textos.
  - La prueba de claves (`tests/e2e/claves.spec.ts`) sigue pasando.

## 3. Restricciones

- Todo en español rioplatense, con voseo.
- Ninguna clave en el chat ni en el repo; nada de `NEXT_PUBLIC_` para claves de servidor.
- Las migraciones nuevas se agregan con número siguiente (0030 en adelante); nunca se edita una ya aplicada. Después de unir, el dueño corre `npm run db:migrate:produccion` y hace una copia (`npm run copia:produccion`), como dice `docs/produccion.md`.
- Montos en centavos enteros; fechas mostradas en `America/Argentina/Tucuman`.
- Se consulta Context7 antes de usar `ImageResponse`, `generateMetadata`/`metadataBase`, la opción `select` del tiempo real o cualquier cambio de Next 16.5.
- Con `cacheComponents`, no se usa `export const dynamic` ni otras opciones de segmento que no son compatibles.

## 4. Enfoques considerados

- **Vista previa (2.7)**: (A) tarjeta armada con la marca, o (B) usar tal cual la foto de portada o de perfil. **Elegida la A** por el dueño: se ve prolija aunque la feriante no haya subido portada o la foto sea oscura. Cuesta un poco más de trabajo.
- **Privacidad (2.4)**: (a) permisos por columna en la base, o (b) una vista pública aparte y cambiar todas las lecturas. Se eligió **(a)**, que toca menos código. La (b) queda de respaldo si el tiempo real no se lleva bien con los permisos por columna.
- **Invitación (2.5)**: arreglarlo en la acción del servidor o en la función de la base. Se eligió **la acción**: es más simple, no toca una función de seguridad ya probada y alcanza para el caso real.
- **Next.js (2.1)**: subir solo el último arreglo de 16.4 (16.4.6) o pasar a 16.5.3. Se eligió **16.5.3** porque es la que `npm audit` indica como arreglo de los avisos.

## 5. Decisiones tomadas al revisar el diseño (criterio de Claude; el dueño puede corregirlas)

- **2.4, si el tiempo real no se lleva con los permisos por columna**: primero se prueba la opción `select` en **todas** las suscripciones a `live_sessions` (portada, sala y estudio). Si el tiempo real sigue sin mandar cambios, o los manda con las columnas ocultas, se pasa al respaldo (b): una vista pública con las columnas públicas, y las lecturas y suscripciones del navegador pasan a la vista. Solo se para a consultar al dueño si ninguna de las dos mantiene el tiempo real andando sin las columnas ocultas.
- **2.4, la dueña tampoco lee `device_id` directo**: es a propósito. La función `vivo_es_de_este_celular` es el único camino. Se consulta solo cuando llega un cambio del vivo abierto (más o menos uno cada 20 s, por la señal de vida), lo cual es poco. No hace falta espaciarla.
- **2.4, `whep_url` sigue pública**: es la dirección para **mirar** (WHEP), no la credencial para transmitir (WHIP, que vive en `store_streams` y solo la lee el servidor). Ninguna otra columna de las públicas es sensible. Se ajustan `src/db/schema.ts` (sin cambios de columnas), los tipos y las pruebas que leían `device_id` como visitante.
- **2.1, si 16.5.3 rompe algo**: se arregla lo que rompe. No se vuelve a 16.4.x, porque no cubre los avisos. Las pruebas de pantalla que CLAUDE.md anota como inestables cuentan como aprobadas si pasan al repetirlas solas. Cualquier otra falla tiene que salir verde a la primera.
- **2.7, letra**: hoy la app la carga con `next/font/google`, que no sirve para `ImageResponse`. Se baja el archivo de Bricolage Grotesque (licencia OFL, se puede incluir en el repo) a `src/app/fonts/` o similar, solo en los pesos que use la tarjeta.
- **2.7, fotos**: las fotos del puesto y de las prendas están en el bucket público `tienda-fotos`. `ImageResponse` las pide por su dirección pública, en el tamaño chico o grande que ya existe. Una prenda con `visible = false`, un puesto inexistente, una foto que no carga o un error dan la tarjeta general. La tarjeta tiene un tiempo máximo y nunca da error a WhatsApp.
- **2.7, `metadataBase` sin Vercel**: en la computadora y en Playwright se usa `http://localhost:3000`. La prueba solo exige que `og:image` empiece con `http://` o `https://`.
- **2.6, de qué vivo es cada pago**: `usePedidosPuesto` ya trae los vivos con su `started_at`, así que no hace falta una consulta nueva.
- **2.5, el reintento**: se devuelve `ok: true` solo con una tienda **de quien pregunta**. Si alguien que ya tiene puesto abre otra invitación sin usar, la base responde `ya_tiene_tienda`, la invitación no se gasta y la persona va a su propio puesto. No hace daño, y es lo mismo que ya muestra la página de la invitación ("Ya tenés tu puesto").

## 6. Lo que queda a criterio de quien lo construye

- El diseño fino de la tarjeta (tamaños, posición del toldo, recorte de la foto), dentro del estilo Vidriera.
- El orden de las tareas, salvo que la prueba del tiempo real (2.4) va antes de cambiar permisos.
- Los textos exactos de las pruebas.

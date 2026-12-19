# Arreglos antes del piloto y actualización de Next.js — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar la app lista para el piloto: Next.js sin avisos de seguridad, sin números falsos ni datos ajenos a la vista, invitaciones que aguantan un corte, Pedidos con cuentas claras y una tarjeta de la marca al compartir links por WhatsApp.

**Architecture:** Siete arreglos independientes en la rama `fase-1-parte-5-arreglos`. La privacidad del vivo usa permisos por columna en PostgreSQL más una función solo para la dueña. La tarjeta de WhatsApp usa archivos `opengraph-image.tsx` de Next (`ImageResponse`) junto a cada página pública.

**Tech Stack:** Next.js 16 (App Router, `cacheComponents`), TypeScript estricto, Supabase (Postgres, Realtime, Storage), Drizzle, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-18-fase-1-parte-5-arreglos-design.md` (leerlo entero, incluida la sección 5 "Decisiones tomadas al revisar el diseño").

## Global Constraints

- Toda la interfaz y los mensajes en español rioplatense con voseo.
- Ninguna clave en el chat ni en el repo; nunca leer ni imprimir `.env.local` ni `.env.produccion.local`; filtrar cualquier salida que pueda mostrar `DATABASE_URL` con `sed -E 's#postgres(ql)?://[^ ]+#postgresql://[OCULTO]#g'`.
- Claves de servidor nunca con `NEXT_PUBLIC_`; los archivos que las leen llevan `import "server-only"`.
- Migraciones nuevas con número siguiente (la última aplicada es `0029_free_randall`); las de permisos se crean con `npx drizzle-kit generate --custom --name=seguridad_<tema>` y se aplican con `npm run db:migrate` (base de pruebas). Nunca editar una ya aplicada.
- Montos en centavos enteros; fechas mostradas con `formatFechaTucuman` (zona `America/Argentina/Tucuman`).
- Con `cacheComponents` no se usa `export const dynamic` ni otras opciones de segmento incompatibles.
- Consultar Context7 antes de usar `ImageResponse`, `generateMetadata`/`metadataBase`, la opción `select` de `postgres_changes` o cualquier API cambiada en Next 16.5.
- Vitest corre desde **PowerShell**: `npx vitest run <ruta>` (unitarias) y `npx vitest run --config vitest.integracion.config.mts <ruta>` (integración, contra la base de pruebas). En PowerShell, `npm run x -- --flag` pierde el `--`.
- Playwright: `npx playwright test <archivo>`. Las pruebas que CLAUDE.md §11 anota como inestables (`chat-estudio.spec.ts`, `mis-compras.spec.ts` "sin sesión", `sala-vivo.spec.ts` "cuenta como mirando") cuentan si pasan al repetirlas solas; cualquier otra falla debe salir verde a la primera.
- Commits chicos en español, terminados con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Un visitante sin sesión que mira la portada o la sala después de ocultar columnas: los vivos tienen que seguir apareciendo y actualizándose en tiempo real (prueba en Task 3, paso 1).
2. La feriante con el estudio abierto cuando otro celular toma su vivo: tiene que ver "otro celular" igual que antes (prueba de la función en Task 3; la prueba de pantalla `estudio-vivo.spec.ts` existente tiene que seguir pasando).
3. Un vivo cuyos pedidos están todos vencidos o anulados: el resumen no se muestra con números raros (`$0 cobrado · $0 por cobrar` solo si hay prendas vigentes; si no hay vigentes, el grupo sigue la regla actual) (prueba en Task 5).
4. Un link de WhatsApp de un puesto que no existe, de una prenda oculta (`visible = false`) o con foto que no carga: tarjeta general, respuesta 200 con imagen, nunca un error (pruebas en Task 6).
5. La feriante que reintenta "Abrir mi puesto" después de un corte vs. otra persona con la misma invitación ya usada (prueba en Task 4).

---

### Task 1: Actualizar Next.js a 16.5.3 y las dependencias con avisos

**Files:**
- Modify: `package.json`, `package-lock.json`
- Modify: lo que rompa la actualización (si algo rompe)

**Interfaces:**
- Consumes: nada.
- Produces: Next 16.5.3 para el resto de las tareas.

- [ ] **Step 1:** Leer en Context7 las notas de la versión 16.5 de Next.js (cambios en `cacheComponents`, metadatos, `next/og`). Anotar en el informe lo que afecte al proyecto.
- [ ] **Step 2:** `npm install next@16.5.3 eslint-config-next@16.5.3` (si `eslint-config-next` no existe en esa versión, usar la más cercana que pida Next). Después, `npm audit fix` **sin** `--force`.
- [ ] **Step 3:** Verificar: `npm audit --omit=dev` no lista `next`. Los avisos que solo se arreglen con `--force` se anotan en el informe y no se tocan.
- [ ] **Step 4:** Correr `npm run lint`, `npm run typecheck`, `npx vitest run`, `npm run build`. Todo verde. Si algo rompe, arreglarlo (no volver a 16.4.x).
- [ ] **Step 5:** Correr `npx playwright test`. Todo verde, con la regla de las inestables de Global Constraints.
- [ ] **Step 6:** Commit: `Next.js 16.5.3 y dependencias sin avisos de seguridad`.

### Task 2: Mi puesto — una cuenta que falla no se muestra como 0

**Files:**
- Modify: `src/lib/tiendas/datos.ts` (`resumenPuesto`, tipo `ResumenPuesto`)
- Modify: `src/app/mi-puesto/page.tsx` (cajitas del resumen e insignia de Pedidos)
- Test: `src/lib/tiendas/resumen-puesto.test.ts` (nuevo, unitario con un cliente falso)

**Interfaces:**
- Produces: `ResumenPuesto = { seguidoras: number | null; vendidas: number | null; pagosParaRevisar: number | null; productos: number | null }`.

- [ ] **Step 1: Prueba que falla.** Con un cliente falso cuyo `from(...).select(...)` encadenado resuelve `{ count: null, error: new Error("x") }` para `orders` y `{ count: 3, error: null }` para `products`, y `rpc` resuelve `{ data: 2, error: null }`:
  ```ts
  it("una cuenta que falla queda en null, no en 0", async () => {
    const r = await resumenPuesto(clienteFalso, "tienda-1");
    expect(r).toEqual({ seguidoras: 2, vendidas: null, pagosParaRevisar: null, productos: 3 });
  });
  ```
- [ ] **Step 2:** `npx vitest run src/lib/tiendas/resumen-puesto.test.ts` → FALLA (devuelve 0).
- [ ] **Step 3:** En `resumenPuesto`, `contar` devuelve `null` si hay error.
- [ ] **Step 4:** En `page.tsx`: un `null` se muestra como `—`. La caja "para revisar" solo se pinta de limón si el número es `> 0`. La insignia de Pedidos solo aparece si `pagosParaRevisar` es un número `> 0`. Si alguna de las tres es `null`, debajo de la grilla va `<p role="status" className="text-xs text-muted-foreground">No pudimos contar todo. Recargá la página.</p>`.
- [ ] **Step 5:** Correr la prueba nueva y `npx vitest run --config vitest.integracion.config.mts tests/integracion/resumen-puesto.test.ts` → PASAN. `npm run typecheck` verde.
- [ ] **Step 6:** Commit: `Mi puesto: si falla una cuenta muestra «—» y un aviso, no un 0`.

### Task 3: Privacidad del vivo — ocultar columnas internas de `live_sessions`

**Files:**
- Create: `drizzle/0030_seguridad_columnas_vivo.sql` (con `npx drizzle-kit generate --custom --name=seguridad_columnas_vivo`)
- Create: `tests/integracion/columnas-vivo.test.ts`
- Modify: `src/lib/vivos/tipos.ts` (`Vivo`, `CAMPOS_VIVO`)
- Modify: `src/components/vivos/estudio-vivo.tsx` (`alCambiarVivo`)
- Modify (solo si el paso 1 lo exige): suscripciones de `src/components/vivos/vivos-ahora.tsx`, `src/components/vivos/use-sala-vivo.ts`, `src/components/vivos/estudio-vivo.tsx`
- Modify: pruebas existentes que lean `device_id` con un cliente que no sea `clienteAdmin()` (si las hay)

**Interfaces:**
- Produces: función SQL `public.vivo_es_de_este_celular(p_vivo uuid, p_device uuid) RETURNS boolean` (`SECURITY DEFINER`, `SET search_path = ''`, `STABLE`); `true` solo si quien llama es la dueña de la tienda del vivo y `device_id = p_device`; `false` en cualquier otro caso (incluido vivo inexistente). `REVOKE ... FROM PUBLIC`; `GRANT EXECUTE ... TO authenticated`.
- Produces: `CAMPOS_VIVO = "id, store_id, whep_url, started_at, ended_at, end_reason, last_signal_at, away_since, muted, viewers, peak_viewers"` y `Vivo` sin `device_id`.

- [ ] **Step 1: Prueba de tiempo real (va primero).** En `tests/integracion/columnas-vivo.test.ts`, con el patrón de `tests/integracion/chat.test.ts` ("tiempo real"): un `clienteAnonimo()` se suscribe a `postgres_changes` `UPDATE` de `live_sessions` filtrado por el vivo de una tienda de prueba; la dueña llama a la RPC `senal_vivo` (como `src/app/mi-puesto/vivo/senal/route.ts`) para provocar un cambio. Aserciones:
  ```ts
  expect(recibido).toBeDefined();                 // el cambio llega
  expect(recibido).not.toHaveProperty("device_id");
  expect(recibido).not.toHaveProperty("ended_by");
  expect(recibido).not.toHaveProperty("signal_count");
  expect(recibido).not.toHaveProperty("signal_window_start");
  expect(recibido).toHaveProperty("last_signal_at");
  ```
  Más pruebas en el mismo archivo:
  - un visitante (`clienteAnonimo()`) y una compradora con sesión: `select("device_id")`, `select("ended_by")`, `select("signal_count")` y `select("signal_window_start")` dan error; `select(CAMPOS_VIVO)` funciona.
  - `vivo_es_de_este_celular`: la dueña con el celular con que abrió → `true`; la dueña con otro UUID → `false`; otra persona con el UUID correcto → `false`.
- [ ] **Step 2:** Correr la prueba → FALLA (hoy llegan todas las columnas y la función no existe).
- [ ] **Step 3: Migración.** En `0030_seguridad_columnas_vivo.sql`: `REVOKE SELECT ON public.live_sessions FROM anon, authenticated;` y `GRANT SELECT (id, store_id, whep_url, started_at, ended_at, end_reason, last_signal_at, away_since, muted, viewers, peak_viewers) ON public.live_sessions TO anon, authenticated;`. La política "Vivos públicos" no se toca. Más la función de Interfaces. Aplicar con `npm run db:migrate` (filtrar la salida).
- [ ] **Step 4:** Correr la prueba.
  - Si pasa todo → seguir.
  - Si el cambio **no llega** o llega **con** columnas ocultas: probar la opción `select` de columnas en la suscripción (Context7; supabase-js ≥ 2.109) y, si funciona, ponerla en las tres suscripciones a `live_sessions` (portada, sala, estudio).
  - Si tampoco: respaldo (b) del spec §5 (una vista pública con las columnas de `CAMPOS_VIVO` y lecturas/suscripciones del navegador a la vista), en otra migración. Si ninguna mantiene el tiempo real sin las columnas ocultas, **parar y reportar BLOCKED**.
- [ ] **Step 5:** Quitar `device_id` de `Vivo` y `CAMPOS_VIVO`. En `estudio-vivo.tsx`, `alCambiarVivo`: si `fila.ended_at` → igual que hoy; si no, llamar `supabase.rpc("vivo_es_de_este_celular", { p_vivo: fila.id, p_device: dispositivo })` y, solo si responde `data === false` sin error, `terminarCon({ tipo: "otro-celular" })`. Un error de red no corta el vivo (lo sigue cubriendo la señal con `otro_dispositivo`).
- [ ] **Step 6:** Arreglar lo que `npm run typecheck` marque por `device_id`. Correr `tests/integracion/columnas-vivo.test.ts`, `tests/integracion/vivos.test.ts` y `tests/integracion/transmision-puesto.test.ts` → PASAN. Correr `npx playwright test estudio-vivo.spec.ts sala-vivo.spec.ts inicio.spec.ts mala-senal.spec.ts` → PASAN.
- [ ] **Step 7:** Commit: `Vivo: la base deja de mostrar quién lo cortó, el celular y los contadores de señales`.

### Task 4: Invitación — reintentar después de un corte lleva al puesto

**Files:**
- Create: `src/lib/tiendas/invitacion.ts`
- Modify: `src/app/invitacion/[token]/acciones.ts`
- Test: `tests/integracion/invitacion-reintento.test.ts`

**Interfaces:**
- Produces: `canjearInvitacion(supabase: SupabaseClient, datos: { token: string; handle: string; name: string; category: string; zone: string }): Promise<{ ok: true; storeId: string } | { ok: false; codigo: string }>`. Llama a la RPC `canjear_invitacion`. Si la RPC da error `invitacion_usada` o `ya_tiene_tienda`, busca la tienda de quien llama (`obtenerUsuarioId` + `obtenerMiTienda`); si existe, devuelve `{ ok: true, storeId: tienda.id }`. Cualquier otro error: `{ ok: false, codigo: error.message }`.
- `abrirPuesto` sigue validando igual y traduce `codigo` con `MENSAJES` y el caso `handle_tomado` como hoy.

- [ ] **Step 1: Prueba que falla** (con `crearUsuarioPrueba`, `hacerAdmin`, `crearInvitacionPrueba` de `tests/helpers/`):
  ```ts
  it("la misma feriante reintenta y recibe su puesto", async () => {
    const primero = await canjearInvitacion(feriante.cliente, datos);
    const segundo = await canjearInvitacion(feriante.cliente, datos);
    expect(primero.ok && segundo.ok && segundo.storeId === primero.storeId).toBe(true);
  });
  it("otra persona con la invitación ya usada sigue viendo que se usó", async () => {
    expect(await canjearInvitacion(otra.cliente, { ...datos, handle: handleAleatorio() }))
      .toEqual({ ok: false, codigo: "invitacion_usada" });
  });
  ```
- [ ] **Step 2:** Correr → FALLA (no existe `canjearInvitacion`).
- [ ] **Step 3:** Implementar `canjearInvitacion` y hacer que `abrirPuesto` la use.
- [ ] **Step 4:** Correr la prueba nueva → PASA. `npx playwright test abrir-puesto.spec.ts` → PASA.
- [ ] **Step 5:** Commit: `Invitación: si se cortó la conexión al abrir el puesto, el reintento lleva al puesto`.

### Task 5: Pedidos — de qué vivo es cada pago y cobrado / por cobrar

**Files:**
- Create: `src/lib/codigos/resumen-vivo.ts`
- Test: `src/lib/codigos/resumen-vivo.test.ts`
- Modify: `src/components/codigos/pedidos-vivo.tsx`
- Modify (si hace falta un caso nuevo): `tests/e2e/pedidos-feriante.spec.ts`

**Interfaces:**
- Produces: `resumirVivo(pedidos: Pedido[]): { prendas: number; compradoras: number; cobradoCents: number; porCobrarCents: number }`. `Pedido` de `src/lib/codigos/tipos.ts`. Vigentes = todo menos `vencido` y `anulado`. Cobrado = `pagado`. Por cobrar = `por_pagar`, `pago_informado`, `en_revision`.

- [ ] **Step 1: Prueba que falla:**
  ```ts
  it("separa lo cobrado de lo que falta cobrar y no cuenta vencidos ni anulados", () => {
    const r = resumirVivo([
      pedido({ buyer_id: "a", status: "pagado", total_cents: 1_600_000 }),
      pedido({ buyer_id: "a", status: "pagado", total_cents: 800_000 }),
      pedido({ buyer_id: "b", status: "pago_informado", total_cents: 500_000 }),
      pedido({ buyer_id: "c", status: "por_pagar", total_cents: 300_000 }),
      pedido({ buyer_id: "d", status: "vencido", total_cents: 999_900 }),
      pedido({ buyer_id: "e", status: "anulado", total_cents: 999_900 }),
    ]);
    expect(r).toEqual({ prendas: 4, compradoras: 3, cobradoCents: 2_400_000, porCobrarCents: 800_000 });
  });
  it("sin pedidos vigentes da todo en cero", () => {
    expect(resumirVivo([pedido({ status: "vencido" })])).toEqual({ prendas: 0, compradoras: 0, cobradoCents: 0, porCobrarCents: 0 });
  });
  ```
- [ ] **Step 2:** Correr → FALLA.
- [ ] **Step 3:** Implementar `resumirVivo`.
- [ ] **Step 4:** En `pedidos-vivo.tsx`:
  - el resumen de cada vivo usa `resumirVivo` y muestra dos líneas: `{prendas} prenda(s) · {compradoras} compradora(s)` y `<b>{formatARS(cobradoCents)}</b> cobrado · <b>{formatARS(porCobrarCents)}</b> por cobrar`;
  - en "Pagos para revisar", `Compradoras`/`FilaPedido` reciben `vivos` y cada fila muestra una línea chica `Vivo del {formatFechaTucuman(started_at)}` cuando el vivo se conoce (y nada si no).
- [ ] **Step 5:** Correr la prueba unitaria y `npx playwright test pedidos-feriante.spec.ts` → PASAN (ajustar en la prueba de pantalla el texto del total viejo, si lo revisaba, y agregar una aserción de "cobrado" y de "Vivo del" en la sección de pagos para revisar).
- [ ] **Step 6:** Commit: `Pedidos: cada pago para revisar dice su vivo y el resumen separa cobrado de por cobrar`.

### Task 6: Tarjeta de la marca para WhatsApp

**Files:**
- Create: `src/app/fonts/` con los archivos `.ttf` de Bricolage Grotesque (OFL; solo los pesos que use la tarjeta, por ejemplo 800 y 600) y su `OFL.txt`
- Create: `src/lib/marca/tarjeta.tsx` (piezas compartidas de la tarjeta para `ImageResponse`: fondo, toldo, logo, carga de letra)
- Create: `src/lib/marca/textos-tarjeta.ts` + `src/lib/marca/textos-tarjeta.test.ts`
- Create: `src/app/opengraph-image.tsx` (tarjeta general)
- Create: `src/app/tienda/[handle]/opengraph-image.tsx`, `src/app/tienda/[handle]/vivo/opengraph-image.tsx`, `src/app/tienda/[handle]/p/[id]/opengraph-image.tsx`
- Modify: `src/app/layout.tsx` (`metadataBase`)
- Modify: `src/app/tienda/[handle]/page.tsx`, `src/app/tienda/[handle]/vivo/page.tsx`, `src/app/tienda/[handle]/p/[id]/page.tsx` (`generateMetadata` con título y descripción)
- Test: `tests/e2e/vista-previa.spec.ts`

**Interfaces:**
- Produces: `textosTarjeta(tipo: "puesto" | "vivo" | "prenda", datos: { nombre: string; descripcion?: string | null; prenda?: string }): { title: string; description: string }`.
  - puesto → `{ title: "{nombre} en Tu Feria Live", description: descripcion || "Mirá sus productos y sus vivos." }`
  - vivo → `{ title: "Vivo de {nombre} · Tu Feria Live", description: "Entrá a ver el vivo y comprá con un código." }`
  - prenda → `{ title: "{prenda} · {nombre} en Tu Feria Live", description: "Mirá esta prenda en el puesto de {nombre}." }`
- Produces: `urlSitio(): string` en `src/lib/marca/tarjeta.tsx` (o un archivo aparte sin JSX): `https://${VERCEL_PROJECT_PRODUCTION_URL}` en producción (`VERCEL_ENV === "production"`), `https://${VERCEL_URL}` en vistas previas, `http://localhost:3000` si no hay ninguna.

- [ ] **Step 1: Prueba unitaria que falla** de `textosTarjeta` con los tres casos de arriba, más puesto sin descripción (`null`) → `"Mirá sus productos y sus vivos."`.
- [ ] **Step 2: Prueba de pantalla que falla** en `tests/e2e/vista-previa.spec.ts` (tienda de prueba con un producto, como `tienda-publica.spec.ts`):
  - `/@{handle}`: `meta[property="og:title"]` = `"{nombre} en Tu Feria Live"`; `meta[property="og:image"]` empieza con `http://` o `https://`.
  - `/@{handle}/vivo` y `/@{handle}/p/{id}`: `og:title` según `textosTarjeta`; `og:image` con dirección completa.
  - Pedir la URL de `og:image` de cada una con `request.get`: status 200 y `content-type` `image/png`.
  - `/@no-existe-{aleatorio}`: la imagen responde 200 `image/png` (tarjeta general).
  - Una prenda con `visible = false`: su imagen responde 200 `image/png` (tarjeta general).
  - El HTML de `/@{handle}` no contiene el alias ni el titular de la tienda de prueba.
- [ ] **Step 3:** Correr ambas → FALLAN.
- [ ] **Step 4:** Leer en Context7 `ImageResponse`/`opengraph-image` y `metadataBase` para Next 16.5 (y cómo conviven con `cacheComponents`). Implementar:
  - `metadataBase: new URL(urlSitio())` en el layout;
  - `textosTarjeta` y `generateMetadata` en las tres páginas (la de vivo reemplaza su título actual por el de `textosTarjeta`);
  - las cuatro `opengraph-image.tsx`, de 1200 × 630, `contentType = "image/png"`, con el estilo del spec §2.7: fondo `#1E0820`, toldo de rayas lapacho `#B0135F` y limón `#F5D90A` arriba, foto del puesto redondeada (o la inicial en limón sobre `#4A1550`), nombre grande en `#F8EFF4`, `@usuario` en `#CDB5C8`, logo Visor TFL y "Tu Feria Live". La de prenda suma la foto grande de la prenda, su nombre y su precio (`formatARS`). Nada de "EN VIVO" ni datos de `store_private_info`.
  - Fotos con `urlFoto(path, "chica" | "grande")` de `src/lib/fotos/rutas.ts`. Cualquier error o puesto/prenda que no existe u oculta → tarjeta general. La lectura de datos usa el cliente público (`createClient` de `@/lib/supabase/server`), nunca la clave secreta.
- [ ] **Step 5:** Correr ambas pruebas → PASAN. Correr `npx playwright test claves.spec.ts tienda-publica.spec.ts` → PASAN. `npm run build` verde.
- [ ] **Step 6:** Abrir las cuatro imágenes en el navegador (servidor local) y mirarlas: nada se sale del borde ni se encima; el nombre largo (30+ letras) se corta o achica sin romper. Guardar las capturas en el scratchpad y mencionarlas en el informe.
- [ ] **Step 7:** Commit: `Vista previa en WhatsApp: tarjeta de la marca para el puesto, el vivo y cada prenda`.

### Task 7: Documentación — cupo del tiempo real y estado del proyecto

**Files:**
- Modify: `docs/produccion.md`
- Modify: `CLAUDE.md`

- [ ] **Step 1:** En `docs/produccion.md`, sección nueva "Límites del tiempo real (plan gratis)" con los números del spec §2.3 (200 conexiones a la vez, 100 mensajes por segundo, 2 millones por mes), la aclaración de que cada cambio cuenta una vez por cada persona que lo recibe (ejemplo: 50 personas × 2 mensajes por segundo = 100), dónde mirar el uso en el panel de Supabase (Reports → Realtime) y qué hacer si se acerca (plan Pro o pasar el chat a Broadcast).
- [ ] **Step 2:** En `CLAUDE.md`:
  - §8: "hasta la 0029" → la última migración nueva, con una línea sobre `vivo_es_de_este_celular` y las columnas ocultas de `live_sessions`;
  - §11: quitar los pendientes resueltos (Next.js 16.4.3, error al contar pedidos en Mi puesto, "Si se pierde la respuesta al abrir el puesto…", vista previa por WhatsApp, columnas públicas de `live_sessions`, pagos para revisar sin vivo y total que suma lo que falta pagar) y actualizar el del cupo del chat con lo revisado;
  - §10: una línea de estado (2026-12-18) con lo hecho en esta rama.
- [ ] **Step 3:** Commit: `Docs: límites del tiempo real y estado después de los arreglos antes del piloto`.

## Al terminar (con el dueño, no lo hace un subagente)

- Revisión final de toda la rama; PR a `main` con link para el dueño (no hay `gh`); esperar CI verde por la API pública de GitHub.
- Después de que el dueño une el PR: el dueño corre `npm run db:migrate:produccion` (desde Git Bash) y `npm run copia:produccion`, y prueba en el celular: Mi puesto, Pedidos, un vivo con "otro celular", y compartir su link por WhatsApp.

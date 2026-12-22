# Privacidad y términos — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar `/privacidad` y `/terminos`, enlazarlas desde la app y hacer que la feriante acepte los términos al abrir su puesto, guardando cuándo y qué versión.

**Architecture:** Dos páginas estáticas de Next (App Router) con el texto en JSX. Una constante de versión en `src/lib/legal/version.ts`. Un componente de aviso compartido en `src/components/legal/`. La aceptación se guarda dentro de la función de la base `canjear_invitacion`, en dos columnas nuevas de `store_private_info` (solo la dueña las lee), y un trigger impide cambiarlas después.

**Tech Stack:** Next.js 16 (App Router, `cacheComponents`), TypeScript estricto, Tailwind, Supabase (PostgreSQL + RLS), Drizzle, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-21-fase-1-parte-5-privacidad-terminos-design.md`

## Global Constraints

- **Textos:**
  - español rioplatense con voseo, oraciones cortas, títulos en forma de pregunta, pensados para personas mayores;
  - responsable "Augusto German Valoy", contacto "tuferialive@gmail.com";
  - versión `"2026-12-21"`, que se muestra como "Última actualización: 21 de diciembre de 2026".
- **Reglas de negocio:**
  - edad mínima 18, sin ninguna validación en la app;
  - lista de prohibidos: armas y municiones, drogas, medicamentos, alcohol y tabaco, animales vivos, productos robados, contenido para adultos y cualquier cosa ilegal en Argentina;
  - marcas: se puede mostrar y vender productos parecidos, pero no usar el nombre de la marca (ni en el producto, ni en la descripción, ni en el código);
  - borrado de cuenta por email, respuesta en hasta 10 días hábiles; jurisdicción: tribunales de la provincia de Tucumán.
- **Copias exactas:**
  - casilla: "Leí y acepto los Términos y la Política de privacidad";
  - error: "Para abrir tu puesto tenés que aceptar los términos.";
  - aviso bajo el botón: "Al entrar aceptás los Términos y la Política de privacidad";
  - pie: "Privacidad · Términos · Contacto".
- **Base de datos:**
  - columnas `store_private_info.terms_accepted_at` (timestamptz, nula) y `terms_version` (text, nula);
  - nunca editar una migración ya aplicada (la 0003): todo va en migraciones nuevas;
  - RLS y permisos explícitos en la migración de seguridad.
- **Estilo:** la app es siempre oscura (Vidriera); la columna es `max-w-md`, como el Inicio.
- **Comandos:**
  - Vitest: `npx vitest run <archivo>`;
  - integración: `npx vitest run --config vitest.integracion.config.mts <archivo>`;
  - Playwright: `npx playwright test <archivo> --reporter=line`;
  - migraciones: `npm run db:generate` + `npx drizzle-kit generate --custom --name=seguridad_terminos` + `npm run db:migrate` (base de pruebas).
- **Commits:** en español y terminan con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Producción:** primero `npm run db:migrate:produccion` y después unir el PR. El código nuevo llama a la función de 6 parámetros. La de 5 se borra, así que entre las dos cosas el canje de invitaciones viejo falla unos minutos. Es aceptable porque todavía no hay invitaciones del piloto en curso.

## Review Focus

1. **La función vieja de 5 parámetros tiene que dejar de existir.** Si quedara, alguien podría abrir un puesto sin aceptar los términos. Prueba en la Tarea 1: llamar con 5 parámetros da error.
2. **La dueña no puede reescribir su aceptación** (un UPDATE propio a `terms_version` o a `terms_accepted_at` no cambia nada), pero sí puede seguir editando su alias. Prueba en la Tarea 1.
3. **Si la feriante se olvida de tildar, no pierde lo que escribió.** Los campos siguen llenos después del error. Prueba en la Tarea 4.
4. **Los links de la casilla abren en otra pestaña** (`target="_blank"` y `rel="noopener noreferrer"`), para no salir del formulario. Prueba en la Tarea 4.
5. **El pie del Inicio tiene que verse en el celular** y no quedar tapado por la barra de navegación de abajo. Prueba en la Tarea 3, con viewport de celular y scroll hasta el final.

---

### Task 1: La base guarda la aceptación de los términos

**Files:**
- Modify: `src/db/schema.ts` (tabla `storePrivateInfo`)
- Create: `drizzle/0033_*.sql` (generada) y `drizzle/0034_seguridad_terminos.sql` (custom)
- Modify: `src/lib/tiendas/invitacion.ts`, `src/app/invitacion/[token]/acciones.ts`
- Create: `src/lib/legal/version.ts`
- Test: `tests/integracion/tiendas.test.ts`

**Interfaces:**
- Produces:
  - función SQL `public.canjear_invitacion(p_token text, p_handle text, p_name text, p_category text, p_zone text, p_terms_version text) RETURNS uuid`;
  - `canjearInvitacion(supabase, datos: { token; handle; name; category; zone; termsVersion: string })`, que devuelve `ResultadoCanje` (sin cambios);
  - código de error nuevo `terminos_sin_aceptar`.

- [ ] **Step 1: Escribir las pruebas que fallan** en `tests/integracion/tiendas.test.ts`.
  - Agregar `p_terms_version: "2026-12-21"` a todas las llamadas existentes a `canjear_invitacion`.
  - Sumar un bloque `describe("aceptación de los términos")` con:
    - `it("al canjear guarda la fecha y la versión, y solo la dueña las ve")`: después del canje, la dueña lee `store_private_info` con `terms_version === "2026-12-21"` y `terms_accepted_at` no nulo. Otra usuaria que lee esa fila recibe 0 filas.
    - `it("sin versión no se canjea")`: con `p_terms_version: ""` y con `null`, `error.message === "terminos_sin_aceptar"`, y la invitación sigue válida (`estado_invitacion` da `"valida"`).
    - `it("la función vieja de 5 parámetros ya no existe")`: la llamada sin `p_terms_version` da error (cualquier `error` no nulo) y no crea tienda.
    - `it("la dueña no puede cambiar su aceptación pero sí su alias")`: un update de `{ terms_version: "trucho", terms_accepted_at: "2020-01-01T00:00:00Z", alias: "nuevo.alias" }` deja la versión y la fecha como estaban, y el alias queda en `"nuevo.alias"`.

- [ ] **Step 2: Correr las pruebas y ver que fallan.**
  Comando: `npx vitest run --config vitest.integracion.config.mts tests/integracion/tiendas.test.ts`. Esperado: FAIL, porque la función no tiene `p_terms_version` y las columnas no existen.

- [ ] **Step 3: Columnas en `schema.ts`** (`termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true })` y `termsVersion: text("terms_version")`, las dos nulas), y después `npm run db:generate`.

- [ ] **Step 4: Escribir `drizzle/0034_seguridad_terminos.sql`** (con `npx drizzle-kit generate --custom --name=seguridad_terminos`):
  - `CREATE FUNCTION public.canjear_invitacion(... , p_terms_version text)`, con el mismo cuerpo que la de la 0003 y estos cambios:
    - primero, si `p_terms_version` es nulo o `btrim` da vacío, `RAISE EXCEPTION 'terminos_sin_aceptar' USING ERRCODE = 'P0001'`, antes de tocar la invitación;
    - el insert de `store_private_info` lleva `terms_accepted_at = now()` y `terms_version = btrim(p_terms_version)`.
  - `DROP FUNCTION public.canjear_invitacion(text, text, text, text, text);`.
  - `REVOKE EXECUTE ... FROM PUBLIC` y `GRANT EXECUTE ... TO authenticated` sobre la función nueva.
  - Trigger `BEFORE UPDATE ON public.store_private_info` (función `public.proteger_aceptacion_terminos()`, `SET search_path = ''`, con `REVOKE EXECUTE ... FROM PUBLIC`) que repone `NEW.terms_accepted_at := OLD.terms_accepted_at` y `NEW.terms_version := OLD.terms_version`.
  - Separar las sentencias con `--> statement-breakpoint`, como las otras migraciones.

- [ ] **Step 5: Pasar `p_terms_version: datos.termsVersion` en `canjearInvitacion`** y correr `npm run db:migrate` (base de pruebas).

- [ ] **Step 6: Constante de versión y acción.**
  - Crear `src/lib/legal/version.ts` con `export const VERSION_TERMINOS = "2026-12-21";` (la Tarea 2 le suma lo demás).
  - En `src/app/invitacion/[token]/acciones.ts`, pasar `termsVersion: VERSION_TERMINOS` al canje. La casilla llega en la Tarea 4.
  - Correr las pruebas del Step 2 y `npx tsc --noEmit`. Esperado: PASS y `tsc` limpio.

- [ ] **Step 7: Commit.**
  `git add src/db/schema.ts drizzle src/lib/tiendas/invitacion.ts src/lib/legal/version.ts "src/app/invitacion/[token]/acciones.ts" tests/integracion/tiendas.test.ts` y mensaje "Base: la invitación guarda cuándo y qué versión de los términos aceptó la feriante".

### Task 2: Las páginas `/privacidad` y `/terminos`

**Files:**
- Modify: `src/lib/legal/version.ts`
- Create: `src/lib/legal/version.test.ts`, `src/app/privacidad/page.tsx`, `src/app/terminos/page.tsx`
- Create: `src/components/legal/pagina-legal.tsx` (el marco común: título, fecha, columna legible, volver al Inicio)
- Test: `tests/e2e/legal.spec.ts`

**Interfaces:**
- Consumes: `VERSION_TERMINOS` (Tarea 1).
- Produces:
  - en `src/lib/legal/version.ts`: `ACTUALIZADO_EL: string` (calculado a partir de `VERSION_TERMINOS`), `RESPONSABLE = "Augusto German Valoy"` y `EMAIL_CONTACTO = "tuferialive@gmail.com"`;
  - `PaginaLegal({ titulo: string; children: ReactNode })`.

- [ ] **Step 1: Prueba unitaria** `src/lib/legal/version.test.ts`: `expect(ACTUALIZADO_EL).toBe("21 de diciembre de 2026")` y `expect(VERSION_TERMINOS).toBe("2026-12-21")`.

- [ ] **Step 2: Prueba e2e** `tests/e2e/legal.spec.ts`, sin sesión:
  - `test("la política de privacidad se abre sin cuenta")`: en `/privacidad` se ven el heading "Política de privacidad", el texto "Augusto German Valoy", un link `mailto:tuferialive@gmail.com`, "Última actualización: 21 de diciembre de 2026", el texto "AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA" y "18 años".
  - `test("los términos se abren sin cuenta")`: en `/terminos` se ven el heading "Términos y condiciones", "Augusto German Valoy", "tribunales de la provincia de Tucumán", "no cobra comisión", "nombre de la marca" y "18 años".

- [ ] **Step 3: Correr y ver que fallan.**
  Comandos: `npx vitest run src/lib/legal/version.test.ts` y `npx playwright test tests/e2e/legal.spec.ts --reporter=line`. Esperado: FAIL.

- [ ] **Step 4: Implementar.**
  - `ACTUALIZADO_EL` sale de `Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })`, aplicado a `VERSION_TERMINOS + "T12:00:00Z"`.
  - Cada página exporta `metadata` con `title`.
  - El texto lleva **todas** las secciones de "Qué se construye §1" del spec, en ese orden, con `<h2>` en forma de pregunta.
  - La leyenda de la AAIP va textual:

> El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326. La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley Nº 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.

  - Las páginas son estáticas: no leen sesión ni base de datos.

- [ ] **Step 5: Correr las pruebas.** Comandos: los del Step 3. Esperado: PASS.

- [ ] **Step 6: Commit** con el mensaje "Páginas: política de privacidad y términos y condiciones".

### Task 3: Links a las páginas (pie del Inicio, aviso al entrar y Mi cuenta)

**Files:**
- Create: `src/components/legal/aviso-al-entrar.tsx` y `src/components/legal/links-legales.tsx`
- Modify: `src/app/page.tsx`, `src/app/cuenta/page.tsx`, `src/app/mis-compras/page.tsx`, `src/app/seguidos/page.tsx`, `src/app/invitacion/[token]/page.tsx`
- Test: `tests/e2e/legal.spec.ts`

**Interfaces:**
- Consumes: `EMAIL_CONTACTO` (Tarea 2).
- Produces:
  - `AvisoAlEntrar()`: el texto "Al entrar aceptás los Términos y la Política de privacidad", con "Términos" enlazado a `/terminos` y "Política de privacidad" a `/privacidad`, en letra chica y color suave;
  - `LinksLegales()`: "Privacidad · Términos · Contacto", donde Contacto es `mailto:` a `EMAIL_CONTACTO`.

- [ ] **Step 1: Pruebas e2e** en `tests/e2e/legal.spec.ts`:
  - `test("el pie del Inicio lleva a privacidad y términos, también en el celular")`: con `viewport: { width: 390, height: 844 }`, ir a `/`, hacer scroll hasta el final, y los links "Privacidad" y "Términos" están visibles (`toBeInViewport()`). Tocar "Términos" lleva a `/terminos`.
  - `test("sin sesión, el botón de entrar avisa que se aceptan los términos")`: en `/`, `/seguidos` y `/mis-compras` se ve el texto "Al entrar aceptás los Términos y la Política de privacidad".
  - Una prueba con sesión en `/cuenta` muestra los links "Privacidad" y "Términos". Usar el helper de usuario de prueba que ya usan las otras specs con sesión.

- [ ] **Step 2: Correr y ver que fallan.** Comando: `npx playwright test tests/e2e/legal.spec.ts --reporter=line`. Esperado: FAIL en las 3 nuevas.

- [ ] **Step 3: Implementar.**
  - `LinksLegales` va en un `<footer>` al final del `<main>` del Inicio. Si la barra de navegación de abajo lo tapa, darle el margen inferior que usan las otras pantallas.
  - Mi cuenta lo muestra debajo de "Salir".
  - `AvisoAlEntrar` va debajo de los cuatro botones grandes "Entrar con Google" (Inicio, Seguidos, Mis compras e invitación).
  - Los botones chicos (chat, seguir y estudio) no lo llevan.

- [ ] **Step 4: Correr las pruebas.**
  Comando: el del Step 2, y además `npx playwright test tests/e2e/abrir-puesto.spec.ts --reporter=line`. Esperado: PASS en las dos.

- [ ] **Step 5: Commit** con el mensaje "Links a privacidad y términos: pie del Inicio, aviso al entrar y Mi cuenta".

### Task 4: La feriante tilda "Leí y acepto" al abrir su puesto

**Files:**
- Modify: `src/app/invitacion/[token]/acciones.ts`, `src/app/invitacion/[token]/paso-tu-puesto.tsx`
- Test: `tests/e2e/abrir-puesto.spec.ts`

**Interfaces:**
- Consumes: `canjearInvitacion(..., termsVersion)` (Tarea 1) y `VERSION_TERMINOS` (Tarea 1).
- Produces: `abrirPuesto(token: string, datos: {...}, acepta: boolean)`, que devuelve lo mismo que hoy.

- [ ] **Step 1: Pruebas e2e** en `tests/e2e/abrir-puesto.spec.ts`:
  - En el helper que completa el paso 1 (líneas 31-35), tildar `getByLabel("Leí y acepto los Términos y la Política de privacidad")` antes de "Seguir", para que las pruebas existentes sigan andando.
  - `test("sin aceptar los términos no abre el puesto y no borra lo escrito")`:
    - completar los campos sin tildar y tocar "Seguir";
    - aparece la alerta "Para abrir tu puesto tenés que aceptar los términos." y la URL sigue en `/invitacion/`;
    - `getByLabel("Nombre del puesto")` conserva `"La Ropería de Mica"`;
    - al tildar y tocar "Seguir", llega a `/mi-puesto/armar`.
  - `test("los links de la casilla abren en otra pestaña")`: los links "Términos" y "Política de privacidad" dentro del label de la casilla tienen `target="_blank"` y `rel` que contiene `noopener`.

- [ ] **Step 2: Correr y ver que fallan.** Comando: `npx playwright test tests/e2e/abrir-puesto.spec.ts --reporter=line`. Esperado: FAIL.

- [ ] **Step 3: Implementar.**
  - `abrirPuesto` devuelve `{ ok: false, error: "Para abrir tu puesto tenés que aceptar los términos." }` si `acepta !== true`, antes de cualquier otra cosa, y pasa `termsVersion: VERSION_TERMINOS` al canje.
  - `MENSAJES` suma `terminos_sin_aceptar` con ese mismo texto.
  - La casilla (`name="acepta"`, sin `required` del navegador) va entre `CamposTienda` y el error.
  - El cliente manda `fd.get("acepta") === "on"`, y si no está tildada muestra el error sin llamar al servidor.

- [ ] **Step 4: Correr las pruebas.** Comando: el del Step 2. Esperado: PASS.

- [ ] **Step 5: Commit** con el mensaje "Invitación: la feriante acepta los términos al abrir su puesto".

### Task 5: Documentación y verificación final

**Files:**
- Modify: `docs/produccion.md`, `CLAUDE.md`

- [ ] **Step 1: Sección "Cómo borrar una cuenta" en `docs/produccion.md`.**
  - Escribir los pasos en el panel de Supabase de producción para quien escribe a tuferialive@gmail.com.
  - Antes, revisar en `src/db/schema.ts` y en las migraciones qué tablas tienen `ON DELETE CASCADE` hacia `users` y `stores`.
  - Decir qué se borra solo, qué hay que borrar a mano (fotos y comprobantes en Storage) y qué conviene conservar o anonimizar (pedidos que la otra parte necesita).
  - Lenguaje simple, para el dueño.

- [ ] **Step 2: Actualizar `CLAUDE.md`.**
  - Migraciones "hasta la 0034", con la nota de las columnas de aceptación y la función de 6 parámetros.
  - Filas `/privacidad` y `/terminos` en "Direcciones de la app".
  - `legal/` en las carpetas de `src/lib/` y `src/components/`.
  - Línea de estado del 2026-12-21, con el orden para producción: **primero** `npm run db:migrate:produccion`, **después** unir el PR.
  - Quitar el pendiente "Términos y condiciones (Parte 5): decir que los mensajes…", que ya quedó cubierto.
  - Sumar a los pendientes: revisión de un abogado antes de cobrar, registrar la base en la AAIP y sumar Sentry y PostHog a la política cuando se agreguen.

- [ ] **Step 3: Verificación completa.**
  - `npm run lint`, `npx tsc --noEmit` y `npx vitest run`: todo verde.
  - Integración de `tiendas.test.ts`: verde.
  - `npx playwright test tests/e2e/legal.spec.ts tests/e2e/abrir-puesto.spec.ts tests/e2e/claves.spec.ts --reporter=line`: verde.
  - `npm run build`: OK.

- [ ] **Step 4: Commit** con el mensaje "Docs: privacidad y términos, borrar una cuenta y orden para producción".

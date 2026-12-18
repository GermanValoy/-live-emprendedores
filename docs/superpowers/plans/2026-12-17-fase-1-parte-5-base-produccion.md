# Base de producción separada — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la página publicada use su propia base de Supabase (gratis, vacía) y que haya comandos seguros para armarla, revisarla, mantenerla despierta y copiarla o restaurarla.

**Architecture:** Los comandos de consola viven en `scripts/produccion/` (TypeScript, corridos con `tsx`). Su lógica pura está en `scripts/produccion/lib/` y se prueba con Vitest. Leen las claves de `.env.produccion.local` o `.env.local` sin cargarlas en `process.env`, y hablan con la base con el conector `postgres` que ya usa el proyecto. La app suma una sola ruta, `/api/despierta`, que llama Vercel Cron una vez por día.

**Tech Stack:** Node 22, TypeScript, `tsx` (nuevo, solo para desarrollo), `postgres` (postgres.js), `@supabase/supabase-js`, drizzle-kit, Vitest, Next.js Route Handler, Vercel Cron.

**Spec:** `docs/superpowers/specs/2026-12-17-fase-1-parte-5-base-produccion-design.md`

## Global Constraints

- Ninguna clave en el repo ni en lo que muestran los comandos. Toda salida pasa por `ocultarSecretos` (tarea 1), que tapa las direcciones `postgres://…` / `postgresql://…` y los valores de las claves leídas.
- Las claves del servidor nunca llevan `NEXT_PUBLIC_`. La ruta nueva de la app que lea secretos lleva `import "server-only"` (o un ayudante que lo tenga).
- Archivos de claves:
  - `.env.local` es el de **pruebas**;
  - `.env.produccion.local` es el de **producción**, con los mismos nombres de variables que `.env.local`.
  - Los dos ya están ignorados por `.env*` en `.gitignore`.
- Los comandos de producción que escriben piden escribir exactamente `produccion` (sin tilde) para seguir. `--vaciar` pide `vaciar pruebas`.
- Mensajes de los comandos en español rioplatense simple, con ✓ / ✗.
- Las copias van **fuera del repositorio**:
  - carpeta base `<home>/Documents/TuFeriaLive-copias/`, y si no existe `Documents`, `<home>/TuFeriaLive-copias/`;
  - una subcarpeta por copia con fecha y hora de Tucumán, `AAAA-MM-DD_HHmm`.
- Buckets: `tienda-fotos` y `comprobantes`.
- Tareas automáticas (cron): `cerrar-vivos-vencidos`, `borrar-chat-viejo` y `vencer-pedidos`.
- Tablas del tiempo real: `live_sessions`, `chat_messages`, `chat_silences`, `live_codes`, `claims` y `orders`.
- Tablas de configuración con valores sembrados: `live_config`, `chat_config`, `code_config` y `chat_blocked_words`.
- Antes de usar una API de postgres.js (COPY), de supabase-js Storage o de Vercel Cron, consultar Context7. No asumir firmas de memoria (CLAUDE.md).
- Commits chicos, en español, terminados en `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Restaurar sobre una base con datos.** Debe negarse antes de escribir nada (salvo `--vaciar` en pruebas). Prueba en la tarea 7: `puedeRestaurar` con usuarios > 0.
2. **Copia de una base con una migración más o menos que la de destino.** Debe negarse a restaurar y decir cuál tiene cada una. Prueba en la tarea 7: `validarManifiesto`.
3. **Columnas generadas de `auth.users`** (por ejemplo `confirmed_at`). La copia no las debe incluir en el COPY, porque fallaría al restaurar. Prueba en la tarea 6: `columnasCopiables`.
4. **Un error de conexión que trae la dirección de la base en el mensaje.** Debe salir tapado. Prueba en la tarea 1: `ocultarSecretos` sobre un mensaje de error con la URL adentro.
5. **`/api/despierta` sin `CRON_SECRET` configurado.** Debe responder 401 a todos, nunca 200. Prueba en la tarea 5.

---

### Task 1: Ayudantes de los comandos (claves, tapar secretos, confirmar)

**Files:**
- Create: `scripts/produccion/lib/entorno.ts`, `scripts/produccion/lib/ocultar.ts`, `scripts/produccion/lib/confirmar.ts`
- Test: `scripts/produccion/lib/entorno.test.ts`, `scripts/produccion/lib/ocultar.test.ts`, `scripts/produccion/lib/confirmar.test.ts`
- Modify: `vitest.config.ts` (el include suma `"scripts/**/*.test.ts"` y `"tests/helpers/**/*.test.ts"`), `package.json` (devDependency `tsx`)

**Interfaces:**
- Produces:
  - `type Destino = "produccion" | "pruebas"`
  - `type Entorno = { destino: Destino; archivo: string; databaseUrl: string; supabaseUrl: string; secretKey: string; publishableKey: string }`
  - `leerEntorno(destino: Destino, contenido?: string): Entorno`. Sin `contenido`, lee el archivo del disco. Usa `util.parseEnv` y no toca `process.env`.
  - `archivoDe(destino: Destino): ".env.produccion.local" | ".env.local"`
  - `ocultarSecretos(texto: string, secretos?: string[]): string`
  - `coincide(respuesta: string, esperado: string): boolean`
  - `confirmar(pregunta: string, esperado: string): Promise<boolean>`, con readline sobre stdin.

- [ ] **Step 1: Write the failing tests**

```ts
// entorno.test.ts
it("lee las cuatro variables del contenido dado", () => {
  const e = leerEntorno("produccion", "DATABASE_URL=postgresql://u:p@h/db\nNEXT_PUBLIC_SUPABASE_URL=https://x.supabase.co\nSUPABASE_SECRET_KEY=sb_secret_1\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_pub_1\n");
  expect(e).toMatchObject({ destino: "produccion", archivo: ".env.produccion.local", supabaseUrl: "https://x.supabase.co", secretKey: "sb_secret_1" });
});
it("si falta una variable, nombra el archivo y la variable pero no muestra valores", () => {
  expect(() => leerEntorno("produccion", "DATABASE_URL=postgresql://u:clave@h/db\n"))
    .toThrow(/Falta NEXT_PUBLIC_SUPABASE_URL en \.env\.produccion\.local/);
  try { leerEntorno("produccion", "DATABASE_URL=postgresql://u:clave@h/db\n"); } catch (e) { expect(String(e)).not.toContain("clave"); }
});
it("pruebas usa .env.local", () => expect(archivoDe("pruebas")).toBe(".env.local"));

// ocultar.test.ts
it("tapa direcciones postgres y postgresql", () => {
  expect(ocultarSecretos("falló postgres://a:b@h:5432/x y postgresql://c:d@h/y"))
    .toBe("falló postgresql://[OCULTO] y postgresql://[OCULTO]");
});
it("tapa los valores de las claves dadas", () => {
  expect(ocultarSecretos("token sb_secret_abc listo", ["sb_secret_abc"])).toBe("token [OCULTO] listo");
});
it("ignora secretos vacíos", () => expect(ocultarSecretos("hola", [""])).toBe("hola"));

// confirmar.test.ts
it("acepta la palabra exacta con espacios alrededor", () => expect(coincide("  produccion \n", "produccion")).toBe(true));
it("rechaza mayúsculas, tildes u otra palabra", () => {
  expect(coincide("Produccion", "produccion")).toBe(false);
  expect(coincide("producción", "produccion")).toBe(false);
  expect(coincide("si", "produccion")).toBe(false);
});
```

- [ ] **Step 2: Run the tests and make sure they fail**

Run: `npx vitest run scripts/produccion/lib`
Expected: FAIL (no existen los módulos).

- [ ] **Step 3: Implement**

Primero instalá `tsx` con `npm i -D tsx`. Después escribí los tres módulos con las firmas de arriba.

- [ ] **Step 4: Run the tests and make sure they pass**

Run: `npx vitest run scripts/produccion/lib && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit** — "Producción: ayudantes de claves, tapar secretos y confirmar"

### Task 2: Que las pruebas nunca toquen producción

**Files:**
- Create: `tests/helpers/entorno-prueba.ts`
- Test: `tests/helpers/entorno-prueba.test.ts`
- Modify:
  - `tests/helpers/usuario-prueba.ts`: `clienteAdmin` y `clienteAnonimo` llaman al guardia;
  - `vitest.integracion.config.mts` y `playwright.config.ts`: después de cargar `.env.local`, llaman `asegurarQueNoEsProduccion(process.env)`;
  - `.env.example`: suma `CRON_SECRET=` y `SUPABASE_URL_PRODUCCION=`, cada una con un comentario de una línea;
  - `.github/workflows/ci.yml`: suma `SUPABASE_URL_PRODUCCION: ${{ secrets.SUPABASE_URL_PRODUCCION }}` al `env` del job.

**Interfaces:**
- Produces: `asegurarQueNoEsProduccion(env: Record<string, string | undefined>): void`
  - Si `env.SUPABASE_URL_PRODUCCION` existe y es igual a `env.NEXT_PUBLIC_SUPABASE_URL`, tira el error `"Las pruebas apuntan a la base de PRODUCCIÓN. Revisá .env.local."`.
  - Compara sin barra final y sin distinguir mayúsculas.
  - Si falta `SUPABASE_URL_PRODUCCION`, no hace nada.

- [ ] **Step 1: Write the failing tests**

```ts
it("frena si la URL de pruebas es la de producción", () => {
  expect(() => asegurarQueNoEsProduccion({ NEXT_PUBLIC_SUPABASE_URL: "https://P.supabase.co/", SUPABASE_URL_PRODUCCION: "https://p.supabase.co" }))
    .toThrow("Las pruebas apuntan a la base de PRODUCCIÓN");
});
it("deja pasar si son distintas", () => {
  expect(() => asegurarQueNoEsProduccion({ NEXT_PUBLIC_SUPABASE_URL: "https://t.supabase.co", SUPABASE_URL_PRODUCCION: "https://p.supabase.co" })).not.toThrow();
});
it("deja pasar si no se configuró la de producción", () => {
  expect(() => asegurarQueNoEsProduccion({ NEXT_PUBLIC_SUPABASE_URL: "https://t.supabase.co" })).not.toThrow();
});
```

- [ ] **Step 2: Run and make sure they fail**

Run: `npx vitest run tests/helpers`
Expected: FAIL.

- [ ] **Step 3: Implement the guard and call it from the three places**

- [ ] **Step 4: Verify**

Run: `npx vitest run tests/helpers && npm run typecheck && npm run test:integracion -- tests/integracion/usuarios.test.ts`
Expected: PASS. La integración sigue andando contra pruebas.

- [ ] **Step 5: Commit** — "Pruebas: se frenan solas si apuntan a la base de producción"

### Task 3: `npm run db:migrate:produccion`

**Files:**
- Create: `scripts/produccion/migrar.ts`
- Modify:
  - `drizzle.config.ts`: carga `.env.local` **solo si `DATABASE_URL` no está ya en el entorno**;
  - `package.json`: script `"db:migrate:produccion": "tsx scripts/produccion/migrar.ts"`.

**Interfaces:**
- Consumes: `leerEntorno`, `ocultarSecretos`, `confirmar` (tarea 1).

**Comportamiento:**
1. Lee el entorno de producción. Si falta el archivo, explica cómo crearlo (con los mismos nombres que `.env.local`).
2. Pregunta `Vas a cambiar la base de PRODUCCIÓN. Escribí "produccion" para seguir:`.
   - Si la respuesta no coincide, sale con "No se tocó nada." y código 1.
3. Corre `npx drizzle-kit migrate` como proceso hijo, con `DATABASE_URL` de producción en su entorno. Toda su salida pasa por `ocultarSecretos(…, [entorno.databaseUrl])`.
4. Termina con ✓ "Base de producción al día" o ✗ con el error tapado, y el código de salida del hijo.

- [ ] **Step 1: Write the script and the drizzle.config change**

Es un comando de consola sin lógica propia nueva; la lógica ya está probada en la tarea 1.

- [ ] **Step 2: Verify that the change does not affect the usual command**

Run: `npm run db:migrate`
Expected: "No hay migraciones pendientes" o equivalente, contra pruebas, igual que antes.

- [ ] **Step 3: Verify the refusal**

Run, sin `.env.produccion.local`: `npm run db:migrate:produccion`
Expected: mensaje "Falta .env.produccion.local…" y sale sin tocar nada.

- [ ] **Step 4: Commit** — "Producción: comando para migrar la base real con confirmación"

### Task 4: `npm run produccion:revisar`

**Files:**
- Create: `scripts/produccion/lib/revision.ts`, `scripts/produccion/revisar.ts`
- Test: `scripts/produccion/lib/revision.test.ts`
- Modify: `package.json`, script `"produccion:revisar": "tsx scripts/produccion/revisar.ts"`. También acepta `--pruebas`, para revisar el proyecto de pruebas.

**Interfaces:**
- Produces:
  - `type DatosRevision = { migracionesAplicadas: number; migracionesEsperadas: number; buckets: string[]; tareasCron: string[]; tablasTiempoReal: string[]; filasConfig: Record<"live_config"|"chat_config"|"code_config"|"chat_blocked_words", number>; administradores: number; googleActivo: boolean | null }`
  - `type Chequeo = { ok: boolean; texto: string }`
  - `evaluarRevision(d: DatosRevision): Chequeo[]`, en este orden: migraciones, buckets, tareas automáticas, tiempo real, configuración, administrador, login con Google.

**Cómo se juntan los datos** (en `revisar.ts`, todo de solo lectura):
- `migracionesEsperadas` = largo de `entries` en `drizzle/meta/_journal.json`.
- `migracionesAplicadas` = `count(*)` de `drizzle.__drizzle_migrations`.
- `buckets` sale de `storage.buckets`.
- `tareasCron` sale de `cron.job.jobname`.
- `tablasTiempoReal` sale de `pg_publication_tables` donde `pubname = 'supabase_realtime'`.
- `filasConfig` es un `count(*)` de cada tabla.
- `administradores` es un `count(*)` de `platform_admins`.
- `googleActivo` sale de un `GET {supabaseUrl}/auth/v1/settings` con el header `apikey: publishableKey`, leyendo `external.google`. Si falla la consulta, es `null`.

**Al terminar:** imprime cada chequeo como `✓ texto` o `✗ texto`. Sale con código 1 si alguno no está bien.

- [ ] **Step 1: Write the failing tests**

```ts
const bien: DatosRevision = { migracionesAplicadas: 30, migracionesEsperadas: 30, buckets: ["tienda-fotos","comprobantes"], tareasCron: ["cerrar-vivos-vencidos","borrar-chat-viejo","vencer-pedidos"], tablasTiempoReal: ["live_sessions","chat_messages","chat_silences","live_codes","claims","orders"], filasConfig: { live_config: 1, chat_config: 1, code_config: 1, chat_blocked_words: 12 }, administradores: 1, googleActivo: true };
it("todo bien da siete ✓", () => {
  const r = evaluarRevision(bien);
  expect(r).toHaveLength(7);
  expect(r.every((c) => c.ok)).toBe(true);
});
it("migraciones de menos dice cuántas faltan", () => {
  expect(evaluarRevision({ ...bien, migracionesAplicadas: 28 })[0]).toEqual({ ok: false, texto: expect.stringContaining("faltan 2") });
});
it("un bucket faltante se nombra", () => {
  expect(evaluarRevision({ ...bien, buckets: ["tienda-fotos"] })[1].texto).toContain("comprobantes");
});
it("una tarea automática faltante se nombra", () => {
  expect(evaluarRevision({ ...bien, tareasCron: ["vencer-pedidos"] })[2]).toMatchObject({ ok: false, texto: expect.stringContaining("cerrar-vivos-vencidos") });
});
it("una tabla del tiempo real faltante se nombra", () => {
  expect(evaluarRevision({ ...bien, tablasTiempoReal: bien.tablasTiempoReal.filter((t) => t !== "orders") })[3].texto).toContain("orders");
});
it("configuración vacía es ✗", () => {
  expect(evaluarRevision({ ...bien, filasConfig: { ...bien.filasConfig, code_config: 0 } })[4]).toMatchObject({ ok: false, texto: expect.stringContaining("code_config") });
});
it("sin administrador es ✗ y explica que se carga con SQL", () => {
  expect(evaluarRevision({ ...bien, administradores: 0 })[5]).toMatchObject({ ok: false, texto: expect.stringContaining("platform_admins") });
});
it("Google desconocido pide revisarlo a mano", () => {
  expect(evaluarRevision({ ...bien, googleActivo: null })[6]).toMatchObject({ ok: false, texto: expect.stringContaining("a mano") });
});
```

- [ ] **Step 2: Run and make sure they fail** (`npx vitest run scripts/produccion/lib/revision.test.ts`)

- [ ] **Step 3: Implement `evaluarRevision` and `revisar.ts`**

- [ ] **Step 4: Verify against pruebas**

Run: `npx vitest run scripts/produccion && npm run produccion:revisar -- --pruebas`
Expected: tests PASS. Contra pruebas, todos ✓ (si pruebas no tiene administrador, ese ✗ es esperable y se anota).

- [ ] **Step 5: Commit** — "Producción: comando que revisa que la base esté completa"

### Task 5: `/api/despierta` y la tarea diaria de Vercel

**Files:**
- Create: `src/app/api/despierta/route.ts`, `vercel.json`
- Test: `src/app/api/despierta/route.test.ts`

**Interfaces:**
- Produces: `GET(request: Request): Promise<Response>`
  - Si `CRON_SECRET` no está configurado, o el header `authorization` no es exactamente `Bearer ${CRON_SECRET}`, responde 401 sin cuerpo útil.
  - Si la clave está bien, hace `select id from stores limit 1` con el cliente de servidor sin sesión (publishable key, `supabaseEnv()`).
  - Responde `{ ok: true }` con 200. Si la consulta da error, responde `{ ok: false }` con 500. Nunca devuelve filas.
  - `export const dynamic = "force-dynamic"`.
- `vercel.json`: `{ "crons": [{ "path": "/api/despierta", "schedule": "0 12 * * *" }] }`, a las 9:00 de Tucumán.

- [ ] **Step 1: Write the failing tests**

Simulá `@supabase/supabase-js` con `vi.mock`. Usá `vi.stubEnv` para `CRON_SECRET`.

```ts
it("sin CRON_SECRET configurado responde 401 aunque manden algo", async () => {
  vi.stubEnv("CRON_SECRET", "");
  expect((await GET(new Request("http://x/api/despierta", { headers: { authorization: "Bearer " } }))).status).toBe(401);
});
it("con clave equivocada responde 401 y no consulta la base", async () => { /* status 401; el select simulado no se llamó */ });
it("con la clave correcta consulta y responde { ok: true }", async () => { /* status 200; body { ok: true } sin filas */ });
it("si la base da error responde 500 { ok: false }", async () => { /* … */ });
```

- [ ] **Step 2: Run and make sure they fail** (`npx vitest run src/app/api/despierta`)

- [ ] **Step 3: Implement the route and `vercel.json`**

Antes, confirmá con Context7 cómo manda Vercel Cron el header `Authorization: Bearer <CRON_SECRET>`.

- [ ] **Step 4: Verify**

Run: `npx vitest run src/app/api/despierta && npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit** — "Producción: Vercel le da un toque diario a la base para que no se duerma"

### Task 6: `npm run copia:produccion`

**Files:**
- Create: `scripts/produccion/lib/copia.ts`, `scripts/produccion/copiar.ts`
- Test: `scripts/produccion/lib/copia.test.ts`
- Modify: `package.json`, script `"copia:produccion": "tsx scripts/produccion/copiar.ts"`.

**Interfaces:**
- Produces:
  - `type Manifiesto = { version: 1; fecha: string; migraciones: number; tablas: Record<string, number>; archivos: Record<string, number> }`. Las claves de `tablas` son `"schema.tabla"` y las de `archivos` son los buckets.
  - `carpetaBase(home: string, existe: (p: string) => boolean): string`
  - `nombreCarpeta(fecha: Date): string`, en hora de Tucumán con formato `AAAA-MM-DD_HHmm`.
  - `estaDentro(ruta: string, carpeta: string): boolean`
  - `columnasCopiables(cols: { nombre: string; generada: boolean }[]): string[]`
  - `TABLAS_AUTH = ["auth.users", "auth.identities"] as const`

**Estructura de la copia:**
```
<carpetaBase>/<nombreCarpeta>/
  manifiesto.json
  tablas/<schema>.<tabla>.csv
  archivos/<bucket>/<ruta del objeto>
```

**Comportamiento de `copiar.ts`** (solo lee producción):
- **Tablas:**
  - copia todas las tablas base de `public` (de `information_schema.tables`) más `TABLAS_AUTH`;
  - usa `COPY (SELECT <columnasCopiables> FROM t) TO STDOUT WITH (FORMAT csv, HEADER)` en streaming con postgres.js; antes, consultá la API de `.readable()` con Context7.
- **Archivos:** recorre de forma recursiva cada bucket con supabase-js y la clave secreta, y baja cada objeto.
- **Seguridad:** se niega si la carpeta destino queda dentro del repositorio (`estaDentro(destino, process.cwd())`).
- **Al terminar:** escribe el manifiesto e imprime el total de filas y archivos, más la ruta de la carpeta.

- [ ] **Step 1: Write the failing tests**

```ts
it("usa Documents si existe", () => expect(carpetaBase("C:/Users/u", (p) => p.endsWith("Documents"))).toBe(path.join("C:/Users/u", "Documents", "TuFeriaLive-copias")));
it("si no hay Documents, va directo en el home", () => expect(carpetaBase("/home/u", () => false)).toBe(path.join("/home/u", "TuFeriaLive-copias")));
it("nombra con la hora de Tucumán", () => expect(nombreCarpeta(new Date("2026-12-20T02:30:00Z"))).toBe("2026-12-19_2330"));
it("detecta una carpeta dentro del repo", () => {
  expect(estaDentro(path.join("C:/repo", "copias"), "C:/repo")).toBe(true);
  expect(estaDentro("C:/Users/u/Documents/TuFeriaLive-copias", "C:/repo")).toBe(false);
  expect(estaDentro("C:/repo-otro", "C:/repo")).toBe(false);
});
it("saca las columnas generadas (confirmed_at de auth.users)", () => {
  expect(columnasCopiables([{ nombre: "id", generada: false }, { nombre: "confirmed_at", generada: true }])).toEqual(["id"]);
});
```

- [ ] **Step 2: Run and make sure they fail**

- [ ] **Step 3: Implement `copia.ts` and `copiar.ts`**

`copiar.ts` acepta `--pruebas`, para probarlo sin producción. La columna `generada` sale de `information_schema.columns.is_generated = 'ALWAYS'`.

- [ ] **Step 4: Verify against pruebas**

Run: `npx vitest run scripts/produccion && npm run copia:produccion -- --pruebas`
Expected: tests PASS. Se crea la carpeta fuera del repo, con `manifiesto.json`, los CSV y los archivos, y la consola muestra los totales sin ninguna clave.

- [ ] **Step 5: Commit** — "Producción: copia semanal de la base y las fotos en la compu del dueño"

### Task 7: `npm run copia:restaurar`

**Files:**
- Create: `scripts/produccion/lib/restaurar.ts`, `scripts/produccion/restaurar.ts`
- Test: `scripts/produccion/lib/restaurar.test.ts`
- Modify: `package.json`, script `"copia:restaurar": "tsx scripts/produccion/restaurar.ts"`.

**Uso:**
```
npm run copia:restaurar -- <carpeta de la copia> --destino produccion|pruebas [--vaciar]
```

**Interfaces:**
- Consumes: `Manifiesto` (tarea 6), `leerEntorno`, `confirmar`, `ocultarSecretos`.
- Produces:
  - `validarManifiesto(m: unknown, migracionesDestino: number): { ok: true; manifiesto: Manifiesto } | { ok: false; motivo: string }`
  - `puedeRestaurar(o: { usuariosEnDestino: number; destino: Destino; vaciar: boolean }): { ok: true } | { ok: false; motivo: string }`
  - `compararConteos(esperado: Record<string, number>, obtenido: Record<string, number>): string[]`, que devuelve una línea por cada diferencia; vacío quiere decir que coincide todo.

**Comportamiento:**
1. Valida el manifiesto. Su `migraciones` tiene que ser igual a las aplicadas en el destino; si no, se niega y dice los dos números.
2. `puedeRestaurar`:
   - si el destino tiene filas en `auth.users`, se niega salvo `--vaciar`;
   - `--vaciar` solo se permite con `--destino pruebas`.
3. Pide confirmación: `produccion` para producción, o `vaciar pruebas` si se usa `--vaciar`.
4. Si hay `--vaciar`: `TRUNCATE` de `auth.users` y de todas las tablas de `public` con `CASCADE`, y borra todos los objetos de los dos buckets.
5. En una transacción con `SET LOCAL session_replication_role = replica`, para que no corran los disparadores ni las claves foráneas, como en la guía de Supabase:
   - por cada CSV, `TRUNCATE` de esa tabla (las de configuración ya vienen sembradas por las migraciones);
   - `COPY t (<columnas del encabezado>) FROM STDIN WITH (FORMAT csv, HEADER)`;
   - después, `setval` de cada secuencia de `public` al máximo de su columna.
6. Sube los archivos a los buckets con `upsert`, respetando las rutas.
7. Cuenta filas y archivos en el destino y muestra `compararConteos` como ✓ / ✗. Sale con código 1 si hay diferencias.

- [ ] **Step 1: Write the failing tests**

```ts
const m = { version: 1, fecha: "2026-12-20T00:00:00Z", migraciones: 30, tablas: { "public.stores": 2 }, archivos: { "tienda-fotos": 3 } };
it("acepta un manifiesto con las mismas migraciones", () => expect(validarManifiesto(m, 30)).toMatchObject({ ok: true }));
it("rechaza migraciones distintas y dice los dos números", () => {
  const r = validarManifiesto(m, 31);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.motivo).toMatch(/30.*31/);
});
it("rechaza algo que no es un manifiesto", () => expect(validarManifiesto({ hola: 1 }, 30).ok).toBe(false));
it("se niega si el destino ya tiene usuarios", () => expect(puedeRestaurar({ usuariosEnDestino: 4, destino: "produccion", vaciar: false }).ok).toBe(false));
it("--vaciar no se permite en producción", () => expect(puedeRestaurar({ usuariosEnDestino: 4, destino: "produccion", vaciar: true }).ok).toBe(false));
it("--vaciar en pruebas sí", () => expect(puedeRestaurar({ usuariosEnDestino: 4, destino: "pruebas", vaciar: true }).ok).toBe(true));
it("base vacía sí", () => expect(puedeRestaurar({ usuariosEnDestino: 0, destino: "produccion", vaciar: false }).ok).toBe(true));
it("compararConteos lista solo las diferencias", () => {
  expect(compararConteos({ a: 1, b: 2 }, { a: 1, b: 3 })).toEqual(["b: la copia tenía 2 y quedaron 3"]);
  expect(compararConteos({ a: 1 }, { a: 1 })).toEqual([]);
});
```

- [ ] **Step 2: Run and make sure they fail**

- [ ] **Step 3: Implement**

Antes, consultá con Context7 la API de COPY FROM (`.writable()`) de postgres.js y `storage.from(b).upload(…, { upsert: true })` de supabase-js.

- [ ] **Step 4: Verify with a round trip on pruebas**

Run:
```
npx vitest run scripts/produccion
npm run copia:produccion -- --pruebas
npm run copia:restaurar -- <esa carpeta> --destino pruebas --vaciar
npm run produccion:revisar -- --pruebas
npm run test:integracion
```
Expected:
- los tests PASS;
- la restauración termina con todos los conteos ✓;
- la revisión da ✓;
- las pruebas de integración siguen pasando sobre la base restaurada.

- [ ] **Step 5: Commit** — "Producción: restaurar una copia, con resguardos"

### Task 8: Guía para el dueño y documentación

**Files:**
- Create: `docs/produccion.md`
- Modify: `CLAUDE.md`, `docs/superpowers/specs/2026-12-17-fase-1-parte-5-base-produccion-design.md` (§3.4)

**`docs/produccion.md`** es para el dueño, con pasos numerados y en lenguaje simple. Lleva:
- los 7 pasos de §3.2 del diseño, con dónde tocar en cada pantalla (Supabase, Google Cloud, Vercel);
- cómo crear `.env.produccion.local` copiando los nombres de `.env.example` (las claves nunca se pegan en el chat);
- `CRON_SECRET`: generarlo con `node -e "console.log(crypto.randomUUID())"` y cargarlo solo en Vercel (Production);
- `SUPABASE_URL_PRODUCCION` en `.env.local` y en los secretos de GitHub;
- el `INSERT` en `platform_admins` con el id copiado de Authentication → Users, sin escribir el email;
- la rutina semanal: `npm run copia:produccion`;
- qué hacer si algo se rompe: crear un proyecto vacío, `db:migrate:produccion` y `copia:restaurar --destino produccion`;
- las señales para pasar al plan Pro.

**`CLAUDE.md`:**
- §4: suma `CRON_SECRET` y `SUPABASE_URL_PRODUCCION` a las variables, y la mención de `.env.produccion.local`.
- §11: saca el pendiente "Antes del piloto: proyecto de Supabase separado…" y lo reemplaza por una línea de "pasar a Pro cuando…".
- §13: suma los comandos nuevos y `scripts/produccion/`.

**Spec §3.4:** el ensayo de restauración se hace **con la copia de producción después de la prueba de humo, restaurada en pruebas con `--vaciar`**. Pruebas nunca está vacía, y vaciarla no pierde nada, porque las pruebas crean sus propios datos.

- [ ] **Step 1: Write the three changes**
- [ ] **Step 2: Verify** `npm run lint && npm test`. Además, que `git grep -nE "postgres(ql)?://[^\[ ]+@" -- docs CLAUDE.md` no encuentre ninguna dirección real.
- [ ] **Step 3: Commit** — "Producción: guía paso a paso y guía del proyecto al día"

### Task 9 (con el dueño, no la hace un subagente): Armar producción

Se hace en la sesión con el dueño, siguiendo `docs/produccion.md`. Él carga las claves y nosotros verificamos sin mostrarlas.

- [ ] Pasos 1 a 6 de la guía. Después, `npm run db:migrate:produccion` y `npm run produccion:revisar` → todo ✓.
- [ ] Unir la rama a `main` (con el OK del dueño) y que Vercel publique con las variables de producción.
- [ ] Prueba de humo en el celular (paso 7): Google, invitación, puesto, vivo, código y pago con otra cuenta.
- [ ] Ensayo: `copia:produccion` → `copia:restaurar -- <carpeta> --destino pruebas --vaciar` → conteos ✓ → `npm run test:integracion` pasa.
- [ ] Borrar de producción los datos de la prueba de humo, o dejarlos si el dueño prefiere usar ese puesto como ejemplo. Lo decide él.
- [ ] Revisar al día siguiente en Vercel → Cron que `/api/despierta` respondió 200.

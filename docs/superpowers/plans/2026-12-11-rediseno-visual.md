# Rediseño visual — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Darle a toda la app la identidad nueva (logo Visor TFL, estilo Vidriera oscuro en Berenjena, animaciones de marca) sin cambiar lo que hace cada pantalla.

**Architecture:** Primero los colores (variables CSS en `globals.css`, app siempre oscura). Después el logo y las animaciones de marca, como componentes reutilizables en `src/components/marca/`. Por último se rediseña pantalla por pantalla con esos componentes. La lógica que se puede probar sin pantalla va en `src/lib/marca/`: contraste, cuándo mostrar la apertura y cálculo del carrusel. Todo el movimiento es CSS: no se suman librerías de animación.

**Tech Stack:** Next.js 16 (App Router) + TypeScript · Tailwind CSS 4 + shadcn/ui · lucide-react (ya instalado) · Vitest (+ Testing Library en jsdom) · Playwright.

**Spec:** `docs/superpowers/specs/2026-12-11-rediseno-visual-design.md` (maquetas en `docs/superpowers/specs/rediseno-visual/`, marca en `docs/marca/`). Leer el spec completo y abrir las maquetas en el navegador antes de cada tarea de pantalla.

**Rama:** `rediseno-visual` (ya existe, con el spec).

## Global Constraints

- **Colores exactos:**
  - Fondo `#1E0820` · Berenjena `#3A0E3F` · Berenjena clara `#4A1550`
  - Texto `#F8EFF4` · Texto suave `#CDB5C8`
  - Lapacho `#B0135F` · Rosa `#E0549A` · Limón `#F5D90A`
  - Rojo vivo `#FF3B30` · Éxito `#5BBF60`
- **La app es siempre oscura.** No hay modo claro.
- **Texto sobre fondo oscuro:** contraste ≥ 4,5:1 si es normal y ≥ 3:1 si es grande. El texto secundario usa `#CDB5C8`.
- **Animaciones:** se mueve solo `transform` y `opacity`. Nada dura más de 300 ms, salvo dos excepciones: la apertura (< 2 s) y "¡Ganaste!" (~1,2 s). Con `prefers-reduced-motion: reduce` se apagan.
- **Sin librerías nuevas** de animación ni de carrusel. El carrusel usa `scroll-snap` nativo.
- **No cambiar textos existentes ni nombres accesibles** (botones, títulos, mensajes) salvo que el spec lo diga: las pruebas de Playwright los buscan. En particular:
  - el Inicio sigue teniendo un título accesible "Tu Feria Live" y el texto visible "Vendé en vivo, sin que nadie te corte";
  - sigue el texto "Ahora no hay nadie en vivo. Seguí a tus puestos favoritos.".
- **Mobile-first.** Nada desborda a lo ancho en 360 px.
- **Íconos:** de `lucide-react`. En la interfaz real no se usan emojis como íconos (sí pueden quedar en textos, como "🎉 ROJO es de Caro").
- **Tipografía:** Bricolage Grotesque, la que ya está; títulos en 800.
- **Textos** en español rioplatense (voseo).
- **Commits** chicos, en español, terminando con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Al final de cada tarea:** `npm run typecheck`, `npm run lint` y `npm test` en verde. Además, las pruebas de Playwright de las pantallas tocadas (comando en cada tarea).

## Review Focus

1. **La apertura tapa la pantalla.** No debe bloquear a quien quiere tocar algo ni a las pruebas automáticas. Se saltea con un toque y no aparece con `navigator.webdriver` (Task 8).
2. **Inicio con 0, 1 o muchos vivos.**
   - Con 0 vivos sale el mensaje de siempre.
   - Con 1 hay una sola tarjeta, sin carrusel ni puntitos.
   - Con varios, el carrusel deja de pasar solo cuando la persona lo toca y no pasa solo con "reducir movimiento" (Task 10).
3. **Nombres de puesto y palabras de código largos en 360 px:** nada desborda a lo ancho en el Inicio, la sala ni Mi puesto (Tasks 10, 11, 13).
4. **Sin foto** (código sin foto, puesto sin portada ni avatar): las tarjetas, "¡Ganaste!" y "reconectando" muestran un degradado berenjena, nunca un hueco roto (Tasks 7, 9, 10).
5. **Reducir movimiento:** sin apertura, sin carrusel automático y con las animaciones apagadas (Tasks 8, 10).

---

### Task 1: Colores nuevos y app siempre oscura

**Files:**
- Create: `src/lib/marca/colores.ts`, `src/lib/marca/colores.test.ts`, `src/app/manifest.test.ts`
- Modify:
  - `src/app/globals.css` (bloques `@custom-variant`, `:root` y `@media (prefers-color-scheme: dark)`)
  - `src/app/layout.tsx` (`<html className>`, `viewport.themeColor`, `appleWebApp.statusBarStyle`)
  - `src/app/manifest.ts`
  - `src/components/ui/sonner.tsx`

**Interfaces:**
- Produces:
  - `COLORES` (objeto `as const` con las claves `fondo, berenjena, berenjenaClara, texto, textoSuave, lapacho, rosa, limon, vivo, exito` y los valores de Global Constraints).
  - `contraste(a: string, b: string): number`: relación de contraste WCAG entre dos hex.
  - Clases Tailwind nuevas: `bg-berenjena`, `bg-berenjena-clara`, `text-rosa`, `bg-limon`, `text-limon` (además de las que existen, `bg-vivo`, `text-codigo`, `bg-exito`, que pasan a los valores nuevos).

- [ ] **Step 1: Write the failing tests**

```ts
// src/lib/marca/colores.test.ts
import { describe, expect, it } from "vitest";
import { COLORES, contraste } from "./colores";

describe("colores de la marca", () => {
  it("calcula el contraste WCAG", () => {
    expect(contraste("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
    expect(contraste("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
  });
  it.each([
    ["texto", "fondo"], ["texto", "berenjena"], ["texto", "berenjenaClara"],
    ["textoSuave", "fondo"], ["textoSuave", "berenjena"],
    ["limon", "fondo"], ["rosa", "fondo"], ["exito", "fondo"],
  ] as const)("%s sobre %s se lee (≥ 4,5)", (t, f) => {
    expect(contraste(COLORES[t], COLORES[f])).toBeGreaterThanOrEqual(4.5);
  });
});
```

```ts
// src/app/manifest.test.ts
import { expect, it } from "vitest";
import manifest from "./manifest";

it("el manifiesto usa el fondo de la marca", () => {
  expect(manifest().background_color).toBe("#1E0820");
  expect(manifest().theme_color).toBe("#1E0820");
});
```

- [ ] **Step 2: Run them to see them fail**
  Run: `npx vitest run src/lib/marca/colores.test.ts src/app/manifest.test.ts`
  Expected: FAIL (no existe `./colores`; el manifiesto dice `#ffffff`).

- [ ] **Step 3: Implement**
  1. **`colores.ts`:** usa la fórmula de luminancia relativa de WCAG 2.x. Si "rosa sobre fondo" no llega a 4,5, **no** cambiar el color: dejar ese caso solo para texto grande (≥ 3) y anotarlo en el commit.
  2. **`globals.css`:**
     - `@custom-variant dark (&:where(.dark, .dark *));`
     - un solo bloque `:root` con la paleta oscura (borrar el `@media (prefers-color-scheme: dark)`):

       | Variable | Valor |
       |---|---|
       | `--background` | `#1E0820` |
       | `--card` y `--popover` | `#3A0E3F` |
       | `--foreground` y demás `*-foreground` | `#F8EFF4` (salvo las de abajo) |
       | `--primary` | `#E0549A` |
       | `--primary-foreground` | `#1E0820` |
       | `--secondary` y `--muted` | `#4A1550` |
       | `--muted-foreground` | `#CDB5C8` |
       | `--accent` | `#4A1550` |
       | `--border` y `--input` | `#4A1550` |
       | `--ring` | `#E0549A` |
       | `--vivo` | `#FF3B30` |
       | `--codigo` | `#F5D90A` |
       | `--codigo-fondo` | `#1E0820` |
       | `--exito` | `#5BBF60` |
       | `--destructive` | `#F2685D` |

     - variables y `@theme` para `--color-berenjena`, `--color-berenjena-clara`, `--color-rosa`, `--color-limon`, `--color-lapacho`.
  3. **`layout.tsx`:** `<html … className={\`${bricolage.variable} dark\`}>`, `themeColor: "#1E0820"` y `statusBarStyle: "black-translucent"`.
  4. **`manifest.ts`:** los dos colores en `#1E0820`.
  5. **`sonner.tsx`:** `theme="dark"`.

- [ ] **Step 4: Run tests**
  Run: `npx vitest run src/lib/marca/colores.test.ts src/app/manifest.test.ts && npm run typecheck`
  Expected: PASS.
- [ ] **Step 5: Ver la app a ojo.** `npm run dev` y recorrer `/`, `/diseno` y `/mi-puesto`: fondo berenjena oscuro y textos legibles. Si alguna pantalla usa un color fijo claro (`bg-white`, `text-black`), anotarla para su tarea (no se arregla acá).
- [ ] **Step 6: Commit** `git commit -m "Colores de la marca nueva y app siempre oscura"`

---

### Task 2: Logo Visor TFL, firma e ícono de la app

**Files:**
- Create: `src/components/marca/logo-tfl.tsx`, `src/components/marca/logo-tfl.test.tsx`, `src/components/marca/firma.tsx`
- Modify:
  - `assets/icono.svg`
  - `src/app/icon.svg`
  - `public/icons/*.png` (regenerados)
  - `docs/marca/generar-siglas.mjs` (fondo del ícono en Berenjena)
  - `.gitignore` (agregar `docs/marca/lamina*.html`)

**Interfaces:**
- Produces:
  - `LogoTfl({ tamano = 32, conFondo = true, animado = false, className, titulo }: { tamano?: number; conFondo?: boolean; animado?: boolean; className?: string; titulo?: string }): JSX.Element`
    - Es un SVG `viewBox="0 0 120 120"` con la geometría de `docs/marca/generar-siglas.mjs`: T con toldo de 5 paños, F, L limón `M90 38V99H106`, dos esquinas del visor y el punto `#FF3B30` en (104,16).
    - Con `titulo` lleva `role="img"` y `aria-label={titulo}`; sin `titulo`, `aria-hidden`.
    - Con `animado`, el punto late (clase `logo-late`).
    - Cada pieza lleva una clase para animarla después: `logo-esq`, `logo-raya`, `logo-palo`, `logo-brazo`, `logo-ele`, `logo-rec`, `logo-rec-onda`.
  - `Firma({ tamano = "md" }: { tamano?: "sm" | "md" | "lg" })`: el logo + "tu feria **live**", con "live" en limón. Lleva `<span className="sr-only">Tu Feria Live</span>` para que se lea bien.

- [ ] **Step 1: Write the failing test** (`// @vitest-environment jsdom`, igual que `etiqueta-codigo.test.tsx`)

```tsx
it("con título se anuncia como imagen", () => {
  render(<LogoTfl titulo="Tu Feria Live" />);
  expect(screen.getByRole("img", { name: "Tu Feria Live" })).toBeTruthy();
});
it("sin título queda oculto para lectores de pantalla", () => {
  const { container } = render(<LogoTfl />);
  expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
});
it("el punto de grabar late solo si está animado", () => {
  const { container } = render(<LogoTfl animado />);
  expect(container.querySelector(".logo-rec")?.getAttribute("class")).toContain("logo-late");
});
```

- [ ] **Step 2: Run** `npx vitest run src/components/marca/logo-tfl.test.tsx` → FAIL.
- [ ] **Step 3: Implement** `LogoTfl` y `Firma`. Sumar a `globals.css` el keyframe `logo-late` (escala 1 → 0,7 → 1, 1,2 s, solo con `motion-safe`).
- [ ] **Step 4: Ícono de la app**
  1. En `generar-siglas.mjs`, el ícono sin esquinas redondeadas (`siglas-icono.svg`) pasa a fondo `#3A0E3F`.
  2. Correr `node docs/marca/generar-siglas.mjs`.
  3. Copiar `docs/marca/siglas-icono.svg` a `assets/icono.svg` y a `src/app/icon.svg`.
  4. Correr `npm run iconos`.
- [ ] **Step 5: Run** `npx vitest run src/components/marca && npx playwright test tests/e2e/pwa.spec.ts` → PASS.
- [ ] **Step 6: Commit** `git commit -m "Logo Visor TFL, firma e ícono de la app"`

---

### Task 3: Componentes base con el estilo nuevo

**Files:**
- Modify:
  - `src/components/ui/button.tsx`
  - `src/components/ui/card.tsx`
  - `src/components/ui/input.tsx`
  - `src/components/estado-vacio.tsx`
  - `src/components/aviso-sin-conexion.tsx`
- Test: `src/components/ui/button.test.tsx`

**Interfaces:**
- Produces: `buttonVariants` suma dos variantes, sin cambiar las que existen:
  - `variant: "limon"`: fondo limón, texto `#1E0820`. Es la acción principal de la feriante.
  - `variant: "vivo"`: fondo rojo vivo, texto blanco.
  - `variant: "exito"`: fondo éxito, texto `#1E0820`. Es para confirmar un pago.
  - `default` usa `--primary` (rosa).
  - Todos los botones con `rounded-2xl` y peso 800.
  - La tarjeta (`Card`) va berenjena, con `rounded-[20px]` y sin sombra gris.

- [ ] **Step 1: Test**

```tsx
it("la variante limón es la acción principal de la feriante", () => {
  render(<Button variant="limon">Nuevo código</Button>);
  expect(screen.getByRole("button", { name: "Nuevo código" }).className).toContain("bg-limon");
});
```

- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Mirar las maquetas (`feriante.html`: "+ Nuevo código" y "Salir en vivo"). `EstadoVacio` pasa a tarjeta berenjena con texto centrado.
- [ ] **Step 4: Run** `npx vitest run src/components/ui && npx playwright test tests/e2e/diseno.spec.ts` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Botones, tarjetas y campos con el estilo nuevo"`

---

### Task 4: Barra inferior

**Files:** Modify `src/components/navegacion/barra-inferior.tsx`

- [ ] **Step 1:**
  - La barra pasa a fondo `#1E0820` al 90 % con desenfoque y borde superior `#4A1550`.
  - Íconos de lucide: `House` (Inicio), `Heart` (Seguidos), `ShoppingBag` (Mis compras), `Store` (Mi puesto), `CircleUser` (Cuenta).
  - El activo va en limón y los demás en `#CDB5C8`.
  - Se mantienen los textos y los `aria-current` que ya existen.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/navegacion.spec.ts` → PASS.
- [ ] **Step 3: Commit** `git commit -m "Barra inferior con íconos y botón activo en limón"`

---

### Task 5: Cargando con el toldo y tarjetas que brillan

**Files:**
- Create: `src/components/marca/cargando.tsx`, `src/components/marca/esqueleto.tsx`, `src/components/marca/cargando.test.tsx`
- Modify:
  - `src/app/globals.css` (keyframes `toldo-ola`, `brillo-carga`)
  - los `<Suspense>` sin `fallback` de `src/app/page.tsx`, `src/app/seguidos/page.tsx`, `src/app/mis-compras/page.tsx`, `src/app/mi-puesto/page.tsx`, `src/app/mi-puesto/pedidos/page.tsx`, `src/app/mi-puesto/productos/page.tsx`, `src/app/tienda/[handle]/page.tsx`

**Interfaces:**
- Produces:
  - `Cargando({ texto }: { texto?: string })`:
    - es un toldo de 5 ondas lapacho/limón bajo una barra `#1E0820`, de 120 × 50 de `viewBox`, igual que la maqueta `animaciones-1.html`, tarjeta 2;
    - las ondas suben y bajan escalonadas 90 ms (1,1 s, infinito);
    - el contenedor lleva `role="status"`; si no hay `texto`, lleva `aria-label="Cargando"`.
  - `Esqueleto({ className }: { className?: string })`: un bloque `bg-berenjena` con el brillo `brillo-carga` (1,4 s lineal) y `aria-hidden`.

- [ ] **Step 1: Test**

```tsx
it("anuncia que está cargando", () => {
  render(<Cargando texto="Buscando puestos en vivo…" />);
  expect(screen.getByRole("status").textContent).toContain("Buscando puestos en vivo…");
});
it("sin texto igual se anuncia", () => {
  render(<Cargando />);
  expect(screen.getByRole("status", { name: "Cargando" })).toBeTruthy();
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.**
  - Cada `Suspense` de las páginas listadas recibe `fallback`. En listas, 3 `Esqueleto` con la altura de una tarjeta. En las páginas de un solo bloque, `<Cargando />` centrado.
  - Con `prefers-reduced-motion: reduce`, las ondas y el brillo quedan quietos.
- [ ] **Step 4: Run** `npx vitest run src/components/marca && npx playwright test tests/e2e/inicio.spec.ts tests/e2e/mis-compras.spec.ts` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Cargando con el toldo y tarjetas que brillan mientras cargan"`

---

### Task 6: EN VIVO con el logo y aro que gira

**Files:**
- Modify: `src/components/marca/en-vivo.tsx`, `src/app/globals.css`
- Create: `src/components/marca/aro-vivo.tsx`, `src/components/marca/en-vivo.test.tsx`

**Interfaces:**
- Produces:
  - `EnVivo({ chico = false, tiempo }: { chico?: boolean; tiempo?: string })`:
    - es la píldora roja con `LogoTfl` chico (fondo `#1E0820`, `animado`) y el texto "EN VIVO";
    - si llega `tiempo`, dice "EN VIVO · {tiempo}";
    - **el texto "EN VIVO" no cambia**.
  - `AroVivo({ enVivo, children, tamano = 58 }: { enVivo: boolean; children: React.ReactNode; tamano?: number })`:
    - es un círculo con borde de 3 px;
    - si `enVivo`, el borde es un `conic-gradient` lapacho/limón que gira (3 s, lineal) y el contenido gira al revés para quedar quieto;
    - si no, el borde va en `#4A1550`.

- [ ] **Step 1: Test.** `EnVivo` sin tiempo muestra "EN VIVO". `EnVivo tiempo="12:34"` muestra "EN VIVO · 12:34".
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npx vitest run src/components/marca && npx playwright test tests/e2e/sala-vivo.spec.ts` → PASS.
- [ ] **Step 5: Commit** `git commit -m "EN VIVO con el logo y aro que gira en los puestos en vivo"`

---

### Task 7: Reconectando: el visor busca foco

**Files:**
- Create: `src/components/marca/buscando-foco.tsx`, `src/components/marca/buscando-foco.test.tsx`
- Modify: `src/components/vivos/sala-vivo.tsx:138-140`, `src/app/globals.css`

**Interfaces:**
- Produces: `BuscandoFoco({ texto, fotoPath }: { texto: string; fotoPath: string | null })`:
  - muestra la foto (componente `Foto` de `src/components/fotos/foto.tsx`, tamaño grande) o, si es `null`, un degradado `#E0549A → #3A0E3F`;
  - encima van cuatro esquinas de visor (la de abajo a la derecha en limón) que se acercan 10 px y vuelven (2,4 s), y un punto que titila entre `#8A7A83` y `#FF3B30` (escalonado de 1,2 s);
  - el `texto` va centrado y visible, con `role="status"`;
  - la foto **no** se desenfoca (*regla de rendimiento*): solo se mueven las esquinas.

- [ ] **Step 1: Test.** `render(<BuscandoFoco texto="Romi vuelve en un momento" fotoPath={null} />)` tiene `getByRole("status")` con ese texto y ninguna `<img>`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** y usarlo en la sala:
  - en `vuelve-pronto` y `reconectando-feriante`, con los **mismos textos de hoy** (`{tienda.name} vuelve en un momento` y `{tienda.name} se está reconectando`) y la portada o el avatar de la tienda como foto;
  - "Reconectando…" (corte de la compradora) queda como cartel simple con los colores nuevos.
- [ ] **Step 4: Run** `npx vitest run src/components/marca && npx playwright test tests/e2e/mala-senal.spec.ts tests/e2e/sala-vivo.spec.ts` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Reconectando: el visor busca foco sobre la foto del puesto"`

---

### Task 8: Apertura de la app

**Files:**
- Create: `src/lib/marca/apertura.ts`, `src/lib/marca/apertura.test.ts`, `src/components/marca/apertura.tsx`, `tests/e2e/apertura.spec.ts`
- Modify: `src/app/layout.tsx`, `src/app/globals.css`

**Interfaces:**
- Produces:
  - `CLAVE_APERTURA = "tfl-apertura"`
  - `hoyEnTucuman(ahora: Date): string`: devuelve `"AAAA-MM-DD"` en `America/Argentina/Tucuman`.
  - `debeMostrarApertura({ guardado, hoy, webdriver, reducirMovimiento }: { guardado: string | null; hoy: string; webdriver: boolean; reducirMovimiento: boolean }): boolean`
  - `Apertura()`: componente de cliente. Al montarse decide con `debeMostrarApertura` (`localStorage`, `navigator.webdriver` y `matchMedia("(prefers-reduced-motion: reduce)")`).
    - Si corresponde, guarda `hoy` y muestra una capa fija a pantalla completa, fondo `#3A0E3F` con brillo radial `rgba(224,84,154,.28)`.
    - Adentro, `LogoTfl` grande con la secuencia de `animaciones-2.html` (tarjeta 1, tiempos de esa maqueta) y "tu feria live" debajo.
    - Se va sola a los 2000 ms (salida de opacidad 200 ms) o al tocar en cualquier lado.
    - Tiene `aria-hidden="true"`: es decoración.

- [ ] **Step 1: Tests**

```ts
it.each([
  [{ guardado: null, hoy: "2026-12-11", webdriver: false, reducirMovimiento: false }, true],
  [{ guardado: "2026-12-11", hoy: "2026-12-11", webdriver: false, reducirMovimiento: false }, false],
  [{ guardado: "2026-12-10", hoy: "2026-12-11", webdriver: false, reducirMovimiento: false }, true],
  [{ guardado: null, hoy: "2026-12-11", webdriver: true, reducirMovimiento: false }, false],
  [{ guardado: null, hoy: "2026-12-11", webdriver: false, reducirMovimiento: true }, false],
])("debeMostrarApertura(%o) = %s", (e, esperado) => expect(debeMostrarApertura(e)).toBe(esperado));

it("el día cambia a medianoche de Tucumán, no de UTC", () => {
  expect(hoyEnTucuman(new Date("2026-12-12T02:30:00Z"))).toBe("2026-12-11");
  expect(hoyEnTucuman(new Date("2026-12-12T03:30:00Z"))).toBe("2026-12-12");
});
```

```ts
// tests/e2e/apertura.spec.ts
test("la apertura sale una vez por día y se saltea tocando", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await page.goto("/");
  const capa = page.getByTestId("apertura");
  await expect(capa).toBeVisible();
  await capa.click();
  await expect(capa).toBeHidden();
  await page.reload();
  await expect(capa).toBeHidden();
});
test("con reducir movimiento no hay apertura", async ({ browser }) => {
  const contexto = await browser.newContext({ reducedMotion: "reduce" });
  const page = await contexto.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await page.goto("/");
  await expect(page.getByTestId("apertura")).toHaveCount(0);
  await contexto.close();
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/marca/apertura.test.ts` → FAIL. **Step 3: Implement** y montar `<Apertura />` primero dentro de `<body>` en `layout.tsx`.
- [ ] **Step 4: Run** `npx vitest run src/lib/marca && npx playwright test tests/e2e/apertura.spec.ts tests/e2e/inicio.spec.ts` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Apertura de la app con el logo, una vez por día"`

---

### Task 9: "¡Ganaste!": la foto

**Files:**
- Create: `src/components/codigos/ganaste-foto.tsx`, `src/components/codigos/ganaste-foto.test.tsx`
- Modify:
  - `src/components/codigos/panel-pago.tsx` (reemplazar `Festejo` y la constante `CONFETI`)
  - `src/components/codigos/cartel-ganadora.tsx` (colores)
  - `src/app/globals.css` (quitar `festejo-*` y sumar `ganaste-*`)

**Interfaces:**
- Produces: `GanasteFoto({ fotoPath, etiqueta, precioCentavos }: { fotoPath: string | null; etiqueta: string; precioCentavos: number })`. Es la escena de `animaciones-2.html`, versión A, con sus tiempos:
  - las esquinas del visor se cierran;
  - flash blanco;
  - foto instantánea (marco blanco, foto del código o degradado lapacho si es `null`), girada −4°;
  - 26 piezas de confeti con forma de onda en `#B0135F`, `#F5D90A`, `#FFFFFF` y `#FF5A8F`;
  - la píldora limón "{ETIQUETA} · {$precio}" con `formatARS`.
  - **No** lleva el título ni "Tenés … para pagar": eso sigue saliendo del `h2` y de `Cuenta` de `PasoGanaste`, que no se tocan (si se duplicara, las pruebas encontrarían el texto dos veces).
  - Todo el bloque es `aria-hidden`: lo que importa ya lo dicen el `h2` y `Cuenta`.

- [ ] **Step 1: Test.** Con `fotoPath={null}` no hay `<img>` y aparece "ROJO · $8.000". Con foto, hay una `<img>`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.**
  - En `PasoGanaste`, cuando `festejar` sea verdadero se muestra `GanasteFoto` en lugar de `Festejo`; si no, la foto quieta sin animación.
  - El panel de pago pasa a fondo `#3A0E3F`.
  - `cartel-ganadora.tsx` pasa a fondo `#1E0820`/85 % con borde limón; el texto no cambia.
- [ ] **Step 4: Run** `npx vitest run src/components/codigos && npx playwright test tests/e2e/pago.spec.ts tests/e2e/codigo-completo.spec.ts` → PASS.
- [ ] **Step 5: Commit** `git commit -m "¡Ganaste!: la prenda queda como foto con confeti de toldo"`

---

### Task 10: Inicio

**Files:**
- Create: `src/lib/marca/carrusel.ts`, `src/lib/marca/carrusel.test.ts`, `src/components/vivos/carrusel-vivos.tsx`, `src/components/tiendas/fila-seguidos.tsx`
- Modify:
  - `src/app/page.tsx`
  - `src/components/vivos/vivos-ahora.tsx`
  - `src/components/vivos/tarjeta-vivo.tsx`
  - `src/components/tiendas/tarjeta-puesto.tsx`
  - `src/lib/vivos/datos.ts` (sumar `photo_path` al `codigo` de `VivoEnPortada` y a su consulta)
- Test: `tests/e2e/inicio.spec.ts` (sumar casos)

**Interfaces:**
- Produces:
  - `indiceVisible(scrollLeft: number, paso: number, total: number): number`: redondea `scrollLeft / paso` y lo limita a `[0, total-1]`.
  - `siguiente(indice: number, total: number): number`: vuelve a 0 después del último.
  - `CarruselVivos({ items }: { items: React.ReactNode[] })`:
    - con 1 ítem lo muestra solo, sin puntitos;
    - con 2 o más, usa `overflow-x-auto` + `snap-x snap-mandatory` y puntitos (el activo es una píldora limón de 20 px);
    - avanza solo cada **3000 ms** con `scrollTo({ behavior: "smooth" })`;
    - deja de avanzar para siempre después del primer `pointerdown` o `touchstart`;
    - no avanza solo con "reducir movimiento".
  - `FilaSeguidos({ puestos }: { puestos: { handle: string; name: string; avatar_path: string | null; enVivo: boolean }[] })`:
    - es una fila horizontal de `AroVivo` + nombre, con link a `/@handle`;
    - no se muestra si la lista está vacía.
  - `VivoEnPortada["codigo"]` pasa a `{ label: string; price_cents: number; photo_path: string | null } | null`.

- [ ] **Step 1: Unit tests**

```ts
expect(indiceVisible(0, 226, 3)).toBe(0);
expect(indiceVisible(230, 226, 3)).toBe(1);
expect(indiceVisible(9999, 226, 3)).toBe(2);
expect(siguiente(2, 3)).toBe(0);
expect(siguiente(0, 1)).toBe(0);
```

- [ ] **Step 2: Run** `npx vitest run src/lib/marca/carrusel.test.ts` → FAIL. **Step 3: Implement** según la maqueta `compradora.html` (Inicio):
  - **Cabecera:** `Firma` + avatar. El `h1` sigue con nombre accesible "Tu Feria Live": se usa `Firma` dentro del `h1`.
  - **Eslogan** visible debajo, en texto suave.
  - **`FilaSeguidos`:** con los puestos de `idsSeguidos`, y `enVivo` según `puestosTransmitiendo`.
  - **"En vivo ahora":** título con punto rojo que late y `CarruselVivos` con `TarjetaVivo` vertical de 214 × 300 px.
    - De fondo va la foto del código (`photo_path`); si no hay, `cover_path`; si no, un degradado berenjena con el avatar al centro.
    - Arriba, `EnVivo chico` y la gente mirando. Abajo, la etiqueta del código y el nombre del puesto.
  - **Sin vivos,** el texto de siempre.
  - **"Puestos":** `TarjetaPuesto` en tarjeta berenjena, con miniatura de 56 px, nombre, estado y `BotonSeguir`.
- [ ] **Step 4: E2E** (en `inicio.spec.ts`, dentro de "con un vivo"):

```ts
test("con un solo vivo no hay carrusel", async ({ page }) => {
  // abrir el vivo como en "la tarjeta muestra el código…"
  await page.goto("/");
  await expect(page.getByTestId("carrusel-puntos")).toHaveCount(0);
});
test("un nombre de puesto larguísimo no desborda", async ({ page }) => {
  // poner name = "Mica " + "Portada".repeat(12) con clienteAdmin y abrir el vivo
  await page.goto("/");
  const desborda = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(desborda).toBe(false);
});
```

- [ ] **Step 5: Run** `npx vitest run && npx playwright test tests/e2e/inicio.spec.ts tests/e2e/navegacion.spec.ts` → PASS.
- [ ] **Step 6: Commit** `git commit -m "Inicio: firma, puestos seguidos y carrusel de vivos"`

---

### Task 11: Sala del vivo

**Files:**
- Modify:
  - `src/components/vivos/sala-vivo.tsx`
  - `src/components/codigos/codigo-activo.tsx`
  - `src/components/codigos/codigos-sala.tsx`
  - `src/components/chat/chat-sala.tsx`
  - `src/components/chat/burbuja.tsx`
- Test: `tests/e2e/sala-vivo.spec.ts` (sumar el caso de nombre largo)

- [ ] **Step 1: Implement** según `compradora.html` (Sala):
  - **Barra de arriba:** avatar con borde limón, nombre (una línea, cortado con "…") y gente mirando; `EnVivo` y botón cerrar redondo.
  - **Cartel del código:** fondo `#1E0820` al 78 % con desenfoque, borde limón al 50 %, miniatura de 48 px, la palabra en limón y el precio. Usar `EtiquetaCodigo` si encaja.
  - **Chat:** flota abajo a la izquierda, sin fondo de burbuja, con `mask-image` que lo desvanece hacia arriba. Cuando un mensaje es igual al código activo (misma normalización que el detector de reclamos), la palabra va en píldora limón.
  - **Campo de escribir:** píldora translúcida y botón de enviar limón redondo (ícono `SendHorizontal`).
  - **Se mantienen** todos los textos, placeholders y nombres accesibles de hoy.
- [ ] **Step 2: E2E.** Una tienda con nombre de 80 letras: en la sala no hay desborde horizontal (misma evaluación que en Task 10).
- [ ] **Step 3: Run** `npx playwright test tests/e2e/sala-vivo.spec.ts tests/e2e/chat-sala.spec.ts tests/e2e/codigo-sala.spec.ts` → PASS.
- [ ] **Step 4: Commit** `git commit -m "Sala del vivo con el estilo Vidriera"`

---

### Task 12: Tienda, producto, Mis compras y pantallas sueltas de la compradora

**Files:**
- Modify:
  - `src/app/tienda/[handle]/page.tsx` y `src/app/tienda/[handle]/p/[id]/page.tsx`
  - `src/app/mis-compras/page.tsx`
  - `src/components/codigos/lista-mis-compras.tsx`, `panel-pago.tsx` (resto del panel), `pagos-sala.tsx`, `pagos-terminado.tsx`
  - `src/app/seguidos/page.tsx`, `src/app/cuenta/page.tsx`, `src/app/invitacion/[token]/page.tsx`
  - `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`
  - `src/components/vivos/espera-feria.tsx` (colores a la paleta nueva; su animación se queda)

- [ ] **Step 1: Implement** con el sistema del spec §7:
  - **Tienda:** portada de 160 px con degradado hacia el fondo, avatar de 64 px superpuesto, Seguir y catálogo en grilla de 2 columnas con foto cuadrada `rounded-2xl`.
  - **Producto:** fotos en un carrusel `scroll-snap` sin avance automático (hasta 4), con puntitos (reusar el CSS de `CarruselVivos` con una prop `automatico={false}`).
  - **Mis compras:** tarjetas por pedido con etiqueta de estado. Los colores salen de un solo mapa `COLOR_ESTADO` en `src/lib/codigos/textos.ts` (verde pagado, limón por pagar/informado/en revisión, gris vencido/anulado) que comparte la Task 15.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/tienda-publica.spec.ts tests/e2e/mis-compras.spec.ts tests/e2e/pago.spec.ts tests/e2e/login.spec.ts` → PASS.
- [ ] **Step 3: Commit** `git commit -m "Tienda, producto, Mis compras y pantallas sueltas con el estilo nuevo"`

---

### Task 13: Mi puesto

**Files:**
- Create: `tests/integracion/resumen-puesto.test.ts`
- Modify: `src/app/mi-puesto/page.tsx`, `src/lib/tiendas/datos.ts`, `src/app/mi-puesto/personas-silenciadas.tsx` (colores)

**Interfaces:**
- Produces: `resumenPuesto(supabase: SupabaseClient, storeId: string): Promise<{ seguidoras: number | null; vendidas: number; pagosParaRevisar: number; productos: number }>`. Usa consultas `count: "exact", head: true` sobre tablas existentes:
  - `follows` → seguidoras;
  - `orders` con estado `pagado` → vendidas;
  - `orders` con estado `pago_informado` o `en_revision` → pagos para revisar;
  - `products` → productos.

  Si RLS no deja a la dueña contar `follows`, `seguidoras` es `null` y la pantalla no lo muestra. **No se crea ninguna función ni permiso nuevo** (spec §8).

- [ ] **Step 1: Test de integración.** Una tienda de prueba con 1 producto y un pedido `pagado`, leída con el cliente de la dueña: `productos === 1`, `vendidas === 1`, `pagosParaRevisar === 0`.
- [ ] **Step 2: Run** `npm run test:integracion -- resumen-puesto` → FAIL. **Step 3: Implement** y la pantalla según `feriante.html` (Mi puesto):
  - portada + avatar + nombre + @usuario (+ seguidoras si no es `null`);
  - botón grande `variant="vivo"` con brillo que pasa (keyframe de opacidad/traslado, 2,6 s), que dice "Salir en vivo" o "Volver a tu vivo";
  - "Avisar por WhatsApp";
  - 3 tarjetas de número (la de pagos para revisar en limón si es > 0);
  - grilla 2×2 de accesos (Pedidos con contador, Mis productos, Mi tienda, Ver mi tienda) con íconos lucide;
  - personas silenciadas abajo.
  - Se mantienen los textos de los enlaces.
- [ ] **Step 4: Run** `npm run test:integracion -- resumen-puesto && npx playwright test tests/e2e/mi-tienda.spec.ts tests/e2e/silenciadas.spec.ts tests/e2e/abrir-puesto.spec.ts` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Mi puesto: portada, Salir en vivo y resumen del puesto"`

---

### Task 14: Estudio (transmitiendo)

**Files:**
- Modify:
  - `src/components/vivos/estudio-vivo.tsx`
  - `src/components/codigos/codigos-estudio.tsx`
  - `src/components/codigos/tarjeta-codigo.tsx`
  - `src/components/codigos/indicador-voz.tsx`
  - `src/components/codigos/panel-codigo.tsx`
  - `src/components/codigos/panel-dar-prenda.tsx`
  - `src/components/chat/chat-estudio.tsx`
  - `src/components/chat/panel-moderar.tsx`

- [ ] **Step 1: Implement** según `feriante.html` (Estudio):
  - **Arriba:** `EnVivo tiempo={…}` con el tiempo en vivo que ya se calcula, gente mirando y "Terminar" (mismo nombre accesible de hoy).
  - **Botones de cámara y sonido:** redondos translúcidos a la derecha.
  - **Código en pantalla:** tarjeta con borde limón, miniatura, palabra, precio y "N/M vendidas".
  - **Aviso de ganadora:** píldora `bg-exito`.
  - **Voz:** el indicador suma 4 barritas limón que suben y bajan (escala Y, 0,9 s) mientras escucha, y sigue mostrando "Escuché: «…»".
  - **Abajo:** "+ Nuevo código" en `variant="limon"` a todo el ancho y debajo, en dos columnas, "Darle una prenda" y "Pedidos" con su contador.
  - **El cartel grande de "código ya usado"** pasa a fondo `#3A0E3F` con borde limón.
  - Ningún texto cambia.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/estudio-vivo.spec.ts tests/e2e/codigo-estudio.spec.ts tests/e2e/chat-estudio.spec.ts tests/e2e/dar-prenda.spec.ts` → PASS (las dos pruebas inestables conocidas se repiten solas si fallan por tiempo).
- [ ] **Step 3: Commit** `git commit -m "Estudio de la feriante con el estilo nuevo"`

---

### Task 15: Pedidos de la feriante

**Files:** Modify `src/app/mi-puesto/pedidos/page.tsx`, `src/components/codigos/pedidos-vivo.tsx`

- [ ] **Step 1: Implement** según `feriante.html` (Pedidos):
  - **"Pagos para revisar"** primero, con contador limón. Cada tarjeta lleva borde limón, la miniatura, quién y qué código, el monto, el comprobante grande y tocable (ya existe la URL firmada) y los dos botones de hoy, grandes y del mismo tamaño (`variant="exito"` para confirmar).
  - **Después, un bloque por vivo:** cantidad de prendas, compradoras y total.
  - **Cada pedido** con la etiqueta de color de `COLOR_ESTADO` (Task 12).
  - Los textos de estados y botones no cambian.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/pedidos-feriante.spec.ts tests/e2e/pago.spec.ts` → PASS.
- [ ] **Step 3: Commit** `git commit -m "Pedidos de la feriante con pagos para revisar primero"`

---

### Task 16: Armar el puesto, Mi tienda, productos y /diseno

**Files:**
- Modify:
  - `src/app/mi-puesto/armar/page.tsx`
  - `src/app/mi-puesto/tienda/page.tsx`
  - `src/app/mi-puesto/productos/**`
  - `src/components/tiendas/*.tsx` (formularios)
  - `src/components/fotos/selector-fotos.tsx`
  - `src/app/diseno/page.tsx`
  - `src/app/admin/*` (solo si quedó algún color fijo claro)

- [ ] **Step 1: Implement.**
  - **Recorrido de armar:** barra de progreso de 4 tramos arriba (lleno = limón).
  - **Formularios:** campos sobre berenjena con borde `#4A1550` y foco rosa.
  - **`/diseno`:** muestra la paleta nueva, `LogoTfl`, `Firma`, `Cargando`, `Esqueleto`, `EnVivo`, `AroVivo`, `BuscandoFoco` y `GanasteFoto`, con un botón para repetir la apertura (borra `CLAVE_APERTURA` y recarga).
- [ ] **Step 2: Run** `npx playwright test tests/e2e/productos.spec.ts tests/e2e/abrir-puesto.spec.ts tests/e2e/mi-tienda.spec.ts tests/e2e/diseno.spec.ts tests/e2e/admin.spec.ts` → PASS.
- [ ] **Step 3: Commit** `git commit -m "Armar el puesto, productos, Mi tienda y muestra de diseño con el estilo nuevo"`

---

### Task 17: Verificación final y guía

**Files:** Modify `CLAUDE.md` (§2 Marca: logo Visor TFL y paleta; §4: app siempre oscura; §11: sacar el pendiente de la animación de reconexión, ya hecha; §13: `src/components/marca/` y `src/lib/marca/`).

- [ ] **Step 1:** Run `npm run typecheck && npm run lint && npm test && npm run test:e2e` → todo en verde (repetir solas las pruebas inestables conocidas).
- [ ] **Step 2:** Buscar colores fijos que quedaron: `grep -rnE "bg-white|text-black|#ffffff|bg-background/|prefers-color-scheme" src`. Cada resultado se justifica o se corrige.
- [ ] **Step 3:** Actualizar `CLAUDE.md` y commit `git commit -m "Guía: identidad nueva y dónde están las piezas de marca"`.
- [ ] **Step 4:** Avisar al dueño para la prueba en celulares reales (Android e iPhone): al sol, con "reducir movimiento" y en un celular de gama media. **No se une a `main` sin su prueba y su pedido.**

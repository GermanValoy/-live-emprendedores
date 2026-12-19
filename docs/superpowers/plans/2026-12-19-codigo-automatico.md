# Código por voz que se lanza solo — plan

**Spec:** `docs/superpowers/specs/2026-12-19-codigo-automatico-design.md`
**Rama:** `fase-1-codigo-automatico`. Lo ejecuto en esta sesión, con TDD.

## Tarea 1: aviso de repetido con precio

- `src/components/codigos/use-voz.ts`, `armarBorrador`: una palabra usada da `{ repetida }` siempre que se diga con precio. Da `null` solo si es la del código activo y viene sin precio.
- `use-voz.test.ts`: el código activo con el mismo precio pasa a dar `{ repetida: "ROJO" }` (para "ocho mil, código rojo" y para "por ocho mil, código Rojo."). "¡acuérdense, código ROJO!" sigue dando `null`.

## Tarea 2: `voz_lanzar_ms` en `code_config`

- `src/db/schema.ts`: `vozLanzarMs: integer("voz_lanzar_ms").notNull().default(5000)`.
- `npm run db:generate`, más la migración `seguridad_voz_lanzar` con `CHECK (voz_lanzar_ms BETWEEN 1000 AND 30000)`.
- `npm run db:migrate` en la base de pruebas.
- Se suma a `ConfigCodigo` y al `select` de `obtenerConfigCodigo`.
- `mi-puesto/vivo/page.tsx` lo pasa al estudio como `lanzarSoloMs` y llega hasta `PanelCodigo`.

## Tarea 3: cuenta regresiva en `PanelCodigo`

- Prop nueva `lanzarSoloMs?: number`. La cuenta solo corre si el cartel vino de la voz (`inicial.porVoz`) y llega ese número.
- Prop nueva `alDescartarSolo(falta: "precio" | "palabra" | "precio y palabra"): void`.
- Cualquier `pointerdown` o `keydown` dentro del cartel frena la cuenta.
- Al llegar a cero:
  - si el cartel está listo → lanza, igual que el botón;
  - si no → `alDescartarSolo`.
- La vista muestra "Se lanza en N…" y una barra. Con reducir movimiento, la barra no se anima, pero el número sí cambia.
- `CodigosEstudio`: `alDescartarSolo` cierra el cartel y avisa con `toast("No se lanzó: faltó el … Decilo de nuevo.")`.
- Pruebas (`panel-codigo.test.tsx`, con relojes falsos):
  - lanza solo con precio y palabra;
  - descarta y avisa si falta el precio;
  - tocar el cartel frena la cuenta;
  - el cartel de "+ Código" (`porVoz: false`) no cuenta.

## Tarea 4: verificación y documentos

- lint, typecheck, vitest, build.
- Playwright del estudio y de los códigos.
- `CLAUDE.md`: estado, `code_config` y migraciones hasta la nueva.

ALTER TABLE "code_config" ALTER COLUMN "voz_maximo_ms" SET DEFAULT 7000;--> statement-breakpoint
-- La frase más larga de la voz baja de 12 a 7 s: con ruido de fondo el detector no oye silencio y mandaba
-- 12 s de audio mezclado (lo vio el dueño al probar, 2026-11-21). Ya se había cambiado a mano en la base.
UPDATE "code_config" SET "voz_maximo_ms" = 7000 WHERE "id" = 1;

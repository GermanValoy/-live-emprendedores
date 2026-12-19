-- La cuenta regresiva del cartel de la voz: entre 1 y 30 segundos.
-- code_config ya no se lee desde el navegador (0018): la columna nueva hereda eso.
ALTER TABLE public.code_config
  ADD CONSTRAINT code_config_voz_lanzar CHECK (voz_lanzar_ms BETWEEN 1000 AND 30000);

-- Privacidad del vivo: desde el navegador solo se leen las columnas públicas de live_sessions.
-- Quedan ocultas device_id (el celular de la feriante), ended_by (qué administración cortó el vivo)
-- y los contadores de señales (signal_window_start, signal_count). La política "Vivos públicos" no cambia.
REVOKE SELECT ON public.live_sessions FROM anon, authenticated;
--> statement-breakpoint
GRANT SELECT (id, store_id, whep_url, started_at, ended_at, end_reason, last_signal_at, away_since, muted, viewers, peak_viewers)
  ON public.live_sessions TO anon, authenticated;
--> statement-breakpoint

-- El estudio pregunta si el vivo sigue siendo de este celular (sin poder leer device_id).
-- Falso si quien pregunta no es la dueña, si el celular es otro o si el vivo no existe.
CREATE FUNCTION public.vivo_es_de_este_celular(p_vivo uuid, p_device uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.live_sessions
    WHERE id = p_vivo AND device_id = p_device AND public.es_duena_de(store_id)
  );
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.vivo_es_de_este_celular(uuid, uuid) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.vivo_es_de_este_celular(uuid, uuid) TO authenticated;

-- La feriante acepta los términos al abrir su puesto: se guarda cuándo y qué versión.
CREATE FUNCTION public.canjear_invitacion(
  p_token text, p_handle text, p_name text, p_category text, p_zone text, p_terms_version text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_inv public.invitations%ROWTYPE;
  v_store uuid;
  v_restriccion text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'sin_sesion' USING ERRCODE = 'P0001'; END IF;
  IF p_terms_version IS NULL OR btrim(p_terms_version) = '' THEN
    RAISE EXCEPTION 'terminos_sin_aceptar' USING ERRCODE = 'P0001';
  END IF;
  SELECT * INTO v_inv FROM public.invitations WHERE token = p_token FOR UPDATE;
  IF NOT FOUND OR v_inv.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'invitacion_invalida' USING ERRCODE = 'P0001'; END IF;
  IF v_inv.used_at IS NOT NULL THEN RAISE EXCEPTION 'invitacion_usada' USING ERRCODE = 'P0001'; END IF;
  IF v_inv.expires_at < now() THEN RAISE EXCEPTION 'invitacion_vencida' USING ERRCODE = 'P0001'; END IF;
  IF EXISTS (SELECT 1 FROM public.stores WHERE owner_id = v_uid) THEN
    RAISE EXCEPTION 'ya_tiene_tienda' USING ERRCODE = 'P0001';
  END IF;
  BEGIN
    INSERT INTO public.stores (owner_id, handle, name, category, zone, onboarding_step)
    VALUES (v_uid, lower(btrim(p_handle)), btrim(p_name), btrim(p_category), btrim(p_zone), 2)
    RETURNING id INTO v_store;
  EXCEPTION
    WHEN unique_violation THEN
      GET STACKED DIAGNOSTICS v_restriccion = CONSTRAINT_NAME;
      IF v_restriccion = 'stores_owner_id_unique' THEN
        RAISE EXCEPTION 'ya_tiene_tienda' USING ERRCODE = 'P0001';
      END IF;
      RAISE EXCEPTION 'handle_tomado' USING ERRCODE = 'P0001';
    WHEN check_violation THEN
      RAISE EXCEPTION 'handle_invalido' USING ERRCODE = 'P0001';
  END;
  INSERT INTO public.store_private_info (store_id, terms_accepted_at, terms_version)
  VALUES (v_store, now(), btrim(p_terms_version));
  UPDATE public.invitations SET used_by = v_uid, used_at = now() WHERE id = v_inv.id;
  RETURN v_store;
END;
$$;
--> statement-breakpoint
DROP FUNCTION public.canjear_invitacion(text, text, text, text, text);
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.canjear_invitacion(text, text, text, text, text, text) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.canjear_invitacion(text, text, text, text, text, text) TO authenticated;
--> statement-breakpoint
-- La dueña puede editar sus datos de cobro, pero no su aceptación de los términos.
CREATE FUNCTION public.proteger_aceptacion_terminos() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.terms_accepted_at := OLD.terms_accepted_at;
  NEW.terms_version := OLD.terms_version;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.proteger_aceptacion_terminos() FROM PUBLIC;
--> statement-breakpoint
CREATE TRIGGER proteger_terminos BEFORE UPDATE ON public.store_private_info
  FOR EACH ROW EXECUTE FUNCTION public.proteger_aceptacion_terminos();

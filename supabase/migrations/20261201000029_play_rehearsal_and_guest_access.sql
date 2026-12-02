BEGIN;

-- El PIN ya validado queda asociado al usuario anónimo y se reutiliza en rutas
-- posteriores. Un usuario sin esa concesión todavía debe validar el PIN.
CREATE OR REPLACE FUNCTION public.validate_and_grant_guest_access(
  p_slug TEXT, p_pin TEXT DEFAULT NULL
)
RETURNS TABLE (
  event_id UUID, slug TEXT, title TEXT, subtitle TEXT, event_type TEXT, status TEXT,
  event_date TIMESTAMPTZ, timezone TEXT, venue_name TEXT, venue_address TEXT,
  maps_url TEXT, dress_code TEXT, template_id TEXT, theme_config JSONB,
  enabled_modules JSONB, published_config JSONB, published_version INTEGER,
  require_guest_pin BOOLEAN, access_granted BOOLEAN
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
#variable_conflict use_column
DECLARE
  v_event public.events%ROWTYPE;
  v_pin_hash TEXT;
  v_input_hash TEXT;
  v_safe_config JSONB;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Se requiere una sesión autenticada (o anónima) para validar acceso al evento.';
  END IF;
  SELECT * INTO v_event FROM public.events e
  WHERE e.slug=lower(trim(p_slug)) AND e.status IN ('published','live')
    AND e.published_config IS NOT NULL;
  IF NOT FOUND THEN RETURN; END IF;

  IF v_event.require_guest_pin
     AND NOT public.has_event_guest_access(v_event.id) THEN
    SELECT ess.access_pin_hash INTO v_pin_hash
    FROM public.event_security_settings ess WHERE ess.event_id=v_event.id;
    IF v_pin_hash IS NOT NULL THEN
      IF p_pin IS NULL OR length(trim(p_pin))=0 THEN
        RETURN QUERY SELECT v_event.id,v_event.slug,v_event.title,v_event.subtitle,
          v_event.event_type,v_event.status,v_event.event_date,v_event.timezone,
          ''::TEXT,''::TEXT,''::TEXT,''::TEXT,v_event.template_id,v_event.theme_config,
          '{}'::jsonb,NULL::jsonb,v_event.published_version,TRUE,FALSE;
        RETURN;
      END IF;
      v_input_hash:=encode(extensions.digest(trim(p_pin),'sha256'),'hex');
      IF v_input_hash<>v_pin_hash THEN RAISE EXCEPTION 'PIN de acceso incorrecto.'; END IF;
    END IF;
  END IF;

  INSERT INTO public.event_guest_access AS ega(event_id,user_id)
  VALUES(v_event.id,auth.uid()) ON CONFLICT(event_id,user_id) DO NOTHING;
  v_safe_config:=public.sanitize_public_invitation_config(v_event.published_config);
  RETURN QUERY SELECT v_event.id,v_event.slug,v_event.title,v_event.subtitle,
    v_event.event_type,v_event.status,v_event.event_date,v_event.timezone,
    v_event.venue_name,v_event.venue_address,v_event.maps_url,v_event.dress_code,
    v_event.template_id,v_event.theme_config,v_event.enabled_modules,v_safe_config,
    v_event.published_version,v_event.require_guest_pin,TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_and_grant_guest_access(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.validate_and_grant_guest_access(text,text) TO authenticated;

-- Pase efímero, de un solo uso, para transferir una autorización PIN ya validada
-- entre la sesión pública y la sesión aislada de Aurevia Play.
CREATE TABLE IF NOT EXISTS public.play_event_access_handoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.play_event_access_handoffs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.play_event_access_handoffs FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.play_individual_create_access_handoff(p_event_id UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  raw_token TEXT := encode(extensions.gen_random_bytes(32),'hex');
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_event_guest_access(p_event_id) THEN
    RAISE EXCEPTION 'Acceso al evento requerido' USING ERRCODE='42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.events e JOIN public.play_individual_events p ON p.event_id=e.id
    WHERE e.id=p_event_id AND e.status IN ('published','live')
      AND p.enabled AND p.content_ready AND p.starts_at<=clock_timestamp()
      AND (p.closes_at IS NULL OR p.closes_at>clock_timestamp())
  ) THEN RAISE EXCEPTION 'Aurevia Play no está disponible' USING ERRCODE='42501'; END IF;

  DELETE FROM public.play_event_access_handoffs
  WHERE expires_at<=clock_timestamp() OR consumed_at<clock_timestamp()-interval '1 day';
  INSERT INTO public.play_event_access_handoffs(event_id,token_hash,expires_at)
  VALUES(p_event_id,encode(extensions.digest(raw_token,'sha256'),'hex'),
         clock_timestamp()+interval '5 minutes');
  RETURN raw_token;
END;
$$;

CREATE FUNCTION public.play_individual_consume_access_handoff(p_slug TEXT,p_token TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE handoff_id UUID; target UUID;
BEGIN
  IF auth.uid() IS NULL OR length(coalesce(p_token,''))<>64 THEN RETURN FALSE; END IF;
  SELECT h.id,h.event_id INTO handoff_id,target
  FROM public.play_event_access_handoffs h
  JOIN public.events e ON e.id=h.event_id
  JOIN public.play_individual_events p ON p.event_id=e.id
  WHERE e.slug=lower(trim(p_slug)) AND e.status IN ('published','live')
    AND p.enabled AND p.content_ready AND p.starts_at<=clock_timestamp()
    AND h.token_hash=encode(extensions.digest(p_token,'sha256'),'hex')
    AND h.consumed_at IS NULL AND h.expires_at>clock_timestamp()
  FOR UPDATE OF h;
  IF NOT FOUND THEN RETURN FALSE; END IF;
  INSERT INTO public.event_guest_access(event_id,user_id)
  VALUES(target,auth.uid()) ON CONFLICT(event_id,user_id) DO NOTHING;
  UPDATE public.play_event_access_handoffs SET consumed_at=clock_timestamp() WHERE id=handoff_id;
  RETURN TRUE;
END;
$$;

-- Token temporal del ensayo: usa invitaciones existentes, pero solo abre eventos
-- de ensayo activos. No acepta tokens como PIN alterno en celebraciones reales.
CREATE FUNCTION public.play_individual_validate_rehearsal_pass(p_slug TEXT,p_token TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE target UUID; invitation JSONB;
BEGIN
  IF auth.uid() IS NULL THEN RETURN FALSE; END IF;
  SELECT e.id INTO target
  FROM public.events e JOIN public.play_individual_events p ON p.event_id=e.id
  WHERE e.slug=lower(trim(p_slug)) AND e.status='published' AND e.is_test_data
    AND p.rehearsal_for IS NOT NULL AND p.enabled AND p.content_ready
    AND p.starts_at<=clock_timestamp() AND p.closes_at>clock_timestamp()
    AND EXISTS (
      SELECT 1 FROM public.invitation_tokens it
      JOIN public.invitation_groups ig ON ig.id=it.group_id
      WHERE it.event_id=e.id AND it.is_active AND ig.is_test_data
        AND it.token_hash=encode(extensions.digest(coalesce(trim(p_token),''),'sha256'),'hex')
    );
  IF target IS NULL THEN RETURN FALSE; END IF;
  invitation:=public.get_guest_invitation_by_token(p_slug,p_token);
  RETURN coalesce((invitation->>'ok')::boolean,FALSE);
END;
$$;

REVOKE ALL ON FUNCTION public.play_individual_create_access_handoff(uuid),
  public.play_individual_consume_access_handoff(text,text),
  public.play_individual_validate_rehearsal_pass(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.play_individual_create_access_handoff(uuid),
  public.play_individual_consume_access_handoff(text,text),
  public.play_individual_validate_rehearsal_pass(text,text) TO authenticated;

COMMIT;

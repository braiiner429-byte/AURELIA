-- Ejecutar solo en aurevia-dev (qyjiqluwzhkyiwvfwepe). Esta prueba revierte el DDL.
BEGIN;
-- Conecta identidades anónimas con el modelo RSVP existente. No reemplaza
-- invitation_groups, guests ni rsvp_responses.
CREATE TABLE IF NOT EXISTS public.simple_rsvp_identities (
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  group_id UUID NOT NULL UNIQUE REFERENCES public.invitation_groups(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (event_id, user_id)
);

DO $$
BEGIN
  IF to_regprocedure('public.has_event_guest_access(uuid)') IS NULL
     OR to_regprocedure('public.is_event_owner(uuid)') IS NULL
     OR to_regclass('public.events') IS NULL
     OR to_regclass('public.invitation_groups') IS NULL
     OR to_regclass('public.guests') IS NULL
     OR to_regclass('public.rsvp_responses') IS NULL THEN
    RAISE EXCEPTION 'Dependencias RSVP existentes incompletas; no se instaló Guest Simple.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='events' AND column_name='rsvp_deadline')
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='events' AND column_name='published_config')
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='events' AND column_name='enabled_modules')
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='guests' AND column_name='attendance_status')
     OR NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.simple_rsvp_identities'::regclass AND contype='p') THEN
    RAISE EXCEPTION 'Esquema RSVP incompatible o tabla de identidad parcial; se revirtió la instalación.';
  END IF;
END $$;

ALTER TABLE public.simple_rsvp_identities ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.simple_rsvp_identities FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_simple_guest_rsvp(p_slug TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_group UUID;
  v_result JSONB;
  v_response JSONB;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Inicia la invitación para recuperar tu respuesta.' USING ERRCODE='42501'; END IF;
  SELECT e.* INTO v_event FROM public.events e
   WHERE e.slug=lower(trim(p_slug)) AND e.status IN ('published','live')
     AND e.published_config IS NOT NULL
     AND COALESCE((e.enabled_modules->>'rsvp')::boolean,FALSE)
     AND e.published_config #>> '{guestRsvp,mode}'='simple';
  IF NOT FOUND THEN RAISE EXCEPTION 'La confirmación sencilla no está disponible.' USING ERRCODE='42501'; END IF;
  IF NOT public.has_event_guest_access(v_event.id) THEN RAISE EXCEPTION 'Valida primero el acceso a la invitación.' USING ERRCODE='42501'; END IF;
  SELECT i.group_id INTO v_group FROM public.simple_rsvp_identities i
   WHERE i.event_id=v_event.id AND i.user_id=auth.uid();
  v_result:=jsonb_build_object(
    'deadline',v_event.rsvp_deadline,
    'deadline_passed',v_event.rsvp_deadline IS NOT NULL AND now()>v_event.rsvp_deadline,
    'thank_you_message',COALESCE(v_event.published_config #>> '{guestRsvp,thankYouMessage}','Gracias por responder. Nos alegra saber de ti.')
  );
  IF v_group IS NULL THEN RETURN v_result||jsonb_build_object('response',NULL); END IF;
  SELECT jsonb_build_object(
    'decision',r.overall_status,
    'name',COALESCE((SELECT g.full_name FROM public.guests g WHERE g.group_id=v_group AND g.role_in_group='primary' ORDER BY g.created_at LIMIT 1),i.group_name),
    'companions',COALESCE((SELECT jsonb_agg(g.full_name ORDER BY g.created_at) FROM public.guests g WHERE g.group_id=v_group AND g.role_in_group='companion'),'[]'::jsonb),
    'submitted_at',r.submitted_at
  ) INTO v_response
  FROM public.rsvp_responses r JOIN public.invitation_groups i ON i.id=r.group_id
  WHERE r.group_id=v_group AND r.event_id=v_event.id;
  RETURN v_result||jsonb_build_object('response',v_response);
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_simple_guest_rsvp(
  p_slug TEXT,
  p_name TEXT,
  p_decision TEXT,
  p_companions JSONB DEFAULT '[]'::jsonb,
  p_data_consent BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_existing UUID;
  v_group UUID;
  v_name TEXT := regexp_replace(trim(COALESCE(p_name,'')), '\s+', ' ', 'g');
  v_norm TEXT;
  v_comp JSONB;
  v_comp_name TEXT;
  v_comp_norm TEXT;
  v_count INTEGER;
  v_status TEXT;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'No fue posible crear la sesión segura.' USING ERRCODE='42501'; END IF;
  IF length(v_name) NOT BETWEEN 2 AND 140 THEN RAISE EXCEPTION 'Escribe tu nombre completo.' USING ERRCODE='22023'; END IF;
  IF COALESCE(p_decision,'') NOT IN ('confirmed','declined') THEN RAISE EXCEPTION 'Selecciona Sí asistiré o No podré asistir.' USING ERRCODE='22023'; END IF;
  IF NOT COALESCE(p_data_consent,FALSE) THEN RAISE EXCEPTION 'Acepta el aviso de tratamiento de datos para guardar la respuesta.' USING ERRCODE='22023'; END IF;
  IF p_companions IS NULL OR jsonb_typeof(p_companions)<>'array' OR jsonb_array_length(p_companions)>8 THEN RAISE EXCEPTION 'Revisa los nombres de acompañantes.' USING ERRCODE='22023'; END IF;
  IF p_decision='declined' AND jsonb_array_length(p_companions)>0 THEN RAISE EXCEPTION 'Una respuesta negativa no puede incluir acompañantes.' USING ERRCODE='22023'; END IF;

  SELECT e.* INTO v_event FROM public.events e
   WHERE e.slug=lower(trim(p_slug)) AND e.status IN ('published','live')
     AND e.published_config IS NOT NULL
     AND COALESCE((e.enabled_modules->>'rsvp')::boolean,FALSE)
     AND e.published_config #>> '{guestRsvp,mode}'='simple'
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La confirmación sencilla no está disponible.' USING ERRCODE='42501'; END IF;
  IF NOT public.has_event_guest_access(v_event.id) THEN RAISE EXCEPTION 'Valida primero el acceso a la invitación.' USING ERRCODE='42501'; END IF;
  IF v_event.rsvp_deadline IS NOT NULL AND clock_timestamp()>v_event.rsvp_deadline THEN RAISE EXCEPTION 'El plazo para confirmar ya cerró.' USING ERRCODE='22023'; END IF;
  IF jsonb_array_length(p_companions)>0 AND NOT COALESCE((v_event.published_config #>> '{guestRsvp,allowCompanions}')::boolean,FALSE) THEN RAISE EXCEPTION 'Esta celebración no permite acompañantes.' USING ERRCODE='42501'; END IF;

  -- Serializa envíos simultáneos de la misma identidad en este evento.
  PERFORM pg_advisory_xact_lock(hashtextextended(v_event.id::text||':'||auth.uid()::text,0));
  SELECT group_id INTO v_existing FROM public.simple_rsvp_identities WHERE event_id=v_event.id AND user_id=auth.uid();
  IF v_existing IS NOT NULL THEN RETURN public.get_simple_guest_rsvp(p_slug); END IF;

  IF p_decision='confirmed' AND NULLIF(v_event.published_config #>> '{guestRsvp,plannedCapacity}','') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM public.guests WHERE event_id=v_event.id AND attendance_status='confirmed';
    IF v_count+1+jsonb_array_length(p_companions)>(v_event.published_config #>> '{guestRsvp,plannedCapacity}')::integer THEN
      RAISE EXCEPTION 'Ya se completó el cupo previsto para esta celebración.' USING ERRCODE='22023';
    END IF;
  END IF;

  v_norm:=lower(v_name);
  FOR v_comp IN SELECT value FROM jsonb_array_elements(p_companions)
  LOOP
    IF jsonb_typeof(v_comp)<>'string' THEN RAISE EXCEPTION 'Cada acompañante debe tener un nombre válido.' USING ERRCODE='22023'; END IF;
    v_comp_name:=regexp_replace(trim(v_comp#>>'{}'),'\s+',' ','g');
    v_comp_norm:=lower(v_comp_name);
    IF length(v_comp_name) NOT BETWEEN 2 AND 140 OR v_comp_norm=v_norm THEN RAISE EXCEPTION 'Revisa los nombres: deben ser válidos y diferentes.' USING ERRCODE='22023'; END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements_text(p_companions) AS c(value) WHERE lower(regexp_replace(trim(c.value),'\s+',' ','g'))=v_comp_norm GROUP BY lower(regexp_replace(trim(c.value),'\s+',' ','g')) HAVING count(*)>1) THEN RAISE EXCEPTION 'Hay nombres de acompañantes repetidos.' USING ERRCODE='22023'; END IF;
  END LOOP;

  INSERT INTO public.invitation_groups(event_id,group_name,group_type,category_label,authorized_quota,is_test_data)
  VALUES(v_event.id,CASE WHEN jsonb_array_length(p_companions)=0 THEN v_name ELSE v_name||' y acompañantes' END,
    CASE WHEN jsonb_array_length(p_companions)=0 THEN 'individual' ELSE 'family' END,'RSVP web',1+jsonb_array_length(p_companions),v_event.is_test_data)
  RETURNING id INTO v_group;
  INSERT INTO public.simple_rsvp_identities(event_id,user_id,group_id) VALUES(v_event.id,auth.uid(),v_group);
  INSERT INTO public.guests(event_id,group_id,full_name,normalized_name,role_in_group,attendance_status)
  VALUES(v_event.id,v_group,v_name,v_norm,'primary',p_decision);
  IF p_decision='confirmed' THEN
    INSERT INTO public.guests(event_id,group_id,full_name,normalized_name,role_in_group,attendance_status)
    SELECT v_event.id,v_group,regexp_replace(trim(value),'\s+',' ','g'),lower(regexp_replace(trim(value),'\s+',' ','g')),'companion','confirmed'
    FROM jsonb_array_elements_text(p_companions);
  END IF;
  v_status:=p_decision;
  v_count:=CASE WHEN p_decision='confirmed' THEN 1+jsonb_array_length(p_companions) ELSE 0 END;
  INSERT INTO public.rsvp_responses(event_id,group_id,overall_status,confirmed_count,data_consent_accepted,data_consent_at,submitted_by_user_id)
  VALUES(v_event.id,v_group,v_status,v_count,TRUE,clock_timestamp(),auth.uid());
  RETURN public.get_simple_guest_rsvp(p_slug);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_correct_simple_guest_rsvp(
  p_event_id UUID,
  p_group_id UUID,
  p_decision TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_count INTEGER;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_event_owner(p_event_id) THEN RAISE EXCEPTION 'No tienes permiso para corregir esta lista.' USING ERRCODE='42501'; END IF;
  IF p_decision NOT IN ('confirmed','declined') THEN RAISE EXCEPTION 'Estado RSVP inválido.' USING ERRCODE='22023'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.simple_rsvp_identities WHERE event_id=p_event_id AND group_id=p_group_id) THEN RAISE EXCEPTION 'La respuesta sencilla no pertenece a esta celebración.' USING ERRCODE='42501'; END IF;
  UPDATE public.guests SET attendance_status=p_decision WHERE event_id=p_event_id AND group_id=p_group_id;
  SELECT count(*) INTO v_count FROM public.guests WHERE event_id=p_event_id AND group_id=p_group_id AND attendance_status='confirmed';
  UPDATE public.rsvp_responses SET overall_status=p_decision,confirmed_count=v_count,updated_at=clock_timestamp()
   WHERE event_id=p_event_id AND group_id=p_group_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_simple_guest_rsvp(TEXT), public.submit_simple_guest_rsvp(TEXT,TEXT,TEXT,JSONB,BOOLEAN), public.admin_correct_simple_guest_rsvp(UUID,UUID,TEXT) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_simple_guest_rsvp(TEXT), public.submit_simple_guest_rsvp(TEXT,TEXT,TEXT,JSONB,BOOLEAN), public.admin_correct_simple_guest_rsvp(UUID,UUID,TEXT) TO authenticated;


DO $$
DECLARE rls_on boolean;
BEGIN
 IF to_regclass('public.simple_rsvp_identities') IS NULL THEN RAISE EXCEPTION 'Falta simple_rsvp_identities'; END IF;
 SELECT relrowsecurity INTO rls_on FROM pg_class WHERE oid='public.simple_rsvp_identities'::regclass;
 IF NOT rls_on THEN RAISE EXCEPTION 'RLS no está activa'; END IF;
 IF to_regprocedure('public.get_simple_guest_rsvp(text)') IS NULL OR to_regprocedure('public.submit_simple_guest_rsvp(text,text,text,jsonb,boolean)') IS NULL OR to_regprocedure('public.admin_correct_simple_guest_rsvp(uuid,uuid,text)') IS NULL THEN RAISE EXCEPTION 'Faltan RPCs'; END IF;
 IF has_table_privilege('anon','public.simple_rsvp_identities','SELECT') OR has_table_privilege('authenticated','public.simple_rsvp_identities','SELECT') THEN RAISE EXCEPTION 'Permiso directo inesperado'; END IF;
 IF has_function_privilege('anon','public.submit_simple_guest_rsvp(text,text,text,jsonb,boolean)','EXECUTE') OR NOT has_function_privilege('authenticated','public.submit_simple_guest_rsvp(text,text,text,jsonb,boolean)','EXECUTE') THEN RAISE EXCEPTION 'Grants de envío incorrectos'; END IF;
END $$;
ROLLBACK;
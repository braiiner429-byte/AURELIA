-- Migración opcional (pendiente de autorización para aplicar en Supabase de producción)
-- Refuerza en servidor el límite individual `guestRsvp.maxPeoplePerRsvp` dentro de submit_simple_guest_rsvp,
-- conservando `guestRsvp.plannedCapacity` como aforo general de toda la celebración.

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
  v_max_per_rsvp INTEGER;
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

  -- Validar límite individual por confirmación (maxPeoplePerRsvp) si está configurado
  IF p_decision='confirmed' AND NULLIF(v_event.published_config #>> '{guestRsvp,maxPeoplePerRsvp}','') IS NOT NULL THEN
    v_max_per_rsvp := (v_event.published_config #>> '{guestRsvp,maxPeoplePerRsvp}')::integer;
    IF v_max_per_rsvp >= 1 AND (1 + jsonb_array_length(p_companions)) > v_max_per_rsvp THEN
      RAISE EXCEPTION 'Esta invitación permite máximo % persona(s) por confirmación.', v_max_per_rsvp USING ERRCODE='22023';
    END IF;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_event.id::text||':'||auth.uid()::text,0));
  SELECT group_id INTO v_existing FROM public.simple_rsvp_identities WHERE event_id=v_event.id AND user_id=auth.uid();
  IF v_existing IS NOT NULL THEN RETURN public.get_simple_guest_rsvp(p_slug); END IF;

  -- Validar aforo general de la celebración (plannedCapacity)
  IF p_decision='confirmed' AND NULLIF(v_event.published_config #>> '{guestRsvp,plannedCapacity}','') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM public.guests WHERE event_id=v_event.id AND attendance_status='confirmed';
    IF v_count+1+jsonb_array_length(p_companions)>(v_event.published_config #>> '{guestRsvp,plannedCapacity}')::integer THEN
      RAISE EXCEPTION 'Ya se completó el aforo previsto para esta celebración.' USING ERRCODE='22023';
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
  RETURN public.get_simple_guest_rsvp(p_slug);
END;
$$;

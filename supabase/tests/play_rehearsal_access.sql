-- Prueba de humo transaccional para migración 029.
-- Ejecutar únicamente en aurevia-dev (qyjiqluwzhkyiwvfwepe); termina en ROLLBACK.
BEGIN;

DO $validation$
DECLARE
  admin_id UUID;
  event_id UUID := gen_random_uuid();
  event_slug TEXT := 'play-access-check-' || substr(replace(gen_random_uuid()::text,'-',''),1,12);
  trivia JSONB;
  dilemmas JSONB;
  access_row RECORD;
  handoff TEXT;
  trial JSONB;
  trial_slug TEXT;
  trial_pass TEXT;
  granted BOOLEAN;
BEGIN
  IF to_regprocedure('public.play_individual_create_access_handoff(uuid)') IS NULL
     OR to_regprocedure('public.play_individual_consume_access_handoff(text,text)') IS NULL
     OR to_regprocedure('public.play_individual_validate_rehearsal_pass(text,text)') IS NULL THEN
    RAISE EXCEPTION 'Falta la migración 029';
  END IF;
  SELECT id INTO admin_id FROM public.profiles
  WHERE role='superadmin' AND NOT is_anonymous ORDER BY id LIMIT 1;
  IF admin_id IS NULL THEN RAISE EXCEPTION 'No existe perfil superadmin'; END IF;
  PERFORM set_config('request.jwt.claim.sub',admin_id::text,true);

  SELECT jsonb_agg(jsonb_build_object('prompt','Pregunta '||n,
    'options',jsonb_build_array('Opción A','Opción B','Opción C','Opción D'),'correct',1))
  INTO trivia FROM generate_series(1,10) n;
  SELECT jsonb_agg(jsonb_build_object('prompt','Dilema '||n,
    'options',jsonb_build_array('Opción A','Opción B'),'correct',1))
  INTO dilemmas FROM generate_series(1,5) n;

  INSERT INTO public.events(id,owner_id,slug,title,status,published_config,require_guest_pin,is_test_data)
  VALUES(event_id,admin_id,event_slug,'Validación acceso Play','published','{}'::jsonb,true,true);
  INSERT INTO public.event_security_settings(event_id,access_pin_hash)
  VALUES(event_id,encode(extensions.digest('5920','sha256'),'hex'));
  INSERT INTO public.play_individual_events(
    event_id,enabled,starts_at,closes_at,content_ready,content_revision,trivia,dilemma,secret_phrase
  ) VALUES(event_id,true,clock_timestamp()-interval '1 minute',clock_timestamp()+interval '4 hours',
    true,1,trivia,dilemmas,'Gracias por acompañarnos hoy');

  SELECT * INTO access_row FROM public.validate_and_grant_guest_access(event_slug,'5920');
  IF access_row.access_granted IS DISTINCT FROM TRUE THEN RAISE EXCEPTION 'Falló PIN inicial'; END IF;
  SELECT * INTO access_row FROM public.validate_and_grant_guest_access(event_slug,NULL);
  IF access_row.access_granted IS DISTINCT FROM TRUE THEN RAISE EXCEPTION 'No reutilizó el PIN ya validado'; END IF;

  handoff:=public.play_individual_create_access_handoff(event_id);
  granted:=public.play_individual_consume_access_handoff(event_slug,handoff);
  IF granted IS DISTINCT FROM TRUE THEN RAISE EXCEPTION 'Falló transferencia segura a Play'; END IF;
  IF public.play_individual_consume_access_handoff(event_slug,handoff) THEN
    RAISE EXCEPTION 'El pase temporal se pudo consumir dos veces';
  END IF;

  trial:=public.play_individual_rehearsal(event_slug);
  trial_slug:=trial->>'slug';
  trial_pass:=trial->'passes'->>0;
  IF NOT public.play_individual_validate_rehearsal_pass(trial_slug,trial_pass) THEN
    RAISE EXCEPTION 'Falló el enlace temporal del ensayo';
  END IF;
  SELECT * INTO access_row FROM public.validate_and_grant_guest_access(trial_slug,NULL);
  IF access_row.access_granted IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'El enlace pidió PIN después de validarse';
  END IF;

  PERFORM set_config('aurevia_test.source_event',event_id::text,true);
  PERFORM set_config('aurevia_test.trial_event',access_row.event_id::text,true);
END;
$validation$;

-- El invitado consulta el progreso en una nueva solicitud, después de que inicia el ensayo.
DO $progress$
DECLARE
  source_event UUID := current_setting('aurevia_test.source_event')::uuid;
  trial_event UUID := current_setting('aurevia_test.trial_event')::uuid;
  state JSONB;
BEGIN
  PERFORM public.play_individual_join(trial_event,'Participante de prueba');
  state:=public.play_individual_progress(trial_event);
  IF state->>'status' IS DISTINCT FROM 'open' OR (state->>'game')::integer IS DISTINCT FROM 1
     OR jsonb_array_length(state->'questions') IS DISTINCT FROM 10 THEN
    RAISE EXCEPTION 'El ensayo no abrió la primera pregunta';
  END IF;
  PERFORM public.play_individual_save_answer(trial_event,1,1,1);
  IF NOT EXISTS (SELECT 1 FROM public.play_individual_answers
      WHERE event_id=trial_event AND user_id=auth.uid() AND game=1 AND question=1) THEN
    RAISE EXCEPTION 'La primera respuesta no se guardó';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.events WHERE id=source_event AND status='published') THEN
    RAISE EXCEPTION 'El ensayo alteró el evento original';
  END IF;
END;
$progress$;

SELECT 'OK: PIN reutilizado, handoff de un solo uso, pase TEST, primera pregunta/respuesta y evento original aislados; todo se revierte.' AS resultado;
ROLLBACK;

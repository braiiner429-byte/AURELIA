\set ON_ERROR_STOP on
BEGIN;

INSERT INTO auth.users(id,email,email_confirmed_at,is_anonymous,raw_user_meta_data)
VALUES
 ('a4000000-0000-0000-0000-000000000001','award-admin@example.test',now(),false,'{}'),
 ('a4000000-0000-0000-0000-000000000002',NULL,NULL,true,'{}'),
 ('a4000000-0000-0000-0000-000000000003',NULL,NULL,true,'{}'),
 ('a4000000-0000-0000-0000-000000000004',NULL,NULL,true,'{}'),
 ('a4000000-0000-0000-0000-000000000005','award-editor@example.test',now(),false,'{}');
SET LOCAL request.jwt.claim.role='service_role';
UPDATE public.profiles SET role='superadmin' WHERE id='a4000000-0000-0000-0000-000000000001';
SET LOCAL request.jwt.claim.sub='a4000000-0000-0000-0000-000000000001';
SET LOCAL request.jwt.claim.role='authenticated';

CREATE TEMP TABLE rehearsal_assertion(event_id uuid, original_count integer);
DO $$
DECLARE
 trial jsonb;
 target uuid;
 original uuid;
 first_id uuid := 'a4000000-0000-0000-0000-000000000002';
 second_id uuid := 'a4000000-0000-0000-0000-000000000003';
 duplicate_id uuid := 'a4000000-0000-0000-0000-000000000004';
 member uuid;
 result jsonb;
 participant_count int;
BEGIN
 SELECT id INTO original FROM public.events WHERE slug='play-ensayo' AND is_test_data;
 IF NOT FOUND THEN RAISE EXCEPTION 'Falta el evento sintético de ensayo'; END IF;
 SELECT count(*) INTO participant_count FROM public.play_individual_participants WHERE event_id=original;
 trial:=public.play_individual_rehearsal('play-ensayo');
 SELECT id INTO target FROM public.events WHERE slug=trial->>'slug' AND require_guest_pin AND is_test_data;
 IF target IS NULL OR target=original THEN RAISE EXCEPTION 'El ensayo no quedó aislado'; END IF;

 FOREACH member IN ARRAY ARRAY[first_id,second_id,duplicate_id] LOOP
  PERFORM set_config('request.jwt.claim.sub',member::text,true);
  IF (SELECT access_granted FROM public.validate_and_grant_guest_access(trial->>'slug',NULL)) IS DISTINCT FROM false THEN
      RAISE EXCEPTION 'El ensayo debe pedir PIN';
  END IF;
  IF (SELECT access_granted FROM public.validate_and_grant_guest_access(trial->>'slug',trial->>'pin')) IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'PIN del ensayo rechazado';
  END IF;
  PERFORM public.play_individual_join(target,'Ensayo '||right(member::text,1));
 END LOOP;
 PERFORM set_config('request.jwt.claim.sub',first_id::text,true);
 PERFORM public.play_individual_claim_prize(target,trial->'passes'->>0);
 PERFORM public.play_individual_claim_prize(target,trial->'passes'->>0);
 PERFORM set_config('request.jwt.claim.sub',second_id::text,true);
 PERFORM public.play_individual_claim_prize(target,trial->'passes'->>1);
 PERFORM set_config('request.jwt.claim.sub',duplicate_id::text,true);
 BEGIN
   PERFORM public.play_individual_claim_prize(target,trial->'passes'->>0);
   RAISE EXCEPTION 'Pase duplicado aceptado';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;

 -- Datos de puntuación sintéticos. La prueba de los cuatro juegos verifica la carga real.
 INSERT INTO public.play_individual_answers(event_id,user_id,game,question,choice,points)
 SELECT target,p.user_id,g,q,1,CASE g WHEN 1 THEN 100 ELSE 200 END
 FROM public.play_individual_participants p CROSS JOIN generate_series(1,2) g
 CROSS JOIN LATERAL generate_series(1,CASE g WHEN 1 THEN 10 ELSE 5 END) q WHERE event_id=target;
 INSERT INTO public.play_individual_moments(event_id,user_id,slot)
 SELECT target,p.user_id,q FROM public.play_individual_participants p
 CROSS JOIN generate_series(1,4) q WHERE p.event_id=target;
 UPDATE public.play_individual_participants SET game=5 WHERE event_id=target;
 PERFORM set_config('request.jwt.claim.sub','a4000000-0000-0000-0000-000000000001',true);
 PERFORM public.play_individual_simulate(trial->>'slug');
 SELECT to_jsonb(a) INTO result FROM public.play_individual_awards a WHERE event_id=target;
 IF result->>'winner_user_id' IS NULL OR (result->>'winner_user_id')::uuid NOT IN (first_id,second_id)
 OR (result->>'tied_count')::int<>2 OR (result->>'score')::int<>4000 THEN
   RAISE EXCEPTION 'Sorteo o elegibilidad incorrectos';
 END IF;
 PERFORM public.play_individual_simulate(trial->>'slug');
 IF result IS DISTINCT FROM (SELECT to_jsonb(a) FROM public.play_individual_awards a WHERE event_id=target) THEN
   RAISE EXCEPTION 'Resultado cambiado después de la premiación';
 END IF;
 INSERT INTO rehearsal_assertion VALUES(target,participant_count);
END;
$$;

DO $$
DECLARE
 target uuid;
 participant_count integer;
 reset_target uuid;
 original uuid;
 replay jsonb;
 state jsonb;
BEGIN
 SELECT event_id,original_count INTO target,participant_count FROM rehearsal_assertion;
 SELECT id INTO original FROM public.events WHERE slug='play-ensayo' AND is_test_data;
 PERFORM set_config('request.jwt.claim.sub','a4000000-0000-0000-0000-000000000002',true);
 state:=public.play_individual_progress(target);
 IF state->>'status' IS DISTINCT FROM 'closed' THEN RAISE EXCEPTION 'El ensayo sigue abierto'; END IF;
 PERFORM set_config('request.jwt.claim.sub','a4000000-0000-0000-0000-000000000001',true);
 replay:=public.play_individual_rehearsal('play-ensayo');
 SELECT id INTO reset_target FROM public.events WHERE slug=replay->>'slug';
 IF reset_target=target OR (SELECT status FROM public.events WHERE id=target)<>'archived'
    OR EXISTS (SELECT 1 FROM public.play_individual_participants WHERE event_id=reset_target)
    OR participant_count<>(SELECT count(*) FROM public.play_individual_participants WHERE event_id=original) THEN
    RAISE EXCEPTION 'El reinicio no quedó aislado';
 END IF;
END;
$$;

DO $$
DECLARE source public.play_individual_events%ROWTYPE; target uuid; state jsonb;
BEGIN
 SELECT p.* INTO source FROM public.events e JOIN public.play_individual_events p ON p.event_id=e.id
 WHERE e.slug='play-ensayo';
 INSERT INTO public.events(owner_id,slug,title,status,published_config,is_test_data)
 VALUES(auth.uid(),'play-editor-assertion','Ensayo del editor','published','{}',true) RETURNING id INTO target;
 PERFORM public.play_individual_configure('play-editor-assertion',true,clock_timestamp()-interval '1 minute',NULL,'',true);
 PERFORM public.play_individual_configure('play-editor-assertion',true,clock_timestamp()+interval '1 hour',NULL,'',true);
 PERFORM public.grant_event_client_access(target,'award-editor@example.test');
 PERFORM set_config('request.jwt.claim.sub','a4000000-0000-0000-0000-000000000005',true);
 PERFORM public.play_individual_save_settings('play-editor-assertion',source.trivia,source.dilemma,source.secret_phrase,0);
 state:=public.play_individual_settings('play-editor-assertion');
 IF state->>'ready' IS DISTINCT FROM 'true' OR state->>'revision' IS DISTINCT FROM '1' THEN
     RAISE EXCEPTION 'El guardado autorizado no quedó listo';
 END IF;
 BEGIN
     PERFORM public.play_individual_save_settings('play-editor-assertion',source.trivia,source.dilemma,source.secret_phrase,0);
     RAISE EXCEPTION 'La versión anterior reemplazó los juegos';
 EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
 END;
 PERFORM set_config('request.jwt.claim.sub','a4000000-0000-0000-0000-000000000004',true);
 IF public.play_individual_settings('play-editor-assertion') IS NOT NULL THEN
     RAISE EXCEPTION 'Invitado leyó las respuestas del editor';
 END IF;
END;
$$;

DO $$
DECLARE target uuid;
BEGIN
 IF has_function_privilege('authenticated','public.play_individual_finalize(uuid,boolean)','EXECUTE') THEN
     RAISE EXCEPTION 'La finalización interna está expuesta';
 END IF;
 PERFORM set_config('request.jwt.claim.sub','a4000000-0000-0000-0000-000000000001',true);
 INSERT INTO public.events(owner_id,slug,title,status,published_config,is_test_data)
 VALUES(auth.uid(),'play-cron-assertion','Ensayo del cierre','published','{}',true) RETURNING id INTO target;
 INSERT INTO public.play_individual_events(event_id,enabled,starts_at,closes_at,trivia,dilemma,secret_phrase)
 SELECT target,true,now()-interval '2 hours',now()-interval '1 hour',p.trivia,p.dilemma,p.secret_phrase
 FROM public.play_individual_events p JOIN public.events e ON e.id=p.event_id WHERE e.slug='play-ensayo';
 BEGIN
   PERFORM public.play_individual_configure('play-cron-assertion',false,now()-interval '2 hours',
     now()-interval '1 hour','Premio alterado',false);
   RAISE EXCEPTION 'La configuración competitiva no quedó bloqueada';
 EXCEPTION WHEN SQLSTATE '55000' THEN NULL;
 END;
 PERFORM set_config('request.jwt.claim.sub','',true);
 PERFORM public.play_individual_finalize_due();
 IF NOT EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=target AND tied_count=0 AND winner_user_id IS NULL) THEN
     RAISE EXCEPTION 'La tarea automática omitió un cierre vencido';
 END IF;
END;
$$;

ROLLBACK;
\echo Premiacion, cierre, bloqueo de configuracion, PIN, unicidad por invitacion y aislamiento del ensayo aprobados

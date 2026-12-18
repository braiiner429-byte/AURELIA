-- Ejecutar en SQL Editor solo en aurevia-dev (qyjiqluwzhkyiwvfwepe),
-- después de aplicar 20261201000028_play_test_content_seed.sql.
-- La transacción termina en ROLLBACK y no conserva el evento de validación.
BEGIN;

DO $validation$
DECLARE
    admin_id uuid;
    v_event_id uuid := gen_random_uuid();
    v_event_slug text := 'play-seed-check-' || substr(replace(gen_random_uuid()::text,'-',''),1,12);
    trivia jsonb;
    dilemmas jsonb;
    trial jsonb;
    stored_ready boolean;
    stored_phrase text;
    stored_trivia_count integer;
    stored_dilemma_count integer;
    trial_start timestamptz;
BEGIN
    IF to_regprocedure('public.play_individual_save_settings(text,jsonb,jsonb,text,bigint)') IS NULL
       OR to_regprocedure('public.play_individual_rehearsal(text)') IS NULL THEN
        RAISE EXCEPTION 'Faltan los RPC de Play; verifique migraciones 024 y 028';
    END IF;

    SELECT id INTO admin_id FROM public.profiles
    WHERE role='superadmin' AND NOT is_anonymous ORDER BY id LIMIT 1;
    IF admin_id IS NULL THEN RAISE EXCEPTION 'No existe un superadmin para validar'; END IF;
    PERFORM set_config('request.jwt.claim.sub',admin_id::text,true);

    SELECT jsonb_agg(jsonb_build_object('prompt','Trivia '||n,
        'options',jsonb_build_array('Opción A','Opción B','Opción C','Opción D'),'correct',1))
    INTO trivia FROM generate_series(1,10) n;
    SELECT jsonb_agg(jsonb_build_object('prompt','Dilema '||n,
        'options',jsonb_build_array('Opción A','Opción B'),'correct',1))
    INTO dilemmas FROM generate_series(1,5) n;

    INSERT INTO public.events(id,owner_id,slug,title,status,is_test_data)
    VALUES(v_event_id,admin_id,v_event_slug,'Validación contenido TEST','published',true);
    INSERT INTO public.play_individual_events(
        event_id,enabled,starts_at,closes_at,content_ready,content_revision,trivia,dilemma
    ) VALUES(v_event_id,true,clock_timestamp()-interval '1 hour',NULL,false,0,trivia,dilemmas);

    PERFORM public.play_individual_save_settings(
        v_event_slug,trivia,dilemmas,'Gracias por acompañarnos hoy',0
    );
    SELECT p.content_ready,p.secret_phrase,jsonb_array_length(p.trivia),jsonb_array_length(p.dilemma)
    INTO stored_ready,stored_phrase,stored_trivia_count,stored_dilemma_count
    FROM public.play_individual_events p WHERE p.event_id=v_event_id;
    IF stored_ready IS DISTINCT FROM true OR stored_phrase <> 'Gracias por acompañarnos hoy'
       OR stored_trivia_count <> 10 OR stored_dilemma_count <> 5 THEN
        RAISE EXCEPTION 'No se persistió correctamente el fixture (ready %, trivia %, dilemas %)',
            stored_ready,stored_trivia_count,stored_dilemma_count;
    END IF;

    trial := public.play_individual_rehearsal(v_event_slug);
    SELECT p.starts_at INTO trial_start
    FROM public.play_individual_events p
    JOIN public.events e ON e.id=p.event_id
    WHERE p.rehearsal_for=v_event_id AND e.slug=trial->>'slug' AND e.is_test_data;
    IF trial_start IS NULL OR trial_start > clock_timestamp() THEN
        RAISE EXCEPTION 'El ensayo no inició de inmediato';
    END IF;
END;
$validation$;

SELECT 'OK: guardado inicial de TEST vencido, 10/5 contenidos y ensayo inmediato; todo se revierte.' AS resultado;
ROLLBACK;

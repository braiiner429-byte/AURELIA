-- Validación reversible de la migración 027 para Supabase SQL Editor.
-- Antes de ejecutar: confirme en el encabezado del Dashboard la referencia
-- qyjiqluwzhkyiwvfwepe (aurevia-dev). No ejecutar en aurevia-platform.
-- El bloque crea DDL y un evento sintético dentro de esta transacción y revierte todo.

BEGIN;

DO $preflight$
BEGIN
    IF to_regclass('public.play_individual_events') IS NULL THEN
        RAISE EXCEPTION 'Falta play_individual_events: primero debe estar aplicada la migración 021';
    END IF;
    IF (
        SELECT count(*) FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'play_individual_events'
          AND column_name = ANY(ARRAY[
            'enabled','starts_at','closes_at','prize','client_editing','content_ready',
            'content_revision','trivia','dilemma','secret_phrase','rehearsal_for'
          ])
    ) <> 11 THEN
        RAISE EXCEPTION 'Faltan columnas requeridas por las migraciones 021, 022 y 024';
    END IF;
    IF to_regclass('public.events') IS NULL OR to_regclass('public.profiles') IS NULL
       OR to_regprocedure('public.is_superadmin()') IS NULL THEN
        RAISE EXCEPTION 'Faltan dependencias de eventos/perfiles/autorización';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgrelid = 'public.play_individual_events'::regclass
          AND tgname = 'play_individual_before_settings' AND NOT tgisinternal
    ) THEN
        RAISE EXCEPTION 'Falta el trigger previo de la migración 024';
    END IF;
    IF EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgrelid = 'public.play_individual_events'::regclass
          AND tgname = 'play_individual_lock_after_start' AND NOT tgisinternal
    ) THEN
        RAISE EXCEPTION 'La migración 027 ya está aplicada; no ejecute esta validación';
    END IF;
END;
$preflight$;

-- DDL idéntico al de 20261201000027_play_configuration_lock.sql.
CREATE OR REPLACE FUNCTION public.play_individual_lock_after_start()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF OLD.starts_at <= clock_timestamp()
       AND ROW(NEW.enabled, NEW.starts_at, NEW.closes_at, NEW.prize, NEW.client_editing,
               NEW.content_ready, NEW.content_revision, NEW.trivia, NEW.dilemma,
               NEW.secret_phrase, NEW.rehearsal_for)
           IS DISTINCT FROM
           ROW(OLD.enabled, OLD.starts_at, OLD.closes_at, OLD.prize, OLD.client_editing,
               OLD.content_ready, OLD.content_revision, OLD.trivia, OLD.dilemma,
               OLD.secret_phrase, OLD.rehearsal_for) THEN
        RAISE EXCEPTION 'La configuración de Aurevia Play quedó bloqueada al iniciar'
            USING ERRCODE = '55000';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER play_individual_lock_after_start
BEFORE UPDATE ON public.play_individual_events
FOR EACH ROW EXECUTE FUNCTION public.play_individual_lock_after_start();

CREATE OR REPLACE FUNCTION public.play_individual_configure(
    p_slug text,
    p_enabled boolean,
    p_start timestamptz,
    p_award timestamptz,
    p_prize text,
    p_client boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    target uuid;
BEGIN
    IF NOT public.is_superadmin() THEN
        RAISE EXCEPTION 'Acceso restringido' USING ERRCODE = '42501';
    END IF;

    SELECT id INTO target
    FROM public.events
    WHERE slug = p_slug AND status <> 'archived';

    IF target IS NULL OR p_start IS NULL OR (p_award IS NOT NULL AND p_award <= p_start) THEN
        RAISE EXCEPTION 'Revisa el horario de la celebración' USING ERRCODE = '22023';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.play_individual_events p
        WHERE p.event_id = target
          AND p.starts_at <= clock_timestamp()
          AND (
            p.enabled IS DISTINCT FROM p_enabled
            OR p.starts_at IS DISTINCT FROM p_start
            OR p.closes_at IS DISTINCT FROM p_award
            OR p.prize IS DISTINCT FROM CASE WHEN p_award IS NOT NULL THEN nullif(btrim(p_prize), '') END
            OR p.client_editing IS DISTINCT FROM p_client
          )
    ) THEN
        RAISE EXCEPTION 'La configuración de Aurevia Play quedó bloqueada al iniciar' USING ERRCODE = '55000';
    END IF;

    INSERT INTO public.play_individual_events(
        event_id, enabled, starts_at, closes_at, prize, client_editing,
        content_ready, trivia, dilemma
    )
    VALUES (
        target, p_enabled, p_start, p_award,
        CASE WHEN p_award IS NOT NULL THEN nullif(btrim(p_prize), '') END,
        p_client, false,
        (SELECT jsonb_agg(jsonb_build_object('prompt', 'Pregunta ' || n,
            'options', jsonb_build_array('A','B','C','D'), 'correct', 1)) FROM generate_series(1,10) n),
        (SELECT jsonb_agg(jsonb_build_object('prompt', 'Dilema ' || n,
            'options', jsonb_build_array('A','B'), 'correct', 1)) FROM generate_series(1,5) n)
    )
    ON CONFLICT (event_id) DO UPDATE SET
        enabled = EXCLUDED.enabled,
        starts_at = EXCLUDED.starts_at,
        closes_at = EXCLUDED.closes_at,
        prize = EXCLUDED.prize,
        client_editing = EXCLUDED.client_editing;
END;
$$;

DO $validation$
DECLARE
    admin_id uuid;
    test_event_id uuid := gen_random_uuid();
    event_slug text := 'play-027-check-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
    trivia jsonb;
    dilemmas jsonb;
    blocked boolean;
    current_enabled boolean;
    current_client boolean;
BEGIN
    SELECT id INTO admin_id
    FROM public.profiles
    WHERE role = 'superadmin' AND NOT is_anonymous
    ORDER BY id
    LIMIT 1;
    IF admin_id IS NULL THEN
        RAISE EXCEPTION 'No hay perfil superadmin para validar el RPC de configuración';
    END IF;
    PERFORM set_config('request.jwt.claim.sub', admin_id::text, true);

    SELECT jsonb_agg(jsonb_build_object('prompt', 'Pregunta de prueba ' || n,
        'options', jsonb_build_array('A','B','C','D'), 'correct', 1))
    INTO trivia FROM generate_series(1,10) n;
    SELECT jsonb_agg(jsonb_build_object('prompt', 'Dilema de prueba ' || n,
        'options', jsonb_build_array('A','B'), 'correct', 1))
    INTO dilemmas FROM generate_series(1,5) n;

    INSERT INTO public.events(id, owner_id, slug, title, status, is_test_data)
    VALUES(test_event_id, admin_id, event_slug, 'Validación temporal Play 027', 'published', true);
    INSERT INTO public.play_individual_events(
        event_id, enabled, starts_at, closes_at, prize, client_editing,
        content_ready, trivia, dilemma, secret_phrase
    ) VALUES (
        test_event_id, false, clock_timestamp() + interval '2 hours', NULL, NULL, false,
        true, trivia, dilemmas, 'Gracias por acompañarnos'
    );

    -- Antes del inicio, el RPC permite cambiar la configuración.
    PERFORM public.play_individual_configure(
        event_slug, true, clock_timestamp() + interval '2 hours', NULL, NULL, true
    );
    IF NOT EXISTS (
        SELECT 1 FROM public.play_individual_events AS p
        WHERE p.event_id = test_event_id AND p.enabled AND p.client_editing
          AND starts_at > clock_timestamp()
    ) THEN
        RAISE EXCEPTION 'Falló el cambio permitido antes del inicio';
    END IF;

    -- El primer cambio mueve el inicio al pasado mientras OLD aún era futuro.
    UPDATE public.play_individual_events AS p
    SET starts_at = clock_timestamp() - interval '1 second'
    WHERE p.event_id = test_event_id;

    -- El trigger nuevo debe rechazar cambios directos, incluso en enabled.
    blocked := false;
    BEGIN
        UPDATE public.play_individual_events AS p
        SET enabled = false WHERE p.event_id = test_event_id;
    EXCEPTION WHEN SQLSTATE '55000' THEN
        blocked := true;
    END;
    IF NOT blocked THEN RAISE EXCEPTION 'El trigger no bloqueó UPDATE directo después del inicio'; END IF;

    -- El RPC también debe bloquear cambios competitivos después del inicio.
    blocked := false;
    BEGIN
        PERFORM public.play_individual_configure(
            event_slug, false, clock_timestamp() - interval '1 second', NULL, NULL, false
        );
    EXCEPTION WHEN SQLSTATE '55000' THEN
        blocked := true;
    END;
    IF NOT blocked THEN RAISE EXCEPTION 'El RPC permitió cambiar configuración después del inicio'; END IF;

    SELECT p.enabled, p.client_editing INTO current_enabled, current_client
    FROM public.play_individual_events AS p WHERE p.event_id = test_event_id;
    IF current_enabled IS DISTINCT FROM true OR current_client IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'Un intento bloqueado alteró la configuración';
    END IF;
END;
$validation$;

SELECT 'OK: edición previa permitida; UPDATE directo y RPC posterior al inicio rechazados; el rollback eliminará DDL y fixture.' AS resultado;
ROLLBACK;

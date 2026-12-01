BEGIN;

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

COMMIT;

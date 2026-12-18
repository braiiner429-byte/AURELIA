BEGIN;

-- Solo permite completar contenido por primera vez en un evento TEST vencido,
-- cuando aún no hay participantes. No abre la edición de eventos reales.
CREATE OR REPLACE FUNCTION public.play_individual_lock_after_start()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF OLD.starts_at <= clock_timestamp()
       AND NOT (
           public.is_superadmin()
           AND NOT OLD.content_ready
           AND NEW.content_ready
           AND NEW.content_revision = OLD.content_revision + 1
           AND ROW(NEW.enabled, NEW.starts_at, NEW.closes_at, NEW.prize,
                   NEW.client_editing, NEW.rehearsal_for)
               IS NOT DISTINCT FROM
               ROW(OLD.enabled, OLD.starts_at, OLD.closes_at, OLD.prize,
                   OLD.client_editing, OLD.rehearsal_for)
           AND NEW.trivia IS NOT NULL
           AND NEW.dilemma IS NOT NULL
           AND NEW.secret_phrase IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.play_individual_participants WHERE event_id=OLD.event_id)
           AND NOT EXISTS (SELECT 1 FROM public.play_individual_answers WHERE event_id=OLD.event_id)
           AND NOT EXISTS (SELECT 1 FROM public.play_individual_moments WHERE event_id=OLD.event_id)
           AND NOT EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=OLD.event_id)
           AND EXISTS (
               SELECT 1 FROM public.events
               WHERE id=OLD.event_id AND is_test_data AND status <> 'archived'
           )
       ) THEN
        RAISE EXCEPTION 'La configuración de Aurevia Play quedó bloqueada al iniciar'
            USING ERRCODE = '55000';
    END IF;
    RETURN NEW;
END;
$$;

-- La función de bloqueo ya existe si 027 se aplicó. Si aún no se aplicó,
-- este bloque instala el mismo trigger seguro sin duplicarlo.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgrelid='public.play_individual_events'::regclass
          AND tgname='play_individual_lock_after_start'
          AND NOT tgisinternal
    ) THEN
        EXECUTE 'CREATE TRIGGER play_individual_lock_after_start
            BEFORE UPDATE ON public.play_individual_events
            FOR EACH ROW EXECUTE FUNCTION public.play_individual_lock_after_start()';
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.play_individual_save_settings(
    p_slug text, p_trivia jsonb, p_dilemma jsonb, p_phrase text, p_revision bigint
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    target uuid;
    test_event boolean;
    phrase text := btrim(regexp_replace(p_phrase,'[[:space:]]+',' ','g'));
BEGIN
    SELECT e.id,e.is_test_data INTO target,test_event
    FROM public.events e
    JOIN public.play_individual_events p ON p.event_id=e.id
    WHERE e.slug=p_slug AND e.status <> 'archived'
      AND (public.is_superadmin()
           OR (p.client_editing AND public.is_verified_event_client(e.id)))
    FOR UPDATE OF p;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Acceso restringido' USING ERRCODE='42501';
    END IF;
    IF p_trivia IS NULL OR p_dilemma IS NULL OR phrase IS NULL
       OR char_length(phrase) NOT BETWEEN 4 AND 160
       OR cardinality(string_to_array(phrase,' ')) NOT BETWEEN 2 AND 18
       OR (SELECT count(DISTINCT w) FROM unnest(string_to_array(phrase,' ')) AS t(w)) < 2 THEN
        RAISE EXCEPTION 'Completa las preguntas y una frase de 2 a 18 palabras'
            USING ERRCODE='22023';
    END IF;

    UPDATE public.play_individual_events
    SET trivia=p_trivia,dilemma=p_dilemma,secret_phrase=phrase,
        content_ready=true,content_revision=content_revision+1
    WHERE event_id=target
      AND content_revision=p_revision
      AND (
          starts_at > clock_timestamp()
          OR (test_event AND public.is_superadmin() AND NOT content_ready
              AND NOT EXISTS (SELECT 1 FROM public.play_individual_participants WHERE event_id=target)
              AND NOT EXISTS (SELECT 1 FROM public.play_individual_answers WHERE event_id=target)
              AND NOT EXISTS (SELECT 1 FROM public.play_individual_moments WHERE event_id=target)
              AND NOT EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=target))
      );
    IF NOT FOUND THEN
        RAISE EXCEPTION 'La partida inició o alguien guardó otra versión'
            USING ERRCODE='55000';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.play_individual_save_settings(text,jsonb,jsonb,text,bigint)
    FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.play_individual_save_settings(text,jsonb,jsonb,text,bigint)
    TO authenticated;

COMMIT;

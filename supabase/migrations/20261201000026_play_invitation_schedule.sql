-- Estado público y no sensible para mostrar Aurevia Play dentro de la invitación.
BEGIN;

CREATE FUNCTION public.play_individual_invitation_status(p_event_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    play_config public.play_individual_events%ROWTYPE;
    event_status text;
BEGIN
    IF NOT public.has_event_guest_access(p_event_id) THEN RETURN NULL; END IF;

    SELECT e.status INTO event_status
    FROM public.events e WHERE e.id = p_event_id;
    IF event_status NOT IN ('published', 'live') THEN RETURN NULL; END IF;

    SELECT p.* INTO play_config
    FROM public.play_individual_events p
    WHERE p.event_id = p_event_id AND p.enabled AND p.content_ready;
    IF NOT FOUND THEN RETURN NULL; END IF;

    RETURN jsonb_build_object(
        'enabled', true,
        'state', CASE
            WHEN clock_timestamp() < play_config.starts_at THEN 'scheduled'
            WHEN play_config.closes_at IS NOT NULL AND clock_timestamp() >= play_config.closes_at THEN 'finished'
            ELSE 'available'
        END,
        'startsAt', play_config.starts_at,
        'closesAt', play_config.closes_at
    );
END;
$$;

REVOKE ALL ON FUNCTION public.play_individual_invitation_status(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.play_individual_invitation_status(uuid) TO anon, authenticated;

-- Una URL directa o una llamada RPC no debe crear participantes antes del inicio.
CREATE OR REPLACE FUNCTION public.play_individual_join(p_event_id uuid, p_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    name text := btrim(regexp_replace(p_name, '[[:space:]]+', ' ', 'g'));
    scheduled_start timestamptz;
    scheduled_close timestamptz;
BEGIN
    IF NOT public.play_individual_available(p_event_id) THEN
        RAISE EXCEPTION 'Celebración no disponible' USING ERRCODE = '42501';
    END IF;

    SELECT starts_at, closes_at INTO scheduled_start, scheduled_close
    FROM public.play_individual_events
    WHERE event_id = p_event_id AND enabled AND content_ready;
    IF NOT FOUND OR clock_timestamp() < scheduled_start
       OR (scheduled_close IS NOT NULL AND clock_timestamp() >= scheduled_close) THEN
        RAISE EXCEPTION 'Aurevia Play no está disponible en este momento.' USING ERRCODE = '42501';
    END IF;

    IF name IS NULL OR char_length(name) NOT BETWEEN 2 AND 60 OR name ~ '[[:cntrl:]]' THEN
        RAISE EXCEPTION 'Escribe un nombre de 2 a 60 caracteres' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.play_individual_participants (event_id,user_id,display_name)
    VALUES (p_event_id,auth.uid(),name)
    ON CONFLICT (event_id,user_id) DO UPDATE SET display_name = excluded.display_name
    WHERE public.play_individual_participants.display_name IS NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.play_individual_join(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.play_individual_join(uuid,text) TO authenticated;

COMMIT;

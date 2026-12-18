-- Permite reprogramar borradores incompletos y ordena los bloqueos antes del cierre.

CREATE OR REPLACE FUNCTION public.play_individual_validate_config()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    game_number integer;
    item jsonb;
    option_value jsonb;
    option_count integer;
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.content_ready AND OLD.starts_at <= clock_timestamp()
       AND ROW(NEW.starts_at, NEW.closes_at, NEW.trivia, NEW.dilemma)
           IS DISTINCT FROM ROW(OLD.starts_at, OLD.closes_at, OLD.trivia, OLD.dilemma) THEN
        RAISE EXCEPTION 'Play configuration is locked' USING ERRCODE = '55000';
    END IF;

    FOR game_number IN 1..2 LOOP
        option_count := CASE game_number WHEN 1 THEN 4 ELSE 2 END;
        FOR item IN SELECT value FROM jsonb_array_elements(
            CASE game_number WHEN 1 THEN NEW.trivia ELSE NEW.dilemma END
        ) LOOP
            IF jsonb_typeof(item->'prompt') IS DISTINCT FROM 'string'
               OR length(btrim(item->>'prompt')) NOT BETWEEN 1 AND 300
               OR jsonb_typeof(item->'options') IS DISTINCT FROM 'array'
               OR jsonb_typeof(item->'correct') IS DISTINCT FROM 'number'
               OR item->>'correct' !~ '^[1-4]$' THEN
                RAISE EXCEPTION 'Invalid Play question' USING ERRCODE = '22023';
            END IF;
            IF jsonb_array_length(item->'options') <> option_count OR (item->>'correct')::integer > option_count THEN
                RAISE EXCEPTION 'Invalid Play answer options' USING ERRCODE = '22023';
            END IF;
            FOR option_value IN SELECT value FROM jsonb_array_elements(item->'options') LOOP
                IF jsonb_typeof(option_value) <> 'string'
                   OR length(btrim(option_value #>> '{}')) NOT BETWEEN 1 AND 200 THEN
                    RAISE EXCEPTION 'Invalid Play answer option' USING ERRCODE = '22023';
                END IF;
            END LOOP;
        END LOOP;
    END LOOP;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.play_individual_save_moment(p_event_id uuid,p_slot integer,p_media_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    player uuid := auth.uid();
    current_game integer;
    current_state jsonb;
    previous uuid;
BEGIN
    PERFORM 1 FROM public.play_individual_events WHERE event_id=p_event_id FOR SHARE;
    SELECT game INTO current_game FROM public.play_individual_participants
    WHERE event_id=p_event_id AND user_id=player FOR UPDATE;
    current_state := public.play_individual_progress(p_event_id);
    SELECT media_id INTO previous FROM public.play_individual_moments
    WHERE event_id=p_event_id AND user_id=player AND slot=p_slot;
    IF previous IS NOT NULL AND previous=p_media_id THEN RETURN current_state; END IF;
    IF current_game IS DISTINCT FROM 3 OR current_state->>'status' <> 'open'
       OR NOT EXISTS (SELECT 1 FROM public.play_individual_events
                      WHERE event_id=p_event_id AND (closes_at IS NULL OR closes_at>clock_timestamp()))
       OR p_slot IS NULL OR p_slot NOT BETWEEN 1 AND 4 OR NOT EXISTS (
           SELECT 1 FROM public.media m JOIN public.media_uploads u ON u.id=m.upload_id AND u.status='completed'
           WHERE m.id=p_media_id AND m.event_id=p_event_id
             AND m.uploader_user_id=player AND m.consent_accepted AND m.moderation_status <> 'rejected'
       ) THEN RAISE EXCEPTION 'Momento no disponible' USING ERRCODE = '42501'; END IF;
    INSERT INTO public.play_individual_moments VALUES (p_event_id,player,p_slot,p_media_id);
    IF (SELECT count(*) FROM public.play_individual_moments WHERE event_id=p_event_id AND user_id=player)=4 THEN
        UPDATE public.play_individual_participants SET game=4 WHERE event_id=p_event_id AND user_id=player;
    END IF;
    RETURN public.play_individual_progress(p_event_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.play_individual_solve(p_event_id uuid,p_words text[])
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    current_game integer;
    state jsonb;
    phrase text;
    guess text;
BEGIN
    PERFORM 1 FROM public.play_individual_events WHERE event_id=p_event_id FOR SHARE;
    SELECT game INTO current_game FROM public.play_individual_participants
    WHERE event_id=p_event_id AND user_id=auth.uid() FOR UPDATE;
    state := public.play_individual_progress(p_event_id);
    IF current_game=5 THEN RETURN state; END IF;
    IF current_game IS DISTINCT FROM 4 OR state->>'status' <> 'open'
       OR NOT EXISTS (SELECT 1 FROM public.play_individual_events
                      WHERE event_id=p_event_id AND (closes_at IS NULL OR closes_at>clock_timestamp())) THEN
        RAISE EXCEPTION 'Mensaje aún no disponible' USING ERRCODE = '42501';
    END IF;
    SELECT secret_phrase INTO phrase FROM public.play_individual_events WHERE event_id=p_event_id;
    SELECT string_agg(word->>'text',' ' ORDER BY input.ord) INTO guess
    FROM unnest(p_words) WITH ORDINALITY AS input(id,ord)
    JOIN jsonb_array_elements(state->'words') AS w(word) ON word->>'id'=input.id;
    IF phrase IS NULL OR guess IS DISTINCT FROM phrase OR cardinality(p_words) <> jsonb_array_length(state->'words')
       OR (SELECT count(DISTINCT id) FROM unnest(p_words) AS u(id)) <> cardinality(p_words) THEN
        RAISE EXCEPTION 'Ese no es el orden del mensaje' USING ERRCODE = '22023';
    END IF;
    UPDATE public.play_individual_participants SET game=5 WHERE event_id=p_event_id AND user_id=auth.uid();
    RETURN public.play_individual_progress(p_event_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.play_individual_finalize(p_event_id uuid,p_simulate boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    config public.play_individual_events%ROWTYPE;
BEGIN
    IF EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=p_event_id) THEN RETURN; END IF;
    SELECT * INTO config FROM public.play_individual_events
        WHERE event_id=p_event_id AND enabled AND content_ready
        AND (closes_at<=clock_timestamp() OR (p_simulate AND rehearsal_for IS NOT NULL AND public.is_superadmin()))
        FOR UPDATE;
    IF NOT FOUND OR EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=p_event_id) THEN RETURN; END IF;
    INSERT INTO public.play_individual_awards(event_id,winner_user_id,winner_name,score,tied_count,prize)
    WITH eligible AS (
       SELECT p.user_id,p.display_name, public.play_individual_score(p.event_id,p.user_id) AS score
       FROM public.play_individual_participants p JOIN public.play_individual_prize_claims c USING(event_id,user_id)
       WHERE p.event_id=p_event_id AND p.game=5
         AND EXISTS (SELECT 1 FROM public.invitation_tokens t WHERE t.event_id=p_event_id AND t.group_id=c.group_id AND t.is_active)
    ), ties AS (
       SELECT * FROM eligible WHERE score=(SELECT max(score) FROM eligible)
    ), picked AS (
       SELECT * FROM ties ORDER BY extensions.gen_random_bytes(16) LIMIT 1
    )
    SELECT p_event_id,(SELECT user_id FROM picked),(SELECT display_name FROM picked),
           (SELECT score FROM picked),(SELECT count(*) FROM ties),config.prize;
END;
$$;

CREATE OR REPLACE FUNCTION public.play_individual_public_summary(p_event_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF NOT public.play_individual_available(p_event_id) THEN RETURN NULL; END IF;
    PERFORM public.play_individual_finalize(p_event_id);
    RETURN jsonb_build_object(
      'participants',(SELECT count(*) FROM public.play_individual_participants WHERE event_id=p_event_id AND display_name IS NOT NULL),
      'completed',(SELECT count(*) FROM public.play_individual_participants WHERE event_id=p_event_id AND game=5),
      'awardEnabled',(SELECT closes_at IS NOT NULL FROM public.play_individual_events WHERE event_id=p_event_id),
      'ranking',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'score',score) ORDER BY score DESC,name),'[]')
                 FROM (SELECT p.display_name AS name,public.play_individual_score(p.event_id,p.user_id) AS score
                       FROM public.play_individual_participants p JOIN public.play_individual_prize_claims c USING(event_id,user_id)
                       WHERE p.event_id=p_event_id AND p.game=5
                         AND EXISTS (SELECT 1 FROM public.invitation_tokens t WHERE t.event_id=p_event_id AND t.group_id=c.group_id AND t.is_active)
                       ORDER BY score DESC,name LIMIT 8) r),
      'award',(SELECT jsonb_build_object('name',winner_name,'score',score,'tied',tied_count,'prize',prize)
               FROM public.play_individual_awards WHERE event_id=p_event_id));
END;
$$;

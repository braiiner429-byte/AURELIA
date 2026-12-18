-- Usa identificadores opacos para las palabras y las fotos de mayor resolución en el collage.
ALTER TABLE public.play_individual_events
    ADD COLUMN secret_shuffle_key bytea NOT NULL DEFAULT extensions.gen_random_bytes(32);

CREATE OR REPLACE FUNCTION public.play_individual_progress(p_event_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    player uuid := auth.uid();
    base jsonb;
    phrase text;
    words jsonb;
    shuffle_key bytea;
    photos jsonb;
    name text;
BEGIN
    IF NOT public.play_individual_available(p_event_id) THEN
        RAISE EXCEPTION 'Celebración no disponible' USING ERRCODE = '42501';
    END IF;
    SELECT display_name INTO name FROM public.play_individual_participants
    WHERE event_id=p_event_id AND user_id=player;
    IF name IS NULL THEN RETURN jsonb_build_object('status','join'); END IF;
    base := public.play_individual_quiz_progress(p_event_id);
    IF base->>'status' = 'scheduled' THEN RETURN base; END IF;

    SELECT coalesce(jsonb_agg(jsonb_build_object('slot',x.slot,'path',m.original_path) ORDER BY x.slot),'[]')
    INTO photos FROM public.play_individual_moments x
    LEFT JOIN public.media m ON m.id=x.media_id AND m.moderation_status <> 'rejected'
    WHERE x.event_id=p_event_id AND x.user_id=player;
    SELECT secret_phrase, secret_shuffle_key INTO phrase, shuffle_key FROM public.play_individual_events WHERE event_id=p_event_id;
    IF (base->>'game')::int = 4 AND phrase IS NOT NULL THEN
        SELECT jsonb_agg(jsonb_build_object('id',word_id,'text',word) ORDER BY md5(word_id))
        INTO words FROM (
            SELECT word, encode(extensions.hmac(convert_to(player::text || ':' || ord::text,'UTF8'),shuffle_key,'sha256'),'hex') AS word_id
            FROM regexp_split_to_table(phrase,' ') WITH ORDINALITY AS t(word,ord)
        ) s;
        IF (SELECT string_agg(w->>'text',' ' ORDER BY ord)
            FROM jsonb_array_elements(words) WITH ORDINALITY AS t(w,ord)) = phrase THEN
            SELECT jsonb_agg(w ORDER BY ord DESC) INTO words
            FROM jsonb_array_elements(words) WITH ORDINALITY AS t(w,ord);
        END IF;
    END IF;
    RETURN base || jsonb_build_object('name',name,'photos',photos,'words',coalesce(words,'[]'),
        'revealed', CASE WHEN (base->>'game')::int = 5 THEN phrase END);
END;
$$;

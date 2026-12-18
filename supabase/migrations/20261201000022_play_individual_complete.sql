-- Extiende la partida existente. Storage y moderación siguen a cargo de Photo Live.
ALTER TABLE public.play_individual_participants
    ADD COLUMN display_name text CHECK (char_length(display_name) BETWEEN 2 AND 60),
    DROP CONSTRAINT play_individual_participants_game_check,
    ADD CONSTRAINT play_individual_participants_game_check CHECK (game BETWEEN 1 AND 5);
ALTER TABLE public.play_individual_events ADD COLUMN secret_phrase text;

CREATE TABLE public.play_individual_moments (
    event_id uuid NOT NULL,
    user_id uuid NOT NULL,
    slot smallint NOT NULL CHECK (slot BETWEEN 1 AND 4),
    media_id uuid UNIQUE REFERENCES public.media(id) ON DELETE SET NULL,
    PRIMARY KEY (event_id, user_id, slot),
    FOREIGN KEY (event_id, user_id) REFERENCES public.play_individual_participants ON DELETE CASCADE
);
ALTER TABLE public.play_individual_moments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.play_individual_moments FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.play_individual_can_participate(p_event_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT public.has_event_guest_access(p_event_id) AND EXISTS (
        SELECT 1 FROM public.play_individual_participants
        WHERE event_id = p_event_id AND user_id = auth.uid() AND display_name IS NOT NULL
    )
$$;

CREATE FUNCTION public.play_individual_join(p_event_id uuid, p_name text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    name text := btrim(regexp_replace(p_name, '[[:space:]]+', ' ', 'g'));
BEGIN
    IF NOT public.play_individual_available(p_event_id) THEN
        RAISE EXCEPTION 'Celebración no disponible' USING ERRCODE = '42501';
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

ALTER FUNCTION public.play_individual_progress(uuid) RENAME TO play_individual_quiz_progress;
REVOKE ALL ON FUNCTION public.play_individual_quiz_progress(uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.play_individual_progress(p_event_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    player uuid := auth.uid();
    base jsonb;
    phrase text;
    words jsonb;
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

    SELECT coalesce(jsonb_agg(jsonb_build_object('slot',x.slot,'path',m.thumb_path) ORDER BY x.slot),'[]')
    INTO photos FROM public.play_individual_moments x
    LEFT JOIN public.media m ON m.id=x.media_id AND m.moderation_status <> 'rejected'
    WHERE x.event_id=p_event_id AND x.user_id=player;
    SELECT secret_phrase INTO phrase FROM public.play_individual_events WHERE event_id=p_event_id;
    IF (base->>'game')::int = 4 AND phrase IS NOT NULL THEN
        SELECT jsonb_agg(jsonb_build_object('id',word_id,'text',word) ORDER BY md5(word_id))
        INTO words FROM (
            SELECT word, md5(player::text || p_event_id::text || ord::text) AS word_id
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

CREATE FUNCTION public.play_individual_save_moment(p_event_id uuid,p_slot integer,p_media_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    player uuid := auth.uid();
    current_game integer;
    current_state jsonb;
    previous uuid;
BEGIN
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

CREATE FUNCTION public.play_individual_solve(p_event_id uuid,p_words text[])
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    current_game integer;
    state jsonb;
    phrase text;
    guess text;
BEGIN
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

CREATE FUNCTION public.set_play_individual_phrase(p_slug text,p_phrase text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    target public.events%ROWTYPE;
    phrase text := btrim(regexp_replace(p_phrase,'[[:space:]]+',' ','g'));
    word_count integer := cardinality(string_to_array(phrase,' '));
BEGIN
    SELECT * INTO target FROM public.events WHERE slug=p_slug;
    IF NOT FOUND OR NOT (public.is_superadmin() OR (
        public.is_verified_event_client(target.id) AND
        coalesce((target.draft_config #>> '{playV2,accessControl,clientEditingAllowed}')::boolean,true)
    )) THEN
        RAISE EXCEPTION 'Acceso restringido' USING ERRCODE = '42501';
    END IF;
    IF phrase IS NULL OR char_length(phrase) NOT BETWEEN 4 AND 160 OR word_count NOT BETWEEN 2 AND 18
       OR (SELECT count(DISTINCT word) FROM unnest(string_to_array(phrase,' ')) AS t(word)) < 2 THEN
        RAISE EXCEPTION 'Escribe una frase de 2 a 18 palabras diferentes entre sí en al menos una posición' USING ERRCODE = '22023';
    END IF;
    UPDATE public.play_individual_events SET secret_phrase=phrase
    WHERE event_id=target.id AND (starts_at>clock_timestamp() OR secret_phrase IS NULL OR secret_phrase=phrase);
    IF NOT FOUND THEN RAISE EXCEPTION 'La frase está bloqueada o Play Individual no está configurado' USING ERRCODE = '55000'; END IF;
END;
$$;

CREATE FUNCTION public.play_individual_phrase_editor(p_slug text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT jsonb_build_object('phrase',p.secret_phrase,
        'editable',p.starts_at>statement_timestamp() OR p.secret_phrase IS NULL)
    FROM public.events e JOIN public.play_individual_events p ON p.event_id=e.id
    WHERE e.slug=p_slug AND (public.is_superadmin() OR (
        public.is_verified_event_client(e.id) AND
        coalesce((e.draft_config #>> '{playV2,accessControl,clientEditingAllowed}')::boolean,true)
    ))
$$;

-- La puntuación se deriva de registros inmutables. Los puntos no acreditan una identidad para premiación.
CREATE FUNCTION public.play_individual_score(p_event_id uuid,p_user_id uuid)
RETURNS bigint LANGUAGE sql STABLE SET search_path = '' AS $$
    SELECT coalesce((SELECT sum(points) FROM public.play_individual_answers
                     WHERE event_id=p_event_id AND user_id=p_user_id),0)
        + (SELECT count(*)*250 FROM public.play_individual_moments
           WHERE event_id=p_event_id AND user_id=p_user_id)
        + CASE WHEN p.game=5 THEN 1000 ELSE 0 END
    FROM public.play_individual_participants p
    WHERE p.event_id=p_event_id AND p.user_id=p_user_id
$$;
REVOKE ALL ON FUNCTION public.play_individual_score(uuid,uuid) FROM PUBLIC,anon,authenticated;

REVOKE ALL ON FUNCTION public.play_individual_progress(uuid),public.play_individual_join(uuid,text),
    public.play_individual_save_moment(uuid,integer,uuid),public.play_individual_solve(uuid,text[]),
    public.set_play_individual_phrase(text,text),public.play_individual_phrase_editor(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.play_individual_progress(uuid),public.play_individual_join(uuid,text),
    public.play_individual_save_moment(uuid,integer,uuid),public.play_individual_solve(uuid,text[]),
    public.set_play_individual_phrase(text,text),public.play_individual_phrase_editor(text) TO authenticated;

-- First phase: sequential quizzes. Only the RPCs are exposed to API roles.
CREATE TABLE public.play_individual_events (
    event_id uuid PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
    enabled boolean NOT NULL DEFAULT false,
    starts_at timestamptz NOT NULL,
    closes_at timestamptz CHECK (closes_at > starts_at),
    trivia jsonb NOT NULL CHECK (jsonb_typeof(trivia) = 'array' AND jsonb_array_length(trivia) = 10),
    dilemma jsonb NOT NULL CHECK (jsonb_typeof(dilemma) = 'array' AND jsonb_array_length(dilemma) = 5)
);

CREATE TABLE public.play_individual_participants (
    event_id uuid NOT NULL REFERENCES public.play_individual_events(event_id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    game smallint NOT NULL DEFAULT 1 CHECK (game BETWEEN 1 AND 3),
    PRIMARY KEY (event_id, user_id)
);

CREATE TABLE public.play_individual_answers (
    event_id uuid NOT NULL,
    user_id uuid NOT NULL,
    game smallint NOT NULL CHECK (game IN (1, 2)),
    question smallint NOT NULL CHECK (question BETWEEN 1 AND CASE game WHEN 1 THEN 10 ELSE 5 END),
    choice smallint NOT NULL CHECK (choice BETWEEN 1 AND CASE game WHEN 1 THEN 4 ELSE 2 END),
    points smallint NOT NULL CHECK (points IN (0, 100, 200)),
    PRIMARY KEY (event_id, user_id, game, question),
    FOREIGN KEY (event_id, user_id) REFERENCES public.play_individual_participants ON DELETE CASCADE
);

ALTER TABLE public.play_individual_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.play_individual_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.play_individual_answers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.play_individual_events, public.play_individual_participants,
    public.play_individual_answers FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.play_individual_validate_config()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    game_number integer;
    item jsonb;
    option_value jsonb;
    option_count integer;
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.starts_at <= clock_timestamp()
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

CREATE TRIGGER play_individual_validate_config
BEFORE INSERT OR UPDATE ON public.play_individual_events
FOR EACH ROW EXECUTE FUNCTION public.play_individual_validate_config();

CREATE FUNCTION public.play_individual_available(p_event_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT public.has_event_guest_access(p_event_id) AND EXISTS (
        SELECT 1 FROM public.play_individual_events WHERE event_id = p_event_id AND enabled
    )
$$;

CREATE FUNCTION public.play_individual_can_participate(p_event_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT public.has_event_guest_access(p_event_id) AND EXISTS (
        SELECT 1 FROM auth.users
        WHERE id = auth.uid() AND is_anonymous IS FALSE AND email_confirmed_at IS NOT NULL
    )
$$;

CREATE FUNCTION public.play_individual_progress(p_event_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    player uuid := auth.uid();
    config public.play_individual_events%ROWTYPE;
    current_game smallint;
    questions jsonb;
    answers jsonb;
BEGIN
    SELECT c.* INTO config FROM public.play_individual_events c
    JOIN public.events e ON e.id = c.event_id
    WHERE c.event_id = p_event_id AND c.enabled AND e.status IN ('published', 'live');
    IF NOT FOUND OR NOT public.play_individual_can_participate(p_event_id) THEN
        RAISE EXCEPTION 'Play unavailable' USING ERRCODE = '42501';
    END IF;
    IF statement_timestamp() < config.starts_at THEN
        RETURN jsonb_build_object('status', 'scheduled', 'startsAt', config.starts_at);
    END IF;

    SELECT game INTO current_game FROM public.play_individual_participants
    WHERE event_id = p_event_id AND user_id = player;
    current_game := coalesce(current_game, 1);
    SELECT coalesce(jsonb_agg(jsonb_build_object('game', game, 'question', question, 'choice', choice)
                             ORDER BY game, question), '[]'::jsonb)
    INTO answers FROM public.play_individual_answers WHERE event_id = p_event_id AND user_id = player;

    SELECT coalesce(jsonb_agg(jsonb_build_object('question', ordinal, 'prompt', item->'prompt',
                             'options', item->'options') ORDER BY ordinal), '[]'::jsonb)
    INTO questions FROM jsonb_array_elements(CASE current_game
        WHEN 1 THEN config.trivia WHEN 2 THEN config.dilemma ELSE '[]'::jsonb END
    ) WITH ORDINALITY AS items(item, ordinal);

    RETURN jsonb_build_object('status', CASE WHEN statement_timestamp() >= config.closes_at
        THEN 'closed' ELSE 'open' END, 'game', current_game, 'questions', questions, 'answers', answers);
END;
$$;

CREATE FUNCTION public.play_individual_save_answer(
    p_event_id uuid, p_game integer, p_question integer, p_choice integer
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    player uuid := auth.uid();
    config public.play_individual_events%ROWTYPE;
    current_game smallint;
    existing_choice smallint;
    correct_choice integer;
    question_count integer;
BEGIN
    IF NOT public.play_individual_can_participate(p_event_id) THEN
        RAISE EXCEPTION 'Play unavailable' USING ERRCODE = '42501';
    END IF;
    IF p_game IS NULL OR p_game NOT IN (1, 2) OR p_question IS NULL OR p_choice IS NULL THEN
        RAISE EXCEPTION 'Invalid Play answer' USING ERRCODE = '22023';
    END IF;
    question_count := CASE p_game WHEN 1 THEN 10 ELSE 5 END;
    IF p_question NOT BETWEEN 1 AND question_count
       OR p_choice NOT BETWEEN 1 AND (CASE p_game WHEN 1 THEN 4 ELSE 2 END) THEN
        RAISE EXCEPTION 'Invalid Play answer' USING ERRCODE = '22023';
    END IF;

    SELECT c.* INTO config FROM public.play_individual_events c
    JOIN public.events e ON e.id = c.event_id
    WHERE c.event_id = p_event_id AND c.enabled AND e.status IN ('published', 'live')
    FOR SHARE OF c, e;
    IF NOT FOUND OR clock_timestamp() < config.starts_at THEN
        RAISE EXCEPTION 'Play unavailable' USING ERRCODE = '42501';
    END IF;
    IF clock_timestamp() >= config.closes_at THEN
        IF EXISTS (SELECT 1 FROM public.play_individual_answers
            WHERE event_id = p_event_id AND user_id = player
              AND game = p_game AND question = p_question AND choice = p_choice) THEN
            RETURN public.play_individual_progress(p_event_id);
        END IF;
        RAISE EXCEPTION 'Play is closed' USING ERRCODE = '55000';
    END IF;

    INSERT INTO public.play_individual_participants (event_id, user_id)
    VALUES (p_event_id, player) ON CONFLICT DO NOTHING;
    SELECT game INTO current_game FROM public.play_individual_participants
    WHERE event_id = p_event_id AND user_id = player FOR UPDATE;

    SELECT choice INTO existing_choice FROM public.play_individual_answers
    WHERE event_id = p_event_id AND user_id = player AND game = p_game AND question = p_question;
    IF existing_choice = p_choice THEN
        RETURN public.play_individual_progress(p_event_id);
    END IF;
    IF clock_timestamp() >= config.closes_at THEN
        RAISE EXCEPTION 'Play is closed' USING ERRCODE = '55000';
    END IF;
    IF p_game <> current_game OR existing_choice IS NOT NULL THEN
        RAISE EXCEPTION 'Play answer is locked' USING ERRCODE = '55000';
    END IF;

    correct_choice := ((CASE p_game WHEN 1 THEN config.trivia ELSE config.dilemma END)
                       ->(p_question - 1)->>'correct')::integer;
    INSERT INTO public.play_individual_answers (event_id, user_id, game, question, choice, points)
    VALUES (p_event_id, player, p_game, p_question, p_choice,
        CASE WHEN p_choice = correct_choice THEN 1000 / question_count ELSE 0 END);

    IF (SELECT count(*) FROM public.play_individual_answers
        WHERE event_id = p_event_id AND user_id = player AND game = p_game) = question_count THEN
        UPDATE public.play_individual_participants SET game = game + 1
        WHERE event_id = p_event_id AND user_id = player;
    END IF;
    RETURN public.play_individual_progress(p_event_id);
END;
$$;

REVOKE ALL ON FUNCTION public.play_individual_validate_config() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.play_individual_can_participate(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.play_individual_progress(uuid),
    public.play_individual_save_answer(uuid, integer, integer, integer),
    public.play_individual_available(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.play_individual_progress(uuid),
    public.play_individual_save_answer(uuid, integer, integer, integer),
    public.play_individual_available(uuid) TO authenticated;

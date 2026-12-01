\set ON_ERROR_STOP on
BEGIN;

-- Minimal Supabase contracts in a disposable, empty PostgreSQL database.
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE SCHEMA auth;
CREATE TABLE auth.users (
    id uuid PRIMARY KEY, is_anonymous boolean NOT NULL DEFAULT false, email_confirmed_at timestamptz
);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
    SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
CREATE TABLE public.events (id uuid PRIMARY KEY, status text NOT NULL);
CREATE TABLE public.event_guest_access (event_id uuid, user_id uuid);
CREATE FUNCTION public.has_event_guest_access(p_event_id uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM public.event_guest_access
                   WHERE event_id = p_event_id AND user_id = auth.uid())
$$;
-- Model broad grants that Supabase can assign to new objects.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
\ir ../migrations/20261201000021_play_individual_progress.sql

INSERT INTO auth.users VALUES
('10000000-0000-0000-0000-000000000001', false, now()),
('10000000-0000-0000-0000-000000000002', false, now()),
('10000000-0000-0000-0000-000000000003', true, NULL),
('10000000-0000-0000-0000-000000000004', false, NULL);
INSERT INTO public.events VALUES
('20000000-0000-0000-0000-000000000001', 'published'),
('20000000-0000-0000-0000-000000000002', 'published'),
('20000000-0000-0000-0000-000000000003', 'published'),
('20000000-0000-0000-0000-000000000004', 'draft'),
('20000000-0000-0000-0000-000000000005', 'live');

INSERT INTO public.event_guest_access
SELECT events.id, users.id FROM public.events CROSS JOIN auth.users
WHERE users.id <> '10000000-0000-0000-0000-000000000002'
   OR events.id = '20000000-0000-0000-0000-000000000001';

INSERT INTO public.play_individual_events
SELECT id, id <> '20000000-0000-0000-0000-000000000005',
    now() + CASE WHEN id = '20000000-0000-0000-0000-000000000002' THEN interval '1 day' ELSE interval '-2 days' END,
    CASE WHEN id = '20000000-0000-0000-0000-000000000003' THEN now() - interval '1 hour' END,
    (SELECT jsonb_agg('{"prompt":"Trivia","options":["A","B","C","D"],"correct":2,"private":"hidden"}'::jsonb)
     FROM generate_series(1,10)),
    (SELECT jsonb_agg('{"prompt":"Dilemma","options":["A","B"],"correct":1}'::jsonb)
     FROM generate_series(1,5))
FROM public.events;

DO $$
BEGIN
    BEGIN
        UPDATE public.play_individual_events SET trivia = '[]'
        WHERE event_id = '20000000-0000-0000-0000-000000000001';
        RAISE EXCEPTION 'started config could be changed';
    EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
    END;
    BEGIN
        UPDATE public.play_individual_events SET dilemma = jsonb_set(dilemma,'{0,correct}','3')
        WHERE event_id = '20000000-0000-0000-0000-000000000002';
        RAISE EXCEPTION 'invalid answer key accepted';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
END;
$$;

SET LOCAL ROLE anon;
DO $$
BEGIN
    IF has_function_privilege(current_user, 'public.play_individual_progress(uuid)', 'EXECUTE')
       OR has_function_privilege(current_user, 'public.play_individual_save_answer(uuid,integer,integer,integer)', 'EXECUTE') THEN
        RAISE EXCEPTION 'anonymous RPC grant';
    END IF;
END;
$$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';
DO $$
DECLARE
    event_a constant uuid := '20000000-0000-0000-0000-000000000001';
    event_b constant uuid := '20000000-0000-0000-0000-000000000002';
    event_closed constant uuid := '20000000-0000-0000-0000-000000000003';
    event_unavailable uuid;
    state jsonb;
    question integer;
BEGIN
    state := public.play_individual_progress(event_a);
    IF jsonb_array_length(state->'questions') <> 10 OR state::text ~ '"(correct|private|points)"' THEN
        RAISE EXCEPTION 'invalid public projection';
    END IF;
    IF public.play_individual_progress(event_b)->>'status' <> 'scheduled'
       OR public.play_individual_progress(event_b) ? 'questions' THEN
        RAISE EXCEPTION 'scheduled game exposed';
    END IF;
    IF public.play_individual_progress(event_closed)->>'status' <> 'closed' THEN
        RAISE EXCEPTION 'close status missing';
    END IF;
    BEGIN
        PERFORM public.play_individual_save_answer(event_closed, 1, 1, 2);
        RAISE EXCEPTION 'closed write accepted';
    EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
    END;
    FOREACH event_unavailable IN ARRAY ARRAY[event_b, '20000000-0000-0000-0000-000000000004'::uuid,
                                                  '20000000-0000-0000-0000-000000000005'::uuid] LOOP
        BEGIN
            PERFORM public.play_individual_save_answer(event_unavailable, 1, 1, 2);
            RAISE EXCEPTION 'unavailable event accepted';
        EXCEPTION WHEN insufficient_privilege THEN NULL;
        END;
    END LOOP;
    BEGIN
        PERFORM public.play_individual_save_answer(event_a, 2, 1, 1);
        RAISE EXCEPTION 'sequence bypass';
    EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
    END;
    BEGIN
        PERFORM public.play_individual_save_answer(event_a, 1, 1, 5);
        RAISE EXCEPTION 'invalid choice accepted';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
    BEGIN
        PERFORM trivia FROM public.play_individual_events;
        RAISE EXCEPTION 'private config accessible';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        UPDATE public.play_individual_answers SET points = 200;
        RAISE EXCEPTION 'direct scoring available';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;

    FOR question IN 1..10 LOOP
        state := public.play_individual_save_answer(event_a, 1, question, 2);
    END LOOP;
    IF state->>'game' <> '2' OR jsonb_array_length(state->'questions') <> 5
       OR public.play_individual_save_answer(event_a, 1, 10, 2) <> state THEN
        RAISE EXCEPTION 'trivia advance or retry failed';
    END IF;
    BEGIN
        PERFORM public.play_individual_save_answer(event_a, 1, 10, 1);
        RAISE EXCEPTION 'accepted answer was overwritten';
    EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
    END;
    FOR question IN 1..5 LOOP
        state := public.play_individual_save_answer(event_a, 2, question, CASE WHEN question = 5 THEN 2 ELSE 1 END);
    END LOOP;
    IF state->>'game' <> '3' OR jsonb_array_length(state->'answers') <> 15
       OR state <> public.play_individual_progress(event_a) THEN
        RAISE EXCEPTION 'dilemma advance or recovery failed';
    END IF;

    PERFORM set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
    state := public.play_individual_progress(event_a);
    IF state->>'game' <> '1' OR state->'answers' <> '[]'::jsonb THEN
        RAISE EXCEPTION 'cross-user progress exposed';
    END IF;
    IF public.play_individual_available(event_b) THEN
        RAISE EXCEPTION 'unauthorized event advertised';
    END IF;
    BEGIN
        PERFORM public.play_individual_progress(event_b);
        RAISE EXCEPTION 'unauthorized event readable';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        PERFORM public.play_individual_save_answer(event_b, 1, 1, 2);
        RAISE EXCEPTION 'unauthorized event writable';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    FOR question IN 3..4 LOOP
        PERFORM set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-00000000000' || question, true);
        IF NOT public.play_individual_available(event_a) THEN
            RAISE EXCEPTION 'invitation should advertise Play before identification';
        END IF;
        BEGIN
            PERFORM public.play_individual_progress(event_a);
            RAISE EXCEPTION 'unverified guest can read progress';
        EXCEPTION WHEN insufficient_privilege THEN NULL;
        END;
        BEGIN
            PERFORM public.play_individual_save_answer(event_a, 1, 1, 2);
            RAISE EXCEPTION 'unverified guest can save progress';
        EXCEPTION WHEN insufficient_privilege THEN NULL;
        END;
    END LOOP;
    PERFORM set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
    IF public.play_individual_progress(event_closed)->'answers' <> '[]'::jsonb THEN
        RAISE EXCEPTION 'cross-event progress exposed';
    END IF;
END;
$$;

RESET ROLE;
DO $$
BEGIN
    IF (SELECT sum(points) FROM public.play_individual_answers WHERE game = 1) IS DISTINCT FROM 1000
       OR (SELECT sum(points) FROM public.play_individual_answers WHERE game = 2) IS DISTINCT FROM 800
       OR (SELECT count(*) FROM public.play_individual_participants) <> 1 THEN
        RAISE EXCEPTION 'incorrect server scoring or duplicate participant';
    END IF;
END;
$$;
ROLLBACK;
\echo Play individual PostgreSQL assertions passed

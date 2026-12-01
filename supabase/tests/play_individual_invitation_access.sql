\set ON_ERROR_STOP on
BEGIN;

-- Run against a disposable database with the complete migration chain loaded.
INSERT INTO auth.users (id, email, email_confirmed_at, is_anonymous, raw_user_meta_data)
VALUES
    ('81000000-0000-0000-0000-000000000001', 'play-owner@example.test', now(), false, '{}'),
    ('81000000-0000-0000-0000-000000000002', 'play-guest-a@example.test', now(), false, '{}'),
    ('81000000-0000-0000-0000-000000000003', 'play-guest-b@example.test', now(), false, '{}');

INSERT INTO public.events (id, owner_id, slug, title, status, published_config, require_guest_pin, is_test_data)
VALUES ('82000000-0000-0000-0000-000000000001', '81000000-0000-0000-0000-000000000001',
        'play-invitation-assertion', 'Play integration', 'published', '{}', true, true);
INSERT INTO public.event_security_settings (event_id, access_pin_hash)
VALUES ('82000000-0000-0000-0000-000000000001', encode(extensions.digest('4312', 'sha256'), 'hex'));

INSERT INTO public.play_individual_events (event_id, enabled, starts_at, trivia, dilemma)
SELECT '82000000-0000-0000-0000-000000000001', true, now() - interval '1 minute',
    (SELECT jsonb_agg('{"prompt":"Trivia","options":["A","B","C","D"],"correct":2}'::jsonb) FROM generate_series(1,10)),
    (SELECT jsonb_agg('{"prompt":"Dilemma","options":["A","B"],"correct":1}'::jsonb) FROM generate_series(1,5));

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.role = 'authenticated';
SET LOCAL request.jwt.claim.sub = '81000000-0000-0000-0000-000000000002';

DO $$
DECLARE
    celebration constant uuid := '82000000-0000-0000-0000-000000000001';
BEGIN
    IF (SELECT access_granted FROM public.validate_and_grant_guest_access('play-invitation-assertion', NULL))
        IS DISTINCT FROM false OR public.play_individual_available(celebration) THEN
        RAISE EXCEPTION 'PIN challenge was bypassed';
    END IF;
    BEGIN
        PERFORM public.play_individual_save_answer(celebration, 1, 1, 2);
        RAISE EXCEPTION 'write without invitation succeeded';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    IF (SELECT access_granted FROM public.validate_and_grant_guest_access('play-invitation-assertion', '4312'))
        IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'valid PIN rejected';
    END IF;
END;
$$;

DO $$
DECLARE
    celebration constant uuid := '82000000-0000-0000-0000-000000000001';
    saved jsonb;
BEGIN
    IF NOT public.play_individual_available(celebration) THEN
        RAISE EXCEPTION 'valid invitation not reflected in Play';
    END IF;
    IF public.play_individual_progress(celebration)->>'status' IS DISTINCT FROM 'join' THEN
        RAISE EXCEPTION 'Play did not require a name before starting';
    END IF;
    PERFORM public.play_individual_join(celebration, 'Invitado A');
    saved := public.play_individual_save_answer(celebration, 1, 1, 2);
    IF jsonb_array_length(saved->'answers') <> 1
       OR public.play_individual_save_answer(celebration, 1, 1, 2) <> saved THEN
        RAISE EXCEPTION 'answer did not save idempotently';
    END IF;
END;
$$;

SET LOCAL request.jwt.claim.sub = '81000000-0000-0000-0000-000000000003';
SELECT access_granted FROM public.validate_and_grant_guest_access('play-invitation-assertion', '4312');
SELECT public.play_individual_join('82000000-0000-0000-0000-000000000001', 'Invitado B');
DO $$
BEGIN
    IF public.play_individual_progress('82000000-0000-0000-0000-000000000001')->'answers'
        IS DISTINCT FROM '[]'::jsonb THEN
        RAISE EXCEPTION 'another participant saw the first answer';
    END IF;
END;
$$;

SET LOCAL request.jwt.claim.sub = '81000000-0000-0000-0000-000000000002';
DO $$
BEGIN
    IF public.play_individual_progress('82000000-0000-0000-0000-000000000001')->'answers'
        IS DISTINCT FROM '[{"game":1,"question":1,"choice":2}]'::jsonb THEN
        RAISE EXCEPTION 'same identity could not retrieve its answer';
    END IF;
END;
$$;
ROLLBACK;
\echo Play invitation integration assertions passed

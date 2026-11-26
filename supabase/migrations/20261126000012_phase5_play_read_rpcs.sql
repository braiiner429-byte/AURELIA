-- ==============================================================================
-- AUREVIA — FASE 5: RPCs DE LECTURA SEGURA PARA BINGO, QR HUNTER, BUZZER Y RULETA
-- ==============================================================================

-- 1. Vista segura de Bingo Fotográfico (sin exponer fotos de otros participantes sin aprobar ni reutilizar tokens)
CREATE OR REPLACE FUNCTION public.get_bingo_board_view(p_activity_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_act public.activities%ROWTYPE;
    v_part_id UUID;
    v_challenges JSONB;
    v_submissions JSONB;
    v_my_media JSONB;
BEGIN
    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id;
    IF v_act.id IS NULL THEN
        RETURN jsonb_build_object('error', 'Actividad no encontrada.');
    END IF;

    IF v_uid IS NOT NULL THEN
        SELECT id INTO v_part_id
        FROM public.activity_participants
        WHERE event_id = v_act.event_id AND user_id = v_uid
        LIMIT 1;
    END IF;

    SELECT COALESCE(jsonb_agg(to_jsonb(pc) ORDER BY pc.position_index ASC), '[]'::jsonb)
    INTO v_challenges
    FROM public.photo_challenges pc
    WHERE pc.activity_id = p_activity_id AND pc.is_active = TRUE;

    IF v_part_id IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(to_jsonb(cs)), '[]'::jsonb)
        INTO v_submissions
        FROM public.challenge_submissions cs
        WHERE cs.activity_id = p_activity_id AND cs.participant_id = v_part_id;

        SELECT COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id', m.id,
                    'thumb_path', m.thumb_path,
                    'caption', m.caption,
                    'created_at', m.created_at
                ) ORDER BY m.created_at DESC
            ),
            '[]'::jsonb
        ) INTO v_my_media
        FROM public.media m
        WHERE m.event_id = v_act.event_id
          AND m.uploader_user_id = v_uid
          AND m.moderation_status <> 'rejected';
    END IF;

    RETURN jsonb_build_object(
        'challenges', v_challenges,
        'submissions', COALESCE(v_submissions, '[]'::jsonb),
        'my_media', COALESCE(v_my_media, '[]'::jsonb)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Vista segura de QR Hunter (OCULTA station_token al público; solo pistas, orden y progreso)
CREATE OR REPLACE FUNCTION public.get_qr_hunter_view(p_activity_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_act public.activities%ROWTYPE;
    v_part_id UUID;
    v_stations JSONB;
    v_claims JSONB;
BEGIN
    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id;
    IF v_act.id IS NULL THEN
        RETURN jsonb_build_object('error', 'Actividad no encontrada.');
    END IF;

    IF v_uid IS NOT NULL THEN
        SELECT id INTO v_part_id
        FROM public.activity_participants
        WHERE event_id = v_act.event_id AND user_id = v_uid
        LIMIT 1;
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', qs.id,
                'station_order', qs.station_order,
                'title', qs.title,
                'clue', qs.clue,
                'points', qs.points,
                'is_active', qs.is_active
            ) ORDER BY qs.station_order ASC
        ),
        '[]'::jsonb
    ) INTO v_stations
    FROM public.qr_stations qs
    WHERE qs.activity_id = p_activity_id AND qs.is_active = TRUE;

    IF v_part_id IS NOT NULL THEN
        SELECT COALESCE(jsonb_agg(to_jsonb(qsc)), '[]'::jsonb)
        INTO v_claims
        FROM public.qr_station_claims qsc
        WHERE qsc.activity_id = p_activity_id AND qsc.participant_id = v_part_id;
    END IF;

    RETURN jsonb_build_object(
        'stations', v_stations,
        'claims', COALESCE(v_claims, '[]'::jsonb),
        'sequential', COALESCE((v_act.config_json->>'sequential')::BOOLEAN, FALSE)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. Vista segura de Live Buzzer
CREATE OR REPLACE FUNCTION public.get_buzzer_round_view(
    p_activity_id UUID,
    p_round_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_act public.activities%ROWTYPE;
    v_round public.activity_rounds%ROWTYPE;
    v_part_id UUID;
    v_entries JSONB;
    v_my_entry JSONB := NULL;
BEGIN
    SELECT * INTO v_act FROM public.activities WHERE id = p_activity_id;
    IF v_act.id IS NULL THEN
        RETURN jsonb_build_object('error', 'Actividad no encontrada.');
    END IF;

    IF p_round_id IS NOT NULL THEN
        SELECT * INTO v_round FROM public.activity_rounds WHERE id = p_round_id AND activity_id = p_activity_id;
    ELSE
        SELECT * INTO v_round FROM public.activity_rounds
        WHERE activity_id = p_activity_id
        ORDER BY round_number DESC LIMIT 1;
    END IF;

    IF v_round.id IS NULL THEN
        RETURN jsonb_build_object('round', NULL, 'entries', '[]'::jsonb, 'my_entry', NULL);
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', be.id,
                'server_seq', be.server_seq,
                'status', be.status,
                'points_awarded', be.points_awarded,
                'pressed_at', be.pressed_at,
                'display_name', ap.display_name,
                'team_name', gt.name
            ) ORDER BY be.server_seq ASC
        ),
        '[]'::jsonb
    ) INTO v_entries
    FROM public.buzzer_entries be
    JOIN public.activity_participants ap ON ap.id = be.participant_id
    LEFT JOIN public.game_teams gt ON gt.id = be.team_id
    WHERE be.round_id = v_round.id;

    IF v_uid IS NOT NULL THEN
        SELECT id INTO v_part_id FROM public.activity_participants WHERE event_id = v_act.event_id AND user_id = v_uid LIMIT 1;
        IF v_part_id IS NOT NULL THEN
            SELECT to_jsonb(be) INTO v_my_entry
            FROM public.buzzer_entries be
            WHERE be.round_id = v_round.id AND be.participant_id = v_part_id
            LIMIT 1;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'round', to_jsonb(v_round),
        'entries', v_entries,
        'my_entry', v_my_entry
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Vista segura de Ruleta VIP
CREATE OR REPLACE FUNCTION public.get_raffle_view(p_activity_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_prizes JSONB;
    v_results JSONB;
BEGIN
    SELECT COALESCE(jsonb_agg(to_jsonb(rp) ORDER BY rp.sort_order ASC), '[]'::jsonb)
    INTO v_prizes
    FROM public.raffle_prizes rp
    WHERE rp.activity_id = p_activity_id;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', rr.id,
                'prize_id', rr.prize_id,
                'prize_title', rp.title,
                'winner_label', rr.winner_label,
                'drawn_at', rr.drawn_at
            ) ORDER BY rr.drawn_at DESC
        ),
        '[]'::jsonb
    ) INTO v_results
    FROM public.raffle_results rr
    JOIN public.raffle_prizes rp ON rp.id = rr.prize_id
    WHERE rr.activity_id = p_activity_id AND rr.is_published = TRUE;

    RETURN jsonb_build_object('prizes', v_prizes, 'results', v_results);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

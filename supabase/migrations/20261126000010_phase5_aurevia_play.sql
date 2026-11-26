-- ==============================================================================
-- AUREVIA — FASE 5: AUREVIA PLAY (Motor Universal de Juegos, Competencias
-- y Experiencias Interactivas en Tiempo Real)
-- ==============================================================================
-- Principios de arquitectura y seguridad:
-- 1. Aislamiento estricto por event_id y propietario (is_event_owner).
-- 2. Reutilización de events, event_tables, invitation_groups, guests y media.
-- 3. Transiciones de estado y temporizadores validados en el servidor (NOW()).
-- 4. Puntuación transaccional con idempotency_key; sin escritura pública directa.
-- 5. Protección de respuestas correctas de Trivia hasta el cierre de ronda.
-- 6. Sincronización Realtime vía activity_live_state y score_transactions.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. EQUIPOS / MESAS PARA COMPETENCIAS (game_teams)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.game_teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    table_id UUID REFERENCES public.event_tables(id) ON DELETE SET NULL,
    name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 100),
    color TEXT NOT NULL DEFAULT '#14261F',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, name)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_game_teams_event_table
    ON public.game_teams(event_id, table_id)
    WHERE table_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_game_teams_event ON public.game_teams(event_id, is_active);

CREATE TRIGGER trg_game_teams_updated_at
BEFORE UPDATE ON public.game_teams
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. PARTICIPANTES DE AUREVIA PLAY (activity_participants)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invitation_group_id UUID REFERENCES public.invitation_groups(id) ON DELETE SET NULL,
    team_id UUID REFERENCES public.game_teams(id) ON DELETE SET NULL,
    display_name TEXT NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 80),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_reaction_at TIMESTAMPTZ,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_activity_participants_event ON public.activity_participants(event_id, is_active);
CREATE INDEX IF NOT EXISTS idx_activity_participants_team ON public.activity_participants(team_id);

-- ------------------------------------------------------------------------------
-- 3. ACTIVIDADES DEL GAME ENGINE (activities)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL CHECK (
        activity_type IN (
            'trivia_live',
            'table_battle',
            'photo_bingo',
            'vip_raffle',
            'dj_booth',
            'live_buzzer',
            'qr_hunter',
            'live_reactions'
        )
    ),
    title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
    description TEXT NOT NULL DEFAULT '',
    instructions TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (
        status IN ('draft', 'ready', 'active', 'paused', 'closed', 'cancelled')
    ),
    participation_mode TEXT NOT NULL DEFAULT 'both' CHECK (
        participation_mode IN ('individual', 'team', 'both')
    ),
    scoring_mode TEXT NOT NULL DEFAULT 'total' CHECK (
        scoring_mode IN ('total', 'average_eligible')
    ),
    rounds_count INTEGER NOT NULL DEFAULT 1 CHECK (rounds_count BETWEEN 1 AND 100),
    duration_seconds INTEGER NOT NULL DEFAULT 30 CHECK (duration_seconds BETWEEN 5 AND 3600),
    max_attempts INTEGER NOT NULL DEFAULT 1 CHECK (max_attempts BETWEEN 1 AND 100),
    base_points INTEGER NOT NULL DEFAULT 100 CHECK (base_points BETWEEN 0 AND 10000),
    speed_bonus_max INTEGER NOT NULL DEFAULT 50 CHECK (speed_bonus_max BETWEEN 0 AND 5000),
    opens_at TIMESTAMPTZ,
    closes_at TIMESTAMPTZ,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ranking_published BOOLEAN NOT NULL DEFAULT TRUE,
    current_round_number INTEGER NOT NULL DEFAULT 0,
    config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activities_event_status ON public.activities(event_id, status, is_enabled);

CREATE TRIGGER trg_activities_updated_at
BEFORE UPDATE ON public.activities
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 4. RONDAS DE ACTIVIDAD (activity_rounds)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_rounds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL CHECK (round_number >= 1),
    title TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'paused', 'closed')),
    duration_seconds INTEGER NOT NULL DEFAULT 30 CHECK (duration_seconds BETWEEN 5 AND 3600),
    started_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    paused_remaining_seconds INTEGER,
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (activity_id, round_number)
);

CREATE INDEX IF NOT EXISTS idx_activity_rounds_activity ON public.activity_rounds(activity_id, round_number);

-- ------------------------------------------------------------------------------
-- 5. ESTADO EN VIVO POR EVENTO PARA REALTIME (activity_live_state)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_live_state (
    event_id UUID PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
    active_activity_id UUID REFERENCES public.activities(id) ON DELETE SET NULL,
    active_round_id UUID REFERENCES public.activity_rounds(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'idle',
    round_ends_at TIMESTAMPTZ,
    payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 6. TRANSACCIONES DE PUNTUACIÓN (score_transactions)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.score_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    participant_id UUID REFERENCES public.activity_participants(id) ON DELETE CASCADE,
    team_id UUID REFERENCES public.game_teams(id) ON DELETE SET NULL,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    round_id UUID REFERENCES public.activity_rounds(id) ON DELETE SET NULL,
    points INTEGER NOT NULL CHECK (points BETWEEN -50000 AND 50000),
    reason TEXT NOT NULL CHECK (char_length(trim(reason)) BETWEEN 2 AND 200),
    source_reference TEXT NOT NULL DEFAULT '',
    idempotency_key TEXT NOT NULL UNIQUE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_score_tx_event_participant ON public.score_transactions(event_id, participant_id);
CREATE INDEX IF NOT EXISTS idx_score_tx_event_team ON public.score_transactions(event_id, team_id);
CREATE INDEX IF NOT EXISTS idx_score_tx_event_activity ON public.score_transactions(event_id, activity_id);

-- ------------------------------------------------------------------------------
-- 7. TRIVIA LIVE (activity_questions, activity_options, activity_responses)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL DEFAULT 1 CHECK (round_number >= 1),
    question_text TEXT NOT NULL CHECK (char_length(trim(question_text)) BETWEEN 2 AND 400),
    duration_seconds INTEGER NOT NULL DEFAULT 25 CHECK (duration_seconds BETWEEN 5 AND 300),
    points INTEGER NOT NULL DEFAULT 100 CHECK (points BETWEEN 10 AND 5000),
    speed_bonus_max INTEGER NOT NULL DEFAULT 50 CHECK (speed_bonus_max BETWEEN 0 AND 2000),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_questions_activity ON public.activity_questions(activity_id, sort_order);

CREATE TABLE IF NOT EXISTS public.activity_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.activity_questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL CHECK (char_length(trim(option_text)) BETWEEN 1 AND 200),
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_activity_options_question ON public.activity_options(question_id, sort_order);

CREATE TABLE IF NOT EXISTS public.activity_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    round_id UUID NOT NULL REFERENCES public.activity_rounds(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.activity_questions(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.activity_participants(id) ON DELETE CASCADE,
    option_id UUID NOT NULL REFERENCES public.activity_options(id) ON DELETE CASCADE,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    response_ms INTEGER NOT NULL DEFAULT 0 CHECK (response_ms >= 0),
    points_awarded INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (round_id, question_id, participant_id)
);

CREATE INDEX IF NOT EXISTS idx_activity_responses_round ON public.activity_responses(round_id, question_id);

-- ------------------------------------------------------------------------------
-- 8. BINGO FOTOGRÁFICO (photo_challenges, challenge_submissions)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.photo_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    position_index INTEGER NOT NULL CHECK (position_index BETWEEN 0 AND 8),
    title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 100),
    description TEXT NOT NULL DEFAULT '',
    points INTEGER NOT NULL DEFAULT 50 CHECK (points BETWEEN 0 AND 2000),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (activity_id, position_index)
);

CREATE TABLE IF NOT EXISTS public.challenge_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    challenge_id UUID NOT NULL REFERENCES public.photo_challenges(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.activity_participants(id) ON DELETE CASCADE,
    team_id UUID REFERENCES public.game_teams(id) ON DELETE SET NULL,
    media_id UUID NOT NULL REFERENCES public.media(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('pending', 'submitted', 'approved', 'rejected')),
    reviewer_note TEXT NOT NULL DEFAULT '',
    reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (activity_id, challenge_id, participant_id),
    UNIQUE (activity_id, media_id)
);

CREATE INDEX IF NOT EXISTS idx_challenge_submissions_activity ON public.challenge_submissions(activity_id, status);

-- ------------------------------------------------------------------------------
-- 9. RULETA VIP (raffle_prizes, raffle_results)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.raffle_prizes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
    description TEXT NOT NULL DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 50),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.raffle_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    prize_id UUID NOT NULL REFERENCES public.raffle_prizes(id) ON DELETE CASCADE,
    participant_id UUID REFERENCES public.activity_participants(id) ON DELETE SET NULL,
    team_id UUID REFERENCES public.game_teams(id) ON DELETE SET NULL,
    winner_label TEXT NOT NULL,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    drawn_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    drawn_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_raffle_results_activity ON public.raffle_results(activity_id, drawn_at DESC);

-- ------------------------------------------------------------------------------
-- 10. CABINA DJ INTERACTIVA (song_requests, song_votes)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.song_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.activity_participants(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
    artist TEXT NOT NULL CHECK (char_length(trim(artist)) BETWEEN 1 AND 120),
    note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 200),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'played', 'blocked')),
    duel_group_id TEXT,
    merged_into_id UUID REFERENCES public.song_requests(id) ON DELETE SET NULL,
    votes_count INTEGER NOT NULL DEFAULT 0 CHECK (votes_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_song_requests_event ON public.song_requests(event_id, status, votes_count DESC);

CREATE TABLE IF NOT EXISTS public.song_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    song_request_id UUID NOT NULL REFERENCES public.song_requests(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.activity_participants(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (song_request_id, participant_id)
);

-- ------------------------------------------------------------------------------
-- 11. LIVE BUZZER (buzzer_entries)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.buzzer_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    round_id UUID NOT NULL REFERENCES public.activity_rounds(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.activity_participants(id) ON DELETE CASCADE,
    team_id UUID REFERENCES public.game_teams(id) ON DELETE SET NULL,
    server_seq BIGSERIAL,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'selected', 'dismissed')),
    points_awarded INTEGER NOT NULL DEFAULT 0,
    pressed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (round_id, participant_id)
);

CREATE INDEX IF NOT EXISTS idx_buzzer_entries_round_seq ON public.buzzer_entries(round_id, server_seq ASC);

-- ------------------------------------------------------------------------------
-- 12. QR HUNTER (qr_stations, qr_station_claims)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.qr_stations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    station_order INTEGER NOT NULL DEFAULT 1 CHECK (station_order >= 1),
    title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 100),
    clue TEXT NOT NULL DEFAULT '',
    points INTEGER NOT NULL DEFAULT 100 CHECK (points BETWEEN 1 AND 5000),
    station_token TEXT NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_qr_stations_activity ON public.qr_stations(activity_id, station_order);

CREATE TABLE IF NOT EXISTS public.qr_station_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
    station_id UUID NOT NULL REFERENCES public.qr_stations(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.activity_participants(id) ON DELETE CASCADE,
    team_id UUID REFERENCES public.game_teams(id) ON DELETE SET NULL,
    points_awarded INTEGER NOT NULL DEFAULT 0,
    claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (station_id, participant_id)
);

-- ------------------------------------------------------------------------------
-- 13. ROW LEVEL SECURITY (RLS) ESTRICTO
-- ------------------------------------------------------------------------------
ALTER TABLE public.game_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_live_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.score_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photo_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raffle_prizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raffle_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buzzer_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_station_claims ENABLE ROW LEVEL SECURITY;

-- Políticas de propietario (is_event_owner) en todas las tablas de Fase 5
CREATE POLICY "game_teams_owner_all" ON public.game_teams FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "activity_participants_owner_all" ON public.activity_participants FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "activities_owner_all" ON public.activities FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "activity_rounds_owner_all" ON public.activity_rounds FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "activity_live_state_owner_all" ON public.activity_live_state FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "score_transactions_owner_select" ON public.score_transactions FOR SELECT USING (public.is_event_owner(event_id));
CREATE POLICY "activity_questions_owner_all" ON public.activity_questions FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "activity_options_owner_all" ON public.activity_options FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "activity_responses_owner_select" ON public.activity_responses FOR SELECT USING (public.is_event_owner(event_id));
CREATE POLICY "photo_challenges_owner_all" ON public.photo_challenges FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "challenge_submissions_owner_all" ON public.challenge_submissions FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "raffle_prizes_owner_all" ON public.raffle_prizes FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "raffle_results_owner_all" ON public.raffle_results FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "song_requests_owner_all" ON public.song_requests FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "song_votes_owner_select" ON public.song_votes FOR SELECT USING (public.is_event_owner(event_id));
CREATE POLICY "buzzer_entries_owner_all" ON public.buzzer_entries FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "qr_stations_owner_all" ON public.qr_stations FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));
CREATE POLICY "qr_station_claims_owner_select" ON public.qr_station_claims FOR SELECT USING (public.is_event_owner(event_id));

-- Lectura limitada en tiempo real para invitados autenticados (sin exponer respuestas correctas ni datos privados)
CREATE POLICY "activity_live_state_guest_select" ON public.activity_live_state
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_id AND e.status IN ('published', 'live')
        )
    );

CREATE POLICY "activities_guest_select" ON public.activities
    FOR SELECT TO authenticated
    USING (
        is_enabled = TRUE
        AND status IN ('ready', 'active', 'paused', 'closed')
        AND EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_id AND e.status IN ('published', 'live')
        )
    );

CREATE POLICY "song_requests_guest_select" ON public.song_requests
    FOR SELECT TO authenticated
    USING (
        status IN ('pending', 'approved', 'played')
        AND EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_id AND e.status IN ('published', 'live')
        )
    );

-- Nota: activity_options, score_transactions, activity_responses, qr_stations (tokens)
-- NO tienen política SELECT pública: se consultan exclusivamente mediante RPCs SECURITY DEFINER
-- que ocultan is_correct hasta el cierre y evitan exponer tokens o datos personales.

-- Habilitar Realtime únicamente en activity_live_state y song_requests
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'activity_live_state'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_live_state;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'song_requests'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.song_requests;
    END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 14. PRIVILEGIOS MÍNIMOS
-- ------------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_teams TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_participants TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activities TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_rounds TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_live_state TO authenticated;
GRANT SELECT ON public.score_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_questions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_options TO authenticated;
GRANT SELECT ON public.activity_responses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.photo_challenges TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.challenge_submissions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.raffle_prizes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.raffle_results TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.song_requests TO authenticated;
GRANT SELECT ON public.song_votes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.buzzer_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.qr_stations TO authenticated;
GRANT SELECT ON public.qr_station_claims TO authenticated;

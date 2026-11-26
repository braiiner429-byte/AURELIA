-- ==============================================================================
-- AUREVIA - MIGRACIÓN 007 (FASE 3): INVITADOS, TOKENS, RSVP, MESAS Y CHECK-IN
-- ==============================================================================
-- Conserva intactas las migraciones 001..006.
-- Principios de seguridad:
-- 1. Aislamiento total por event_id y propietario (is_event_owner).
-- 2. RLS estricto: ningún invitado puede consultar tablas de otras familias ni datos de otros eventos.
-- 3. Tokens opacos de 48 hex chars generados en servidor (gen_random_bytes(24)) + hash SHA-256.
-- 4. Validación server-side de cupos autorizados, fecha límite, consentimiento y rate-limiting.
-- 5. Asignación de mesas transaccional con bloqueo FOR UPDATE para evitar sobreocupación.
-- ==============================================================================

-- 1. Ampliar events con fecha límite de RSVP e indicaciones para el buscador de mesas
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS rsvp_deadline TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS table_welcome_note TEXT NOT NULL DEFAULT '';

-- ------------------------------------------------------------------------------
-- 2. TABLA: invitation_groups (Invitaciones individuales o familiares)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invitation_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    group_name TEXT NOT NULL CHECK (length(trim(group_name)) BETWEEN 2 AND 140),
    group_type TEXT NOT NULL DEFAULT 'family' CHECK (group_type IN ('individual', 'family', 'vip', 'group')),
    category_label TEXT NOT NULL DEFAULT 'General',
    authorized_quota INTEGER NOT NULL DEFAULT 1 CHECK (authorized_quota BETWEEN 1 AND 25),
    contact_phone TEXT NOT NULL DEFAULT '',
    contact_email TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    is_test_data BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invitation_groups_event ON public.invitation_groups(event_id, created_at DESC);

CREATE TRIGGER trg_invitation_groups_updated_at
BEFORE UPDATE ON public.invitation_groups
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 3. TABLA: guests (Personas dentro de cada grupo o invitación)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.guests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES public.invitation_groups(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL CHECK (length(trim(full_name)) BETWEEN 2 AND 140),
    normalized_name TEXT NOT NULL,
    role_in_group TEXT NOT NULL DEFAULT 'companion' CHECK (role_in_group IN ('primary', 'companion')),
    is_minor BOOLEAN NOT NULL DEFAULT FALSE,
    dietary_notes TEXT NOT NULL DEFAULT '',
    attendance_status TEXT NOT NULL DEFAULT 'pending' CHECK (attendance_status IN ('pending', 'confirmed', 'declined')),
    phone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, group_id, normalized_name)
);

CREATE INDEX IF NOT EXISTS idx_guests_event ON public.guests(event_id);
CREATE INDEX IF NOT EXISTS idx_guests_group ON public.guests(group_id);
CREATE INDEX IF NOT EXISTS idx_guests_event_norm ON public.guests(event_id, normalized_name);

CREATE TRIGGER trg_guests_updated_at
BEFORE UPDATE ON public.guests
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Normalizador automático de nombre para detección de duplicados
CREATE OR REPLACE FUNCTION public.normalize_guest_name_trigger()
RETURNS TRIGGER AS $$
BEGIN
    NEW.normalized_name := lower(regexp_replace(trim(NEW.full_name), '\s+', ' ', 'g'));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_guests_normalize_name
BEFORE INSERT OR UPDATE OF full_name ON public.guests
FOR EACH ROW EXECUTE FUNCTION public.normalize_guest_name_trigger();

-- ------------------------------------------------------------------------------
-- 4. TABLA: invitation_tokens (Tokens seguros, opacos y revocables por grupo)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invitation_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES public.invitation_groups(id) ON DELETE CASCADE,
    token_value TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    revoked_at TIMESTAMPTZ,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_token_per_group
ON public.invitation_tokens(group_id) WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_invitation_tokens_hash ON public.invitation_tokens(token_hash);

-- ------------------------------------------------------------------------------
-- 5. TABLA: rsvp_responses (Estado agregado de confirmación y consentimiento)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rsvp_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    group_id UUID NOT NULL UNIQUE REFERENCES public.invitation_groups(id) ON DELETE CASCADE,
    overall_status TEXT NOT NULL DEFAULT 'pending' CHECK (overall_status IN ('pending', 'confirmed', 'partial', 'declined')),
    confirmed_count INTEGER NOT NULL DEFAULT 0 CHECK (confirmed_count >= 0),
    dietary_summary TEXT NOT NULL DEFAULT '',
    guest_message TEXT NOT NULL DEFAULT '',
    data_consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    data_consent_at TIMESTAMPTZ,
    submitted_by_user_id UUID REFERENCES auth.users(id),
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rsvp_responses_event ON public.rsvp_responses(event_id, overall_status);

CREATE TRIGGER trg_rsvp_responses_updated_at
BEFORE UPDATE ON public.rsvp_responses
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 6. TABLAS: event_tables y table_assignments
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    table_number INTEGER NOT NULL CHECK (table_number >= 1),
    table_name TEXT NOT NULL CHECK (length(trim(table_name)) BETWEEN 1 AND 100),
    capacity INTEGER NOT NULL DEFAULT 8 CHECK (capacity BETWEEN 1 AND 50),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, table_number)
);

CREATE INDEX IF NOT EXISTS idx_event_tables_event ON public.event_tables(event_id, table_number);

CREATE TRIGGER trg_event_tables_updated_at
BEFORE UPDATE ON public.event_tables
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.table_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    table_id UUID NOT NULL REFERENCES public.event_tables(id) ON DELETE CASCADE,
    guest_id UUID NOT NULL UNIQUE REFERENCES public.guests(id) ON DELETE CASCADE,
    seat_note TEXT NOT NULL DEFAULT '',
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_table_assignments_table ON public.table_assignments(table_id);
CREATE INDEX IF NOT EXISTS idx_table_assignments_event ON public.table_assignments(event_id);

-- ------------------------------------------------------------------------------
-- 7. TABLAS: check_ins y check_in_audit_logs
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.check_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    guest_id UUID NOT NULL UNIQUE REFERENCES public.guests(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES public.invitation_groups(id) ON DELETE CASCADE,
    checked_in_by UUID NOT NULL REFERENCES auth.users(id),
    status TEXT NOT NULL DEFAULT 'checked_in' CHECK (status IN ('checked_in', 'reverted')),
    method TEXT NOT NULL DEFAULT 'qr' CHECK (method IN ('qr', 'manual')),
    audit_note TEXT NOT NULL DEFAULT '',
    checked_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_check_ins_event_status ON public.check_ins(event_id, status);

CREATE TRIGGER trg_check_ins_updated_at
BEFORE UPDATE ON public.check_ins
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.check_in_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('check_in', 'revert', 'recheck_in')),
    reason TEXT NOT NULL DEFAULT '',
    performed_by UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_check_in_audit_event ON public.check_in_audit_logs(event_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 8. TABLA: guest_token_attempts (Rate limiting servidor contra fuerza bruta)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.guest_token_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_token_attempts_user_event
ON public.guest_token_attempts(user_id, event_id, attempted_at DESC);

-- ------------------------------------------------------------------------------
-- 9. HABILITAR RLS Y POLÍTICAS ESTRICTAS EN TODAS LAS TABLAS DE FASE 3
-- ------------------------------------------------------------------------------
ALTER TABLE public.invitation_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitation_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rsvp_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_in_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_token_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.invitation_groups FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.guests FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.invitation_tokens FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.rsvp_responses FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.event_tables FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.table_assignments FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.check_ins FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.check_in_audit_logs FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.guest_token_attempts FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.invitation_groups TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.guests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.invitation_tokens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.rsvp_responses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.event_tables TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.table_assignments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.check_ins TO authenticated;
GRANT SELECT, INSERT ON TABLE public.check_in_audit_logs TO authenticated;

-- Políticas de propietario exclusivo por event_id (los invitados usan RPCs SECURITY DEFINER validadas)
CREATE POLICY "groups_owner_all" ON public.invitation_groups FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "guests_owner_all" ON public.guests FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "tokens_owner_all" ON public.invitation_tokens FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "rsvp_owner_all" ON public.rsvp_responses FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "tables_owner_all" ON public.event_tables FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "assignments_owner_all" ON public.table_assignments FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "checkins_owner_all" ON public.check_ins FOR ALL
USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

CREATE POLICY "checkin_audit_owner_select" ON public.check_in_audit_logs FOR SELECT
USING (public.is_event_owner(event_id));

CREATE POLICY "checkin_audit_owner_insert" ON public.check_in_audit_logs FOR INSERT
WITH CHECK (public.is_event_owner(event_id) AND performed_by = auth.uid());

-- ------------------------------------------------------------------------------
-- 10. RPCS DE INVITACIONES, TOKEN, RSVP, MESAS Y CHECK-IN
-- ------------------------------------------------------------------------------

-- 10.1 Generar / regenerar token opaco de invitación en servidor
CREATE OR REPLACE FUNCTION public.generate_group_invitation_token(
    p_event_id UUID,
    p_group_id UUID
)
RETURNS TEXT AS $$
DECLARE
    v_token TEXT;
    v_hash TEXT;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para generar enlaces en este evento.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.invitation_groups
        WHERE id = p_group_id AND event_id = p_event_id
    ) THEN
        RAISE EXCEPTION 'El grupo de invitación no pertenece a este evento.';
    END IF;

    UPDATE public.invitation_tokens
    SET is_active = FALSE, revoked_at = NOW()
    WHERE group_id = p_group_id AND is_active = TRUE;

    v_token := encode(extensions.gen_random_bytes(24), 'hex');
    v_hash := encode(extensions.digest(v_token, 'sha256'), 'hex');

    INSERT INTO public.invitation_tokens (event_id, group_id, token_value, token_hash, is_active)
    VALUES (p_event_id, p_group_id, v_token, v_hash, TRUE);

    RETURN v_token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- 10.2 Revocar token activo de un grupo
CREATE OR REPLACE FUNCTION public.revoke_group_invitation_token(
    p_event_id UUID,
    p_group_id UUID
)
RETURNS VOID AS $$
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    UPDATE public.invitation_tokens
    SET is_active = FALSE, revoked_at = NOW()
    WHERE event_id = p_event_id AND group_id = p_group_id AND is_active = TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 10.3 Validar token del invitado y devolver únicamente su grupo + mesa asignada
CREATE OR REPLACE FUNCTION public.get_guest_invitation_by_token(
    p_slug TEXT,
    p_token TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_tok public.invitation_tokens%ROWTYPE;
    v_group public.invitation_groups%ROWTYPE;
    v_rsvp public.rsvp_responses%ROWTYPE;
    v_recent_fails INTEGER;
    v_hash TEXT;
    v_members JSONB;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Se requiere sesión anónima o autenticada para validar la invitación.';
    END IF;

    SELECT * INTO v_event
    FROM public.events e
    WHERE e.slug = lower(trim(p_slug))
      AND e.status IN ('published', 'live');

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Este evento no se encuentra publicado actualmente.';
    END IF;

    -- Rate limit: máximo 15 intentos fallidos cada 5 minutos por usuario y evento
    SELECT COUNT(*) INTO v_recent_fails
    FROM public.guest_token_attempts gta
    WHERE gta.user_id = auth.uid()
      AND gta.event_id = v_event.id
      AND gta.attempted_at > NOW() - INTERVAL '5 minutes';

    IF v_recent_fails >= 15 THEN
        RAISE EXCEPTION 'Demasiados intentos inválidos. Intenta nuevamente en unos minutos.';
    END IF;

    IF p_token IS NULL OR length(trim(p_token)) < 16 THEN
        INSERT INTO public.guest_token_attempts (user_id, event_id) VALUES (auth.uid(), v_event.id);
        RAISE EXCEPTION 'El enlace de invitación es inválido o incompleto.';
    END IF;

    v_hash := encode(extensions.digest(trim(p_token), 'sha256'), 'hex');

    SELECT * INTO v_tok
    FROM public.invitation_tokens it
    WHERE it.token_hash = v_hash
      AND it.event_id = v_event.id
      AND it.is_active = TRUE;

    IF NOT FOUND THEN
        INSERT INTO public.guest_token_attempts (user_id, event_id) VALUES (auth.uid(), v_event.id);
        RAISE EXCEPTION 'Este enlace de invitación fue revocado o no es válido.';
    END IF;

    UPDATE public.invitation_tokens SET last_used_at = NOW() WHERE id = v_tok.id;

    INSERT INTO public.event_guest_access (event_id, user_id)
    VALUES (v_event.id, auth.uid())
    ON CONFLICT (event_id, user_id) DO NOTHING;

    SELECT * INTO v_group FROM public.invitation_groups WHERE id = v_tok.group_id;
    SELECT * INTO v_rsvp FROM public.rsvp_responses WHERE group_id = v_tok.group_id;

    -- Devolver solo campos seguros de los miembros del grupo (protegiendo datos sensibles y menores)
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', g.id,
        'full_name', g.full_name,
        'role_in_group', g.role_in_group,
        'is_minor', g.is_minor,
        'dietary_notes', CASE WHEN g.is_minor THEN '' ELSE g.dietary_notes END,
        'attendance_status', g.attendance_status,
        'table_number', et.table_number,
        'table_name', et.table_name,
        'seat_note', COALESCE(ta.seat_note, '')
    ) ORDER BY CASE WHEN g.role_in_group = 'primary' THEN 0 ELSE 1 END, g.created_at), '[]'::jsonb)
    INTO v_members
    FROM public.guests g
    LEFT JOIN public.table_assignments ta ON ta.guest_id = g.id
    LEFT JOIN public.event_tables et ON et.id = ta.table_id
    WHERE g.group_id = v_group.id AND g.event_id = v_event.id;

    RETURN jsonb_build_object(
        'event_id', v_event.id,
        'rsvp_deadline', v_event.rsvp_deadline,
        'deadline_passed', (v_event.rsvp_deadline IS NOT NULL AND NOW() > v_event.rsvp_deadline),
        'table_welcome_note', v_event.table_welcome_note,
        'group', jsonb_build_object(
            'id', v_group.id,
            'group_name', v_group.group_name,
            'group_type', v_group.group_type,
            'category_label', v_group.category_label,
            'authorized_quota', v_group.authorized_quota
        ),
        'members', v_members,
        'rsvp', CASE WHEN v_rsvp.id IS NULL THEN NULL ELSE jsonb_build_object(
            'overall_status', v_rsvp.overall_status,
            'confirmed_count', v_rsvp.confirmed_count,
            'dietary_summary', v_rsvp.dietary_summary,
            'guest_message', v_rsvp.guest_message,
            'data_consent_accepted', v_rsvp.data_consent_accepted,
            'updated_at', v_rsvp.updated_at
        ) END
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- 10.4 Enviar / modificar respuesta RSVP desde invitación con token (validación estricta de cupos y fecha)
CREATE OR REPLACE FUNCTION public.submit_guest_rsvp(
    p_slug TEXT,
    p_token TEXT,
    p_decision TEXT,
    p_attending_member_ids UUID[] DEFAULT ARRAY[]::UUID[],
    p_new_companions JSONB DEFAULT '[]'::jsonb,
    p_dietary_summary TEXT DEFAULT '',
    p_guest_message TEXT DEFAULT '',
    p_data_consent BOOLEAN DEFAULT FALSE
)
RETURNS JSONB AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_tok public.invitation_tokens%ROWTYPE;
    v_group public.invitation_groups%ROWTYPE;
    v_hash TEXT;
    v_valid_member_count INTEGER := 0;
    v_new_comp_count INTEGER := 0;
    v_total_attending INTEGER := 0;
    v_overall_status TEXT;
    v_comp JSONB;
    v_comp_name TEXT;
    v_comp_minor BOOLEAN;
    v_comp_diet TEXT;
    v_norm TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Se requiere sesión válida para enviar confirmación.';
    END IF;

    IF NOT COALESCE(p_data_consent, FALSE) THEN
        RAISE EXCEPTION 'Debes aceptar el consentimiento de tratamiento de datos para guardar tu respuesta.';
    END IF;

    SELECT * INTO v_event
    FROM public.events e
    WHERE e.slug = lower(trim(p_slug))
      AND e.status IN ('published', 'live');

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Evento no disponible para confirmaciones.';
    END IF;

    IF v_event.rsvp_deadline IS NOT NULL AND NOW() > v_event.rsvp_deadline THEN
        RAISE EXCEPTION 'La fecha límite de confirmación ha vencido.';
    END IF;

    v_hash := encode(extensions.digest(trim(COALESCE(p_token, '')), 'sha256'), 'hex');
    SELECT * INTO v_tok
    FROM public.invitation_tokens it
    WHERE it.token_hash = v_hash AND it.event_id = v_event.id AND it.is_active = TRUE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Enlace de invitación inválido o revocado.';
    END IF;

    SELECT * INTO v_group FROM public.invitation_groups WHERE id = v_tok.group_id FOR UPDATE;

    IF p_decision = 'declined' THEN
        UPDATE public.guests
        SET attendance_status = 'declined'
        WHERE group_id = v_group.id AND event_id = v_event.id;

        v_total_attending := 0;
        v_overall_status := 'declined';
    ELSE
        -- Contar miembros existentes seleccionados que pertenezcan estrictamente a este grupo
        SELECT COUNT(*) INTO v_valid_member_count
        FROM public.guests g
        WHERE g.group_id = v_group.id
          AND g.event_id = v_event.id
          AND g.id = ANY(COALESCE(p_attending_member_ids, ARRAY[]::UUID[]));

        v_new_comp_count := COALESCE(jsonb_array_length(p_new_companions), 0);
        v_total_attending := v_valid_member_count + v_new_comp_count;

        IF v_total_attending <= 0 THEN
            RAISE EXCEPTION 'Selecciona al menos una persona asistente o marca que no podrán asistir.';
        END IF;

        IF v_total_attending > v_group.authorized_quota THEN
            RAISE EXCEPTION 'Se superó el cupo máximo autorizado (% cupos) para esta invitación.', v_group.authorized_quota;
        END IF;

        -- Actualizar asistencia de miembros existentes
        UPDATE public.guests g
        SET attendance_status = CASE
            WHEN g.id = ANY(COALESCE(p_attending_member_ids, ARRAY[]::UUID[])) THEN 'confirmed'
            ELSE 'declined'
        END
        WHERE g.group_id = v_group.id AND g.event_id = v_event.id;

        -- Insertar nuevos acompañantes declarados dentro del cupo autorizado
        IF v_new_comp_count > 0 THEN
            FOR v_comp IN SELECT * FROM jsonb_array_elements(p_new_companions)
            LOOP
                v_comp_name := trim(COALESCE(v_comp->>'full_name', ''));
                IF length(v_comp_name) < 2 THEN
                    RAISE EXCEPTION 'Cada acompañante debe tener un nombre de al menos 2 caracteres.';
                END IF;
                v_comp_minor := COALESCE((v_comp->>'is_minor')::boolean, FALSE);
                v_comp_diet := CASE WHEN v_comp_minor THEN '' ELSE trim(COALESCE(v_comp->>'dietary_notes', '')) END;
                v_norm := lower(regexp_replace(v_comp_name, '\s+', ' ', 'g'));

                INSERT INTO public.guests (
                    event_id, group_id, full_name, normalized_name,
                    role_in_group, is_minor, dietary_notes, attendance_status
                ) VALUES (
                    v_event.id, v_group.id, v_comp_name, v_norm,
                    'companion', v_comp_minor, v_comp_diet, 'confirmed'
                )
                ON CONFLICT (event_id, group_id, normalized_name) DO UPDATE SET
                    attendance_status = 'confirmed',
                    is_minor = EXCLUDED.is_minor,
                    dietary_notes = EXCLUDED.dietary_notes;
            END LOOP;
        END IF;

        -- Recalcular conteo real confirmado tras posibles merges de nombres
        SELECT COUNT(*) INTO v_total_attending
        FROM public.guests
        WHERE group_id = v_group.id AND event_id = v_event.id AND attendance_status = 'confirmed';

        IF v_total_attending >= v_group.authorized_quota THEN
            v_overall_status := 'confirmed';
        ELSIF v_total_attending > 0 THEN
            v_overall_status := 'partial';
        ELSE
            v_overall_status := 'declined';
        END IF;
    END IF;

    INSERT INTO public.rsvp_responses (
        event_id, group_id, overall_status, confirmed_count,
        dietary_summary, guest_message, data_consent_accepted,
        data_consent_at, submitted_by_user_id, submitted_at
    ) VALUES (
        v_event.id, v_group.id, v_overall_status, v_total_attending,
        trim(COALESCE(p_dietary_summary, '')),
        left(trim(COALESCE(p_guest_message, '')), 500),
        TRUE, NOW(), auth.uid(), NOW()
    )
    ON CONFLICT (group_id) DO UPDATE SET
        overall_status = EXCLUDED.overall_status,
        confirmed_count = EXCLUDED.confirmed_count,
        dietary_summary = EXCLUDED.dietary_summary,
        guest_message = EXCLUDED.guest_message,
        data_consent_accepted = TRUE,
        data_consent_at = COALESCE(rsvp_responses.data_consent_at, NOW()),
        submitted_by_user_id = auth.uid(),
        updated_at = NOW();

    RETURN public.get_guest_invitation_by_token(p_slug, p_token);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- 10.5 Asignación transaccional de invitados a mesas (bloqueo FOR UPDATE contra sobreocupación)
CREATE OR REPLACE FUNCTION public.assign_guest_to_table(
    p_event_id UUID,
    p_guest_id UUID,
    p_table_id UUID DEFAULT NULL,
    p_seat_note TEXT DEFAULT ''
)
RETURNS VOID AS $$
DECLARE
    v_table public.event_tables%ROWTYPE;
    v_occupied INTEGER := 0;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para gestionar mesas en este evento.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.guests WHERE id = p_guest_id AND event_id = p_event_id
    ) THEN
        RAISE EXCEPTION 'El invitado no pertenece a este evento.';
    END IF;

    IF p_table_id IS NULL THEN
        DELETE FROM public.table_assignments
        WHERE event_id = p_event_id AND guest_id = p_guest_id;
        RETURN;
    END IF;

    SELECT * INTO v_table
    FROM public.event_tables
    WHERE id = p_table_id AND event_id = p_event_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La mesa seleccionada no pertenece a este evento.';
    END IF;

    SELECT COUNT(*) INTO v_occupied
    FROM public.table_assignments
    WHERE table_id = p_table_id AND guest_id <> p_guest_id;

    IF v_occupied + 1 > v_table.capacity THEN
        RAISE EXCEPTION 'La mesa #% (%) ha alcanzado su capacidad máxima de % puestos.', v_table.table_number, v_table.table_name, v_table.capacity;
    END IF;

    INSERT INTO public.table_assignments (event_id, table_id, guest_id, seat_note)
    VALUES (p_event_id, p_table_id, p_guest_id, trim(COALESCE(p_seat_note, '')))
    ON CONFLICT (guest_id) DO UPDATE SET
        table_id = EXCLUDED.table_id,
        seat_note = EXCLUDED.seat_note,
        assigned_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 10.6 Check-in digital con prevención de duplicados y registro auditado
CREATE OR REPLACE FUNCTION public.perform_guest_check_in(
    p_event_id UUID,
    p_guest_id UUID,
    p_method TEXT DEFAULT 'manual',
    p_reason TEXT DEFAULT ''
)
RETURNS public.check_ins AS $$
DECLARE
    v_guest public.guests%ROWTYPE;
    v_existing public.check_ins%ROWTYPE;
    v_result public.check_ins%ROWTYPE;
    v_action TEXT := 'check_in';
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para registrar check-in en este evento.';
    END IF;

    SELECT * INTO v_guest FROM public.guests WHERE id = p_guest_id AND event_id = p_event_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invitado no encontrado en este evento.';
    END IF;

    SELECT * INTO v_existing FROM public.check_ins WHERE guest_id = p_guest_id FOR UPDATE;
    IF FOUND THEN
        IF v_existing.status = 'checked_in' THEN
            RAISE EXCEPTION '% ya registró su ingreso previamente.', v_guest.full_name;
        END IF;
        v_action := 'recheck_in';
        UPDATE public.check_ins
        SET status = 'checked_in',
            method = COALESCE(NULLIF(p_method, ''), 'manual'),
            checked_in_by = auth.uid(),
            audit_note = trim(COALESCE(p_reason, '')),
            checked_in_at = NOW()
        WHERE id = v_existing.id
        RETURNING * INTO v_result;
    ELSE
        INSERT INTO public.check_ins (event_id, guest_id, group_id, checked_in_by, status, method, audit_note)
        VALUES (p_event_id, p_guest_id, v_guest.group_id, auth.uid(), 'checked_in', COALESCE(NULLIF(p_method, ''), 'manual'), trim(COALESCE(p_reason, '')))
        RETURNING * INTO v_result;
    END IF;

    INSERT INTO public.check_in_audit_logs (event_id, guest_id, action, reason, performed_by)
    VALUES (p_event_id, p_guest_id, v_action, trim(COALESCE(p_reason, '')), auth.uid());

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 10.7 Revertir check-in administrativamente (con motivo auditado)
CREATE OR REPLACE FUNCTION public.revert_guest_check_in(
    p_event_id UUID,
    p_guest_id UUID,
    p_reason TEXT DEFAULT 'Corrección administrativa'
)
RETURNS public.check_ins AS $$
DECLARE
    v_result public.check_ins%ROWTYPE;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    UPDATE public.check_ins
    SET status = 'reverted',
        audit_note = trim(COALESCE(p_reason, 'Corrección administrativa'))
    WHERE event_id = p_event_id AND guest_id = p_guest_id
    RETURNING * INTO v_result;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe registro de ingreso previo para revertir.';
    END IF;

    INSERT INTO public.check_in_audit_logs (event_id, guest_id, action, reason, performed_by)
    VALUES (p_event_id, p_guest_id, 'revert', trim(COALESCE(p_reason, 'Corrección administrativa')), auth.uid());

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 10.8 Resolver código QR de invitación en la pantalla de recepción
CREATE OR REPLACE FUNCTION public.resolve_check_in_by_token(
    p_event_id UUID,
    p_token TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_hash TEXT;
    v_tok public.invitation_tokens%ROWTYPE;
    v_group public.invitation_groups%ROWTYPE;
    v_guests JSONB;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado para operar recepción.';
    END IF;

    v_hash := encode(extensions.digest(trim(COALESCE(p_token, '')), 'sha256'), 'hex');
    SELECT * INTO v_tok
    FROM public.invitation_tokens
    WHERE token_hash = v_hash AND event_id = p_event_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Código QR inválido, revocado o perteneciente a otro evento.';
    END IF;

    SELECT * INTO v_group FROM public.invitation_groups WHERE id = v_tok.group_id;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', g.id,
        'full_name', g.full_name,
        'role_in_group', g.role_in_group,
        'attendance_status', g.attendance_status,
        'table_number', et.table_number,
        'table_name', et.table_name,
        'check_in_status', COALESCE(ci.status, 'pending'),
        'checked_in_at', ci.checked_in_at
    ) ORDER BY CASE WHEN g.role_in_group = 'primary' THEN 0 ELSE 1 END, g.created_at), '[]'::jsonb)
    INTO v_guests
    FROM public.guests g
    LEFT JOIN public.table_assignments ta ON ta.guest_id = g.id
    LEFT JOIN public.event_tables et ON et.id = ta.table_id
    LEFT JOIN public.check_ins ci ON ci.guest_id = g.id
    WHERE g.group_id = v_group.id AND g.event_id = p_event_id;

    RETURN jsonb_build_object(
        'group', jsonb_build_object(
            'id', v_group.id,
            'group_name', v_group.group_name,
            'authorized_quota', v_group.authorized_quota,
            'category_label', v_group.category_label
        ),
        'guests', v_guests
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- 10.9 Permisos explícitos de ejecución
REVOKE ALL ON FUNCTION public.generate_group_invitation_token(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_group_invitation_token(UUID, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.revoke_group_invitation_token(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_group_invitation_token(UUID, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.get_guest_invitation_by_token(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_guest_invitation_by_token(TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.submit_guest_rsvp(TEXT, TEXT, TEXT, UUID[], JSONB, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_guest_rsvp(TEXT, TEXT, TEXT, UUID[], JSONB, TEXT, TEXT, BOOLEAN) TO authenticated;

REVOKE ALL ON FUNCTION public.assign_guest_to_table(UUID, UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_guest_to_table(UUID, UUID, UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.perform_guest_check_in(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.perform_guest_check_in(UUID, UUID, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.revert_guest_check_in(UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revert_guest_check_in(UUID, UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.resolve_check_in_by_token(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_check_in_by_token(UUID, TEXT) TO authenticated;

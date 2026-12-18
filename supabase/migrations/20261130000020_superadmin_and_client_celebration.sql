-- ==============================================================================
-- AUREVIA — MIGRACIÓN 020: SUPERADMIN EXCLUSIVO, PORTAL «MI CELEBRACIÓN» SEGURO,
-- BLOQUEO COMPETITIVO PERSISTENTE DE PLAY V2 Y SANITIZACIÓN PÚBLICA DE SECRETOS
-- ==============================================================================
-- 1. Restringe la creación y administración de eventos exclusivamente a superadmin.
-- 2. Todo nuevo registro público en Auth recibe rol 'guest' (nunca 'organizer').
-- 3. Vinculación verificada cliente <-> evento (event_client_access) con revocación inmediata.
-- 4. Lectura RSVP segura para el cliente (sin tokens, teléfonos, correos ni notas internas).
-- 5. Estado persistente en servidor para Play V2 (play_v2_sessions) que bloquea ediciones
--    competitivas cuando el juego está activo, pausado o finalizado.
-- 6. Guardado transaccional con FOR UPDATE y control de concurrencia exclusivamente sobre
--    preguntas, opciones, respuestas, textos de misiones permitidas y mensaje secreto.
-- 7. Sanitización de published_config en consultas públicas (oculta respuestas y claves DJ/TV/cliente).
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. PERFILES Y EXCLUSIVIDAD DE SUPERADMIN (P0)
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'guest';

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, is_anonymous)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'guest',
    COALESCE(NEW.is_anonymous, FALSE)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_organizer()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  RETURN public.is_superadmin();
END;
$$;

CREATE OR REPLACE FUNCTION public.is_event_owner(p_event_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_event_id IS NULL THEN
    RETURN FALSE;
  END IF;
  RETURN public.is_superadmin();
END;
$$;

-- Helper seguro para verificar publicación de un evento desde RLS de otras tablas
-- sin otorgar SELECT directo sobre public.events (protege draft_config y published_config)
CREATE OR REPLACE FUNCTION public.is_event_published_or_live(p_event_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF p_event_id IS NULL THEN
    RETURN FALSE;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = p_event_id
      AND e.status IN ('published', 'live')
  );
END;
$$;

DROP POLICY IF EXISTS "events_select_owner_or_validated_guest" ON public.events;
DROP POLICY IF EXISTS "events_select_superadmin_only" ON public.events;
CREATE POLICY "events_select_superadmin_only"
  ON public.events FOR SELECT
  TO authenticated
  USING (public.is_superadmin());

DROP POLICY IF EXISTS "events_insert_organizer_only" ON public.events;
CREATE POLICY "events_insert_organizer_only"
  ON public.events FOR INSERT
  TO authenticated
  WITH CHECK (public.is_superadmin() AND owner_id = auth.uid());

-- Guardia de trigger contra INSERT indirecto incluso desde RPCs SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.require_admin_event_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL OR COALESCE(auth.role(), '') IN ('anon', 'authenticated') THEN
    IF NOT public.is_superadmin() THEN
      RAISE EXCEPTION 'Solo el administrador autorizado de Aurevia puede crear eventos.'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_require_admin_event_insert ON public.events;
CREATE TRIGGER trg_require_admin_event_insert
  BEFORE INSERT ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.require_admin_event_insert();

-- Actualizar políticas dependientes para usar is_event_published_or_live
DROP POLICY IF EXISTS photo_frames_guest_read ON public.photo_frames;
CREATE POLICY photo_frames_guest_read ON public.photo_frames
  FOR SELECT
  USING (
    active = TRUE
    AND event_id IS NOT NULL
    AND public.is_event_published_or_live(photo_frames.event_id)
  );

DROP POLICY IF EXISTS media_reactions_select_policy ON public.media_reactions;
CREATE POLICY media_reactions_select_policy ON public.media_reactions
  FOR SELECT
  USING (
    public.is_superadmin()
    OR public.is_event_published_or_live(media_reactions.event_id)
  );

DROP POLICY IF EXISTS media_comments_select_policy ON public.media_comments;
CREATE POLICY media_comments_select_policy ON public.media_comments
  FOR SELECT
  USING (
    public.is_superadmin()
    OR (
      moderation_status = 'approved'
      AND public.is_event_published_or_live(media_comments.event_id)
    )
  );

DROP POLICY IF EXISTS media_comments_admin_manage ON public.media_comments;
CREATE POLICY media_comments_admin_manage ON public.media_comments
  FOR ALL
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- ------------------------------------------------------------------------------
-- 2. SANITIZACIÓN DE CONFIGURACIÓN PÚBLICA (OCULTA RESPUESTAS Y TOKENS PRIVADOS)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sanitize_public_invitation_config(p_config JSONB)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_res JSONB;
  v_play JSONB;
  v_questions JSONB := '[]'::jsonb;
  v_dilemmas JSONB := '[]'::jsonb;
  v_phrase TEXT;
  v_scrambled JSONB := '[]'::jsonb;
BEGIN
  IF p_config IS NULL OR jsonb_typeof(p_config) <> 'object' THEN
    RETURN p_config;
  END IF;

  v_res := p_config;
  v_play := v_res->'playV2';

  IF v_play IS NULL OR jsonb_typeof(v_play) <> 'object' THEN
    RETURN v_res;
  END IF;

  -- 1. Eliminar credenciales privadas de control (djToken, tvToken, clientToken, historial)
  v_play := v_play - 'accessControl';

  -- 2. Ocultar respuestas correctas de Trivia en la consulta pública
  IF jsonb_typeof(v_play #> '{trivia,questions}') = 'array' THEN
    SELECT COALESCE(
      jsonb_agg(
        (q_elem - 'correctConfirmed') || jsonb_build_object('correctIndex', 0)
      ),
      '[]'::jsonb
    )
    INTO v_questions
    FROM jsonb_array_elements(v_play #> '{trivia,questions}') AS q_elem;

    v_play := jsonb_set(v_play, '{trivia,questions}', v_questions, true);
  END IF;

  -- 3. Ocultar veredicto oficial y explicación de Dilema en la consulta pública
  IF jsonb_typeof(v_play #> '{dilemma,items}') = 'array' THEN
    SELECT COALESCE(
      jsonb_agg(
        (d_elem - 'officialConfirmed' - 'explanation') || jsonb_build_object('officialIndex', 0)
      ),
      '[]'::jsonb
    )
    INTO v_dilemmas
    FROM jsonb_array_elements(v_play #> '{dilemma,items}') AS d_elem;

    v_play := jsonb_set(v_play, '{dilemma,items}', v_dilemmas, true);
  END IF;

  -- 4. Entregar únicamente tokens desordenados del Mensaje Secreto, nunca la frase ordenada
  IF jsonb_typeof(v_play->'secretMessage') = 'object' THEN
    v_phrase := trim(COALESCE(v_play #>> '{secretMessage,phrase}', ''));
    IF jsonb_typeof(v_play #> '{secretMessage,scrambledTokens}') = 'array'
       AND jsonb_array_length(v_play #> '{secretMessage,scrambledTokens}') > 0 THEN
      v_scrambled := v_play #> '{secretMessage,scrambledTokens}';
    ELSIF length(v_phrase) > 0 THEN
      SELECT COALESCE(
        jsonb_agg(
          jsonb_build_object('id', 'tok_' || ord::text, 'word', w)
          ORDER BY md5(w || ':' || ord::text)
        ),
        '[]'::jsonb
      )
      INTO v_scrambled
      FROM regexp_split_to_table(v_phrase, '\s+') WITH ORDINALITY AS t(w, ord)
      WHERE length(w) > 0;
    END IF;

    v_play := jsonb_set(
      v_play,
      '{secretMessage}',
      (v_play->'secretMessage') || jsonb_build_object(
        'phrase', '',
        'scrambledTokens', v_scrambled
      ),
      true
    );
  END IF;

  RETURN jsonb_set(v_res, '{playV2}', v_play, true);
END;
$$;

CREATE OR REPLACE FUNCTION public.validate_and_grant_guest_access(
  p_slug TEXT,
  p_pin TEXT DEFAULT NULL
)
RETURNS TABLE (
  event_id UUID,
  slug TEXT,
  title TEXT,
  subtitle TEXT,
  event_type TEXT,
  status TEXT,
  event_date TIMESTAMPTZ,
  timezone TEXT,
  venue_name TEXT,
  venue_address TEXT,
  maps_url TEXT,
  dress_code TEXT,
  template_id TEXT,
  theme_config JSONB,
  enabled_modules JSONB,
  published_config JSONB,
  published_version INTEGER,
  require_guest_pin BOOLEAN,
  access_granted BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
#variable_conflict use_column
DECLARE
  v_event public.events%ROWTYPE;
  v_pin_hash TEXT;
  v_input_hash TEXT;
  v_safe_config JSONB;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Se requiere una sesión autenticada (o anónima) para validar acceso al evento.';
  END IF;

  SELECT * INTO v_event
  FROM public.events e
  WHERE e.slug = lower(trim(p_slug))
    AND e.status IN ('published', 'live')
    AND e.published_config IS NOT NULL;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_event.require_guest_pin THEN
    SELECT ess.access_pin_hash INTO v_pin_hash
    FROM public.event_security_settings ess
    WHERE ess.event_id = v_event.id;

    IF v_pin_hash IS NOT NULL THEN
      IF p_pin IS NULL OR length(trim(p_pin)) = 0 THEN
        RETURN QUERY SELECT
          v_event.id, v_event.slug, v_event.title, v_event.subtitle,
          v_event.event_type, v_event.status, v_event.event_date, v_event.timezone,
          ''::TEXT, ''::TEXT, ''::TEXT, ''::TEXT,
          v_event.template_id, v_event.theme_config, '{}'::jsonb,
          NULL::jsonb, v_event.published_version, TRUE, FALSE;
        RETURN;
      END IF;

      v_input_hash := encode(extensions.digest(trim(p_pin), 'sha256'), 'hex');
      IF v_input_hash <> v_pin_hash THEN
        RAISE EXCEPTION 'PIN de acceso incorrecto.';
      END IF;
    END IF;
  END IF;

  INSERT INTO public.event_guest_access AS ega (event_id, user_id)
  VALUES (v_event.id, auth.uid())
  ON CONFLICT (event_id, user_id) DO NOTHING;

  -- Nunca exponer draft_config ni campos secretos de playV2
  v_safe_config := public.sanitize_public_invitation_config(v_event.published_config);

  RETURN QUERY SELECT
    v_event.id, v_event.slug, v_event.title, v_event.subtitle,
    v_event.event_type, v_event.status, v_event.event_date, v_event.timezone,
    v_event.venue_name, v_event.venue_address, v_event.maps_url, v_event.dress_code,
    v_event.template_id, v_event.theme_config, v_event.enabled_modules,
    v_safe_config, v_event.published_version, v_event.require_guest_pin, TRUE;
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. ESTADO OFICIAL PERSISTENTE EN SERVIDOR PARA PLAY V2 (BLOQUEO COMPETITIVO)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.play_v2_sessions (
  event_id UUID PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
  session_status TEXT NOT NULL DEFAULT 'idle'
    CHECK (session_status IN ('idle', 'running', 'paused', 'closed')),
  started_at TIMESTAMPTZ,
  paused_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.play_v2_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.play_v2_sessions FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_play_v2_sessions_updated_at ON public.play_v2_sessions;
CREATE TRIGGER trg_play_v2_sessions_updated_at
  BEFORE UPDATE ON public.play_v2_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.get_play_v2_session_status(p_slug TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_sess public.play_v2_sessions%ROWTYPE;
BEGIN
  SELECT * INTO v_event
  FROM public.events e
  WHERE e.slug = lower(trim(p_slug));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Evento no encontrado.' USING ERRCODE = 'P0002';
  END IF;

  IF v_event.status NOT IN ('published', 'live') AND NOT public.is_superadmin() THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.event_client_access a
      WHERE a.event_id = v_event.id AND a.user_id = auth.uid()
    ) THEN
      RAISE EXCEPTION 'No autorizado.' USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT * INTO v_sess
  FROM public.play_v2_sessions s
  WHERE s.event_id = v_event.id;

  RETURN jsonb_build_object(
    'event_id', v_event.id,
    'session_status', COALESCE(v_sess.session_status, 'idle'),
    'started_at', v_sess.started_at,
    'paused_at', v_sess.paused_at,
    'closed_at', v_sess.closed_at,
    'updated_at', v_sess.updated_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.set_play_v2_session_status(
  p_slug TEXT,
  p_next_status TEXT,
  p_dj_token TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_cfg JSONB;
  v_expected_dj TEXT;
  v_sess public.play_v2_sessions%ROWTYPE;
BEGIN
  IF p_next_status NOT IN ('idle', 'running', 'paused', 'closed') THEN
    RAISE EXCEPTION 'Estado de sesión inválido.';
  END IF;

  SELECT * INTO v_event
  FROM public.events e
  WHERE e.slug = lower(trim(p_slug));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Evento no encontrado.' USING ERRCODE = 'P0002';
  END IF;

  v_cfg := COALESCE(v_event.published_config, v_event.draft_config);
  v_expected_dj := COALESCE(
    v_cfg #>> '{playV2,accessControl,djToken}',
    v_event.draft_config #>> '{playV2,accessControl,djToken}',
    ''
  );

  IF NOT public.is_superadmin() THEN
    IF p_dj_token IS NULL
       OR length(trim(p_dj_token)) < 8
       OR trim(p_dj_token) <> v_expected_dj THEN
      RAISE EXCEPTION 'No autorizado para controlar la sesión oficial de Play.'
        USING ERRCODE = '42501';
    END IF;

    -- Solo el superadmin puede reiniciar una sesión cerrada a 'idle'
    IF p_next_status = 'idle' THEN
      RAISE EXCEPTION 'Solo el administrador de Aurevia puede reiniciar una sesión oficial.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  INSERT INTO public.play_v2_sessions (
    event_id, session_status, started_at, paused_at, closed_at, updated_by
  )
  VALUES (
    v_event.id,
    p_next_status,
    CASE WHEN p_next_status = 'running' THEN NOW() ELSE NULL END,
    CASE WHEN p_next_status = 'paused' THEN NOW() ELSE NULL END,
    CASE WHEN p_next_status = 'closed' THEN NOW() ELSE NULL END,
    auth.uid()
  )
  ON CONFLICT (event_id) DO UPDATE SET
    session_status = EXCLUDED.session_status,
    started_at = CASE
      WHEN EXCLUDED.session_status = 'idle' THEN NULL
      WHEN EXCLUDED.session_status = 'running' THEN COALESCE(public.play_v2_sessions.started_at, NOW())
      ELSE public.play_v2_sessions.started_at
    END,
    paused_at = CASE
      WHEN EXCLUDED.session_status = 'paused' THEN NOW()
      WHEN EXCLUDED.session_status = 'idle' THEN NULL
      ELSE public.play_v2_sessions.paused_at
    END,
    closed_at = CASE
      WHEN EXCLUDED.session_status = 'closed' THEN NOW()
      WHEN EXCLUDED.session_status = 'idle' THEN NULL
      ELSE public.play_v2_sessions.closed_at
    END,
    updated_by = auth.uid()
  RETURNING * INTO v_sess;

  RETURN jsonb_build_object(
    'event_id', v_sess.event_id,
    'session_status', v_sess.session_status,
    'started_at', v_sess.started_at,
    'paused_at', v_sess.paused_at,
    'closed_at', v_sess.closed_at,
    'updated_at', v_sess.updated_at
  );
END;
$$;

-- Lectura autorizada para consola DJ o Pantalla TV mediante validación de token en servidor
CREATE OR REPLACE FUNCTION public.get_authorized_play_operator_config(
  p_slug TEXT,
  p_role TEXT,
  p_token TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_cfg JSONB;
  v_expected TEXT;
  v_clean_cfg JSONB;
  v_sess_status TEXT;
BEGIN
  IF p_role NOT IN ('dj', 'tv') THEN
    RAISE EXCEPTION 'Rol de operador inválido.';
  END IF;

  SELECT * INTO v_event
  FROM public.events e
  WHERE e.slug = lower(trim(p_slug));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Celebración no encontrada.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT public.is_superadmin() AND v_event.status NOT IN ('published', 'live') THEN
    RAISE EXCEPTION 'Celebración aún no publicada.' USING ERRCODE = '42501';
  END IF;

  v_cfg := CASE
    WHEN public.is_superadmin() THEN COALESCE(v_event.draft_config, v_event.published_config)
    ELSE v_event.published_config
  END;

  IF v_cfg IS NULL THEN
    RAISE EXCEPTION 'Configuración no disponible.' USING ERRCODE = '42501';
  END IF;

  v_expected := CASE
    WHEN p_role = 'dj' THEN COALESCE(v_cfg #>> '{playV2,accessControl,djToken}', '')
    ELSE COALESCE(v_cfg #>> '{playV2,accessControl,tvToken}', '')
  END;

  IF NOT public.is_superadmin() THEN
    IF p_token IS NULL OR length(trim(p_token)) < 8 OR trim(p_token) <> v_expected THEN
      RAISE EXCEPTION 'Credencial de operador inválida.' USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT s.session_status INTO v_sess_status
  FROM public.play_v2_sessions s
  WHERE s.event_id = v_event.id;

  -- Nunca exponer tokens en texto plano al navegador; TV además recibe config pública sanitizada
  IF p_role = 'tv' AND NOT public.is_superadmin() THEN
    v_clean_cfg := public.sanitize_public_invitation_config(v_cfg);
  ELSE
    v_clean_cfg := v_cfg #- '{playV2,accessControl}';
  END IF;

  RETURN jsonb_build_object(
    'event_id', v_event.id,
    'slug', v_event.slug,
    'title', v_event.title,
    'event_type', v_event.event_type,
    'status', v_event.status,
    'event_date', v_event.event_date,
    'enabled_modules', v_event.enabled_modules,
    'config', v_clean_cfg,
    'session_status', COALESCE(v_sess_status, 'idle'),
    'updated_at', v_event.updated_at
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. VINCULACIÓN VERIFICADA CLIENTE <-> EVENTO Y PORTAL «MI CELEBRACIÓN»
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_client_access (
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_event_client_access_user
  ON public.event_client_access(user_id);

ALTER TABLE public.event_client_access ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.event_client_access FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_verified_event_client(p_event_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_event_id IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.event_client_access a
    JOIN auth.users u ON u.id = a.user_id
    WHERE a.event_id = p_event_id
      AND a.user_id = auth.uid()
      AND u.email_confirmed_at IS NOT NULL
      AND NOT COALESCE(u.is_anonymous, FALSE)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.list_event_client_access(p_event_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_rows JSONB;
BEGIN
  IF NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Acceso denegado.' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'user_id', a.user_id,
        'email', u.email,
        'full_name', COALESCE(p.full_name, ''),
        'email_verified', u.email_confirmed_at IS NOT NULL,
        'granted_at', a.granted_at
      )
      ORDER BY a.granted_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM public.event_client_access a
  JOIN auth.users u ON u.id = a.user_id
  LEFT JOIN public.profiles p ON p.id = a.user_id
  WHERE a.event_id = p_event_id;

  RETURN v_rows;
END;
$$;

CREATE OR REPLACE FUNCTION public.grant_event_client_access(
  p_event_id UUID,
  p_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user auth.users%ROWTYPE;
BEGIN
  IF NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Acceso denegado.' USING ERRCODE = '42501';
  END IF;

  IF p_email IS NULL OR length(trim(p_email)) < 5 THEN
    RAISE EXCEPTION 'Ingresa un correo electrónico válido.';
  END IF;

  SELECT u.* INTO v_user
  FROM auth.users u
  WHERE lower(u.email) = lower(trim(p_email))
    AND NOT COALESCE(u.is_anonymous, FALSE)
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe aún una cuenta registrada con ese correo. Pide al cliente crear su cuenta desde el enlace /mi-celebracion y confirmar su correo antes de vincularlo.';
  END IF;

  IF v_user.email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'El cliente ya creó su cuenta, pero aún no ha confirmado su correo electrónico.';
  END IF;

  INSERT INTO public.event_client_access (event_id, user_id, granted_by)
  VALUES (p_event_id, v_user.id, auth.uid())
  ON CONFLICT (event_id, user_id) DO NOTHING;

  RETURN jsonb_build_object(
    'user_id', v_user.id,
    'email', v_user.email,
    'granted_at', NOW()
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_event_client_access(
  p_event_id UUID,
  p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Acceso denegado.' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.event_client_access
  WHERE event_id = p_event_id
    AND user_id = p_user_id;
END;
$$;

-- Consulta integral segura del portal «Mi celebración» (Resumen + RSVP real + Juegos sin secretos de DJ)
CREATE OR REPLACE FUNCTION public.get_client_celebration_portal(p_slug TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_sess_status TEXT;
  v_rsvp_enabled BOOLEAN;
  v_play_enabled BOOLEAN;
  v_client_editing_allowed BOOLEAN;
  v_editing_locked BOOLEAN;
  v_lock_reason TEXT := NULL;
  v_guests JSONB := '[]'::jsonb;
  v_stats JSONB := NULL;
  v_draft JSONB;
  v_safe_play JSONB;
  v_client_config JSONB;
BEGIN
  SELECT e.* INTO v_event
  FROM public.events e
  WHERE e.slug = lower(trim(p_slug));

  IF NOT FOUND OR auth.uid() IS NULL OR NOT (
    public.is_superadmin() OR public.is_verified_event_client(v_event.id)
  ) THEN
    RAISE EXCEPTION 'No tienes acceso autorizado a esta celebración.'
      USING ERRCODE = '42501';
  END IF;

  SELECT s.session_status INTO v_sess_status
  FROM public.play_v2_sessions s
  WHERE s.event_id = v_event.id;

  v_sess_status := COALESCE(v_sess_status, 'idle');
  v_draft := COALESCE(v_event.draft_config, v_event.published_config, '{}'::jsonb);

  v_rsvp_enabled := COALESCE((v_event.enabled_modules->>'rsvp')::boolean, FALSE);
  v_play_enabled := COALESCE((v_event.enabled_modules->>'games')::boolean, FALSE)
                    AND COALESCE((v_draft #>> '{playV2,enabled}')::boolean, FALSE);

  v_client_editing_allowed := COALESCE(
    (v_draft #>> '{playV2,accessControl,clientEditingAllowed}')::boolean,
    TRUE
  );

  v_editing_locked :=
    v_event.status IN ('live', 'archived')
    OR v_sess_status IN ('running', 'paused', 'closed')
    OR NOT v_client_editing_allowed;

  IF v_sess_status = 'running' OR v_event.status = 'live' THEN
    v_lock_reason := 'La sesión de Aurevia Play está en curso: las preguntas y respuestas están bloqueadas para proteger la competencia.';
  ELSIF v_sess_status = 'paused' THEN
    v_lock_reason := 'La sesión de Aurevia Play se encuentra pausada en el salón; la edición permanece bloqueada.';
  ELSIF v_sess_status = 'closed' OR v_event.status = 'archived' THEN
    v_lock_reason := 'La celebración ya finalizó; tus preguntas y resultados permanecen en modo consulta.';
  ELSIF NOT v_client_editing_allowed THEN
    v_lock_reason := 'El equipo de Aurevia cerró la ventana de edición para dejar lista la producción de tu evento.';
  END IF;

  -- RSVP real conectado a guests + invitation_groups + rsvp_responses (sin tokens, teléfonos, correos ni notas internas)
  IF v_rsvp_enabled THEN
    SELECT
      COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'guest_id', g.id,
            'full_name', g.full_name,
            'group_name', i.group_name,
            'group_quota', i.authorized_quota,
            'attendance_status', g.attendance_status,
            'group_status', COALESCE(r.overall_status, 'pending'),
            'is_minor', g.is_minor,
            'updated_at', COALESCE(r.updated_at, g.updated_at)
          )
          ORDER BY i.group_name ASC, g.role_in_group DESC, g.full_name ASC
        ),
        '[]'::jsonb
      ),
      jsonb_build_object(
        'total_guests', COUNT(*)::integer,
        'confirmed_guests', (COUNT(*) FILTER (WHERE g.attendance_status = 'confirmed'))::integer,
        'pending_guests', (COUNT(*) FILTER (WHERE g.attendance_status = 'pending'))::integer,
        'declined_guests', (COUNT(*) FILTER (WHERE g.attendance_status = 'declined'))::integer,
        'partial_guests', (COUNT(*) FILTER (WHERE r.overall_status = 'partial'))::integer,
        'total_groups', COUNT(DISTINCT i.id)::integer,
        'partial_groups', (COUNT(DISTINCT i.id) FILTER (WHERE r.overall_status = 'partial'))::integer
      )
    INTO v_guests, v_stats
    FROM public.guests g
    JOIN public.invitation_groups i
      ON i.id = g.group_id AND i.event_id = g.event_id
    LEFT JOIN public.rsvp_responses r
      ON r.group_id = i.id AND r.event_id = g.event_id
    WHERE g.event_id = v_event.id
      AND (v_event.is_test_data OR NOT i.is_test_data);
  END IF;

  -- Proyección segura de configuración para el cliente (incluye sus preguntas/respuestas, pero NUNCA djToken/tvToken/clientToken)
  v_safe_play := (v_draft->'playV2');
  IF v_safe_play IS NOT NULL AND jsonb_typeof(v_safe_play) = 'object' THEN
    v_safe_play := jsonb_set(
      v_safe_play,
      '{accessControl}',
      jsonb_build_object(
        'clientEditingAllowed', v_client_editing_allowed,
        'lastApprovedAtIso', v_draft #>> '{playV2,accessControl,lastApprovedAtIso}',
        'versionHistory', COALESCE(v_draft #> '{playV2,accessControl,versionHistory}', '[]'::jsonb)
      ),
      true
    );
  END IF;

  v_client_config := jsonb_build_object(
    'version', COALESCE((v_draft->>'version')::integer, 1),
    'templateId', COALESCE(v_draft->>'templateId', v_event.template_id),
    'stylePresetId', v_draft->>'stylePresetId',
    'templateCategory', v_draft->>'templateCategory',
    'title', COALESCE(v_draft->>'title', v_event.title),
    'subtitle', COALESCE(v_draft->>'subtitle', v_event.subtitle),
    'honorees', COALESCE(v_draft->>'honorees', v_event.title),
    'monogram', COALESCE(v_draft->>'monogram', ''),
    'eventType', COALESCE(v_draft->>'eventType', v_event.event_type),
    'eventDate', COALESCE(v_draft->>'eventDate', CASE WHEN v_event.event_date IS NOT NULL THEN to_jsonb(v_event.event_date)#>>'{}' ELSE '' END),
    'timezone', v_event.timezone,
    'theme', COALESCE(v_draft->'theme', v_event.theme_config),
    'playV2', v_safe_play
  );

  RETURN jsonb_build_object(
    'event', jsonb_build_object(
      'id', v_event.id,
      'slug', v_event.slug,
      'title', v_event.title,
      'subtitle', v_event.subtitle,
      'status', v_event.status,
      'event_date', v_event.event_date,
      'venue_name', v_event.venue_name,
      'enabled_modules', v_event.enabled_modules,
      'rsvp_enabled', v_rsvp_enabled,
      'play_enabled', v_play_enabled,
      'play_session_status', v_sess_status,
      'play_editing_locked', v_editing_locked,
      'lock_reason', v_lock_reason,
      'updated_at', v_event.updated_at
    ),
    'config', v_client_config,
    'rsvp_guests', v_guests,
    'rsvp_stats', v_stats
  );
END;
$$;

-- Compatible alias por si se consulta directamente RSVP
CREATE OR REPLACE FUNCTION public.get_client_celebration_rsvp(p_slug TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  RETURN public.get_client_celebration_portal(p_slug);
END;
$$;

-- Guardado estricto y validado en servidor de los campos permitidos de «Mis juegos»
CREATE OR REPLACE FUNCTION public.save_client_celebration_play_draft(
  p_slug TEXT,
  p_expected_updated_at TIMESTAMPTZ,
  p_payload JSONB,
  p_summary TEXT DEFAULT 'Personalización guardada desde Mi celebración'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_sess_status TEXT;
  v_draft JSONB;
  v_play JSONB;
  v_has_hora_loca BOOLEAN;
  v_new_questions JSONB := '[]'::jsonb;
  v_new_dilemmas JSONB := '[]'::jsonb;
  v_new_missions JSONB := '[]'::jsonb;
  v_q JSONB;
  v_d JSONB;
  v_existing_d JSONB;
  v_m JSONB;
  v_incoming_m JSONB;
  v_idx INTEGER;
  v_prompt TEXT;
  v_opt0 TEXT;
  v_opt1 TEXT;
  v_opt2 TEXT;
  v_opt3 TEXT;
  v_corr INTEGER;
  v_opt_a TEXT;
  v_opt_b TEXT;
  v_off_idx INTEGER;
  v_expl TEXT;
  v_m_key TEXT;
  v_m_title TEXT;
  v_m_desc TEXT;
  v_m_inst TEXT;
  v_phrase TEXT;
  v_sig TEXT;
  v_words_count INTEGER;
  v_history JSONB;
  v_next_hist_ver INTEGER;
  v_next_cfg_ver INTEGER;
  v_updated public.events%ROWTYPE;
BEGIN
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Datos de personalización inválidos.';
  END IF;

  -- Bloqueo transaccional de fila para evitar condiciones de carrera entre Studio y Cliente
  SELECT e.* INTO v_event
  FROM public.events e
  WHERE e.slug = lower(trim(p_slug))
  FOR UPDATE;

  IF NOT FOUND OR auth.uid() IS NULL OR NOT (
    public.is_superadmin() OR public.is_verified_event_client(v_event.id)
  ) THEN
    RAISE EXCEPTION 'No tienes permiso para editar esta celebración.'
      USING ERRCODE = '42501';
  END IF;

  -- Verificar estado oficial de Play V2 en servidor (bloquea running, paused y closed)
  SELECT s.session_status INTO v_sess_status
  FROM public.play_v2_sessions s
  WHERE s.event_id = v_event.id
  FOR SHARE;

  v_sess_status := COALESCE(v_sess_status, 'idle');
  v_draft := COALESCE(v_event.draft_config, v_event.published_config, '{}'::jsonb);
  v_play := v_draft->'playV2';

  IF NOT COALESCE((v_event.enabled_modules->>'games')::boolean, FALSE)
     OR v_play IS NULL
     OR jsonb_typeof(v_play) <> 'object'
     OR NOT COALESCE((v_play->>'enabled')::boolean, FALSE) THEN
    RAISE EXCEPTION 'Aurevia Play no está contratado o habilitado en este evento.'
      USING ERRCODE = '42501';
  END IF;

  IF v_event.status IN ('live', 'archived')
     OR v_sess_status IN ('running', 'paused', 'closed')
     OR NOT COALESCE((v_play #>> '{accessControl,clientEditingAllowed}')::boolean, TRUE) THEN
    RAISE EXCEPTION 'La edición de juegos está bloqueada porque la sesión ya inició o fue cerrada por el organizador.'
      USING ERRCODE = '42501';
  END IF;

  -- Control optimista de conflictos frente a ediciones concurrentes desde Aurevia Studio
  IF p_expected_updated_at IS NOT NULL
     AND date_trunc('milliseconds', v_event.updated_at) <> date_trunc('milliseconds', p_expected_updated_at) THEN
    RAISE EXCEPTION 'CONFLICT: Aurevia Studio actualizó recientemente tu evento. Recarga la página antes de guardar para no sobrescribir cambios.'
      USING ERRCODE = '40001';
  END IF;

  -- 1. Validar y reconstruir preguntas de Trivia (1 a 10 preguntas, 4 opciones obligatorias)
  IF jsonb_typeof(p_payload->'questions') = 'array' THEN
    IF jsonb_array_length(p_payload->'questions') < 1 OR jsonb_array_length(p_payload->'questions') > 10 THEN
      RAISE EXCEPTION '¿Cuánto me conoces? debe contener entre 1 y 10 preguntas.';
    END IF;

    v_idx := 0;
    FOR v_q IN SELECT value FROM jsonb_array_elements(p_payload->'questions') LOOP
      v_idx := v_idx + 1;
      v_prompt := trim(COALESCE(v_q->>'prompt', ''));
      IF length(v_prompt) < 3 OR length(v_prompt) > 220 THEN
        RAISE EXCEPTION 'La pregunta #% debe tener entre 3 y 220 caracteres.', v_idx;
      END IF;

      IF jsonb_typeof(v_q->'options') <> 'array' OR jsonb_array_length(v_q->'options') <> 4 THEN
        RAISE EXCEPTION 'La pregunta #% debe incluir exactamente 4 opciones.', v_idx;
      END IF;

      v_opt0 := trim(COALESCE(v_q #>> '{options,0}', ''));
      v_opt1 := trim(COALESCE(v_q #>> '{options,1}', ''));
      v_opt2 := trim(COALESCE(v_q #>> '{options,2}', ''));
      v_opt3 := trim(COALESCE(v_q #>> '{options,3}', ''));

      IF length(v_opt0) < 1 OR length(v_opt0) > 120
         OR length(v_opt1) < 1 OR length(v_opt1) > 120
         OR length(v_opt2) < 1 OR length(v_opt2) > 120
         OR length(v_opt3) < 1 OR length(v_opt3) > 120 THEN
        RAISE EXCEPTION 'Todas las opciones de la pregunta #% deben tener entre 1 y 120 caracteres.', v_idx;
      END IF;

      v_corr := COALESCE((v_q->>'correctIndex')::integer, -1);
      IF v_corr NOT IN (0, 1, 2, 3) THEN
        RAISE EXCEPTION 'Selecciona una opción correcta válida (A–D) en la pregunta #%.', v_idx;
      END IF;

      v_new_questions := v_new_questions || jsonb_build_array(
        jsonb_build_object(
          'id', COALESCE(NULLIF(trim(v_q->>'id'), ''), 'tr_' || v_idx::text),
          'prompt', v_prompt,
          'options', jsonb_build_array(v_opt0, v_opt1, v_opt2, v_opt3),
          'correctIndex', v_corr,
          'correctConfirmed', COALESCE((v_q->>'correctConfirmed')::boolean, FALSE)
        )
      );
    END LOOP;

    v_play := jsonb_set(v_play, '{trivia,questions}', v_new_questions, true);
  END IF;

  -- 2. Validar y reconstruir Dilemas (1 a 8 dilemas; conserva fotos existentes del servidor)
  IF jsonb_typeof(p_payload->'dilemmas') = 'array' THEN
    IF jsonb_array_length(p_payload->'dilemmas') < 1 OR jsonb_array_length(p_payload->'dilemmas') > 8 THEN
      RAISE EXCEPTION 'El gran dilema debe contener entre 1 y 8 duelos.';
    END IF;

    v_idx := 0;
    FOR v_d IN SELECT value FROM jsonb_array_elements(p_payload->'dilemmas') LOOP
      v_idx := v_idx + 1;
      v_prompt := trim(COALESCE(v_d->>'prompt', ''));
      v_opt_a := trim(COALESCE(v_d->>'optionALabel', ''));
      v_opt_b := trim(COALESCE(v_d->>'optionBLabel', ''));
      v_expl := left(trim(COALESCE(v_d->>'explanation', '')), 240);

      IF length(v_prompt) < 3 OR length(v_prompt) > 220 THEN
        RAISE EXCEPTION 'El dilema #% debe tener entre 3 y 220 caracteres.', v_idx;
      END IF;
      IF length(v_opt_a) < 1 OR length(v_opt_a) > 90 OR length(v_opt_b) < 1 OR length(v_opt_b) > 90 THEN
        RAISE EXCEPTION 'Las opciones del dilema #% deben tener entre 1 y 90 caracteres.', v_idx;
      END IF;

      v_off_idx := COALESCE((v_d->>'officialIndex')::integer, -1);
      IF v_off_idx NOT IN (0, 1) THEN
        RAISE EXCEPTION 'Selecciona el veredicto oficial válido en el dilema #%.', v_idx;
      END IF;

      -- Conservar fotografías de dilema previamente autorizadas en servidor para ese id o posición
      SELECT elem INTO v_existing_d
      FROM jsonb_array_elements(COALESCE(v_play #> '{dilemma,items}', '[]'::jsonb)) WITH ORDINALITY AS arr(elem, ord)
      WHERE (elem->>'id' = v_d->>'id') OR ord = v_idx
      LIMIT 1;

      v_new_dilemmas := v_new_dilemmas || jsonb_build_array(
        jsonb_strip_nulls(
          jsonb_build_object(
            'id', COALESCE(NULLIF(trim(v_d->>'id'), ''), 'dl_' || v_idx::text),
            'prompt', v_prompt,
            'optionALabel', v_opt_a,
            'optionAPhotoUrl', v_existing_d->>'optionAPhotoUrl',
            'optionBLabel', v_opt_b,
            'optionBPhotoUrl', v_existing_d->>'optionBPhotoUrl',
            'officialIndex', v_off_idx,
            'officialConfirmed', COALESCE((v_d->>'officialConfirmed')::boolean, FALSE),
            'explanation', NULLIF(v_expl, '')
          )
        )
      );
    END LOOP;

    v_play := jsonb_set(v_play, '{dilemma,items}', v_new_dilemmas, true);
  END IF;

  -- 3. Validar únicamente textos de Misiones permitidas (conservando llaves, marcos y reglas de Hora Loca)
  v_has_hora_loca := COALESCE((v_play #>> '{fourMoments,hasHoraLoca}')::boolean, TRUE);
  IF jsonb_typeof(p_payload->'missions') = 'array'
     AND jsonb_typeof(v_play #> '{fourMoments,missions}') = 'array' THEN
    FOR v_m IN SELECT value FROM jsonb_array_elements(v_play #> '{fourMoments,missions}') LOOP
      v_m_key := v_m->>'key';

      SELECT elem INTO v_incoming_m
      FROM jsonb_array_elements(p_payload->'missions') AS elem
      WHERE elem->>'key' = v_m_key
      LIMIT 1;

      IF v_incoming_m IS NOT NULL AND (v_m_key <> 'hora_loca' OR v_has_hora_loca) THEN
        v_m_title := trim(COALESCE(v_incoming_m->>'title', v_m->>'title', ''));
        v_m_desc := trim(COALESCE(v_incoming_m->>'description', v_m->>'description', ''));
        v_m_inst := left(trim(COALESCE(v_incoming_m->>'guestInstructions', v_m->>'guestInstructions', '')), 220);

        IF length(v_m_title) < 2 OR length(v_m_title) > 80 THEN
          RAISE EXCEPTION 'El título de cada misión debe tener entre 2 y 80 caracteres.';
        END IF;
        IF length(v_m_desc) < 3 OR length(v_m_desc) > 220 THEN
          RAISE EXCEPTION 'La descripción de cada misión debe tener entre 3 y 220 caracteres.';
        END IF;

        v_new_missions := v_new_missions || jsonb_build_array(
          v_m || jsonb_build_object(
            'title', v_m_title,
            'description', v_m_desc,
            'guestInstructions', v_m_inst
          )
        );
      ELSE
        v_new_missions := v_new_missions || jsonb_build_array(v_m);
      END IF;
    END LOOP;

    v_play := jsonb_set(v_play, '{fourMoments,missions}', v_new_missions, true);
  END IF;

  -- 4. Validar únicamente frase y firma de El Mensaje Secreto (conservando tiempos y estilo)
  IF jsonb_typeof(p_payload->'secretMessage') = 'object' THEN
    v_phrase := regexp_replace(trim(COALESCE(p_payload #>> '{secretMessage,phrase}', '')), '\s+', ' ', 'g');
    v_sig := trim(COALESCE(p_payload #>> '{secretMessage,signature}', COALESCE(v_play #>> '{secretMessage,signature}', 'Con cariño')));

    IF length(v_phrase) < 4 OR length(v_phrase) > 160 THEN
      RAISE EXCEPTION 'El mensaje secreto debe tener entre 4 y 160 caracteres.';
    END IF;

    SELECT COUNT(*)::integer INTO v_words_count
    FROM regexp_split_to_table(v_phrase, '\s+') AS w
    WHERE length(w) > 0;

    IF v_words_count < 2 OR v_words_count > 18 THEN
      RAISE EXCEPTION 'El mensaje secreto debe contener entre 2 y 18 palabras.';
    END IF;

    IF length(v_sig) < 1 OR length(v_sig) > 90 THEN
      RAISE EXCEPTION 'La firma del mensaje secreto debe tener entre 1 y 90 caracteres.';
    END IF;

    v_play := jsonb_set(
      v_play,
      '{secretMessage}',
      ((COALESCE(v_play->'secretMessage', '{}'::jsonb) - 'scrambledTokens') || jsonb_build_object(
        'phrase', v_phrase,
        'signature', v_sig
      )),
      true
    );
  END IF;

  -- 5. Marcar borrador para revisión de Aurevia Studio (sin auto-publicar) y registrar bitácora
  v_history := COALESCE(v_play #> '{accessControl,versionHistory}', '[]'::jsonb);
  v_next_hist_ver := jsonb_array_length(v_history) + 1;
  v_history := jsonb_build_array(
    jsonb_build_object(
      'version', v_next_hist_ver,
      'savedAtIso', to_jsonb(NOW())#>>'{}',
      'actor', 'client',
      'summary', left(trim(COALESCE(NULLIF(p_summary, ''), 'Personalización guardada desde Mi celebración')), 140)
    )
  ) || (
    SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
    FROM (
      SELECT value AS elem
      FROM jsonb_array_elements(v_history)
      LIMIT 14
    ) sub
  );

  v_play := jsonb_set(v_play, '{preparationStatus}', '"pending_review"'::jsonb, true);
  v_play := jsonb_set(
    v_play,
    '{accessControl}',
    COALESCE(v_play->'accessControl', '{}'::jsonb) || jsonb_build_object('versionHistory', v_history),
    true
  );

  v_draft := jsonb_set(v_draft, '{playV2}', v_play, true);

  UPDATE public.events
  SET draft_config = v_draft
  WHERE id = v_event.id
  RETURNING * INTO v_updated;

  SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_cfg_ver
  FROM public.event_config_versions
  WHERE event_id = v_event.id;

  INSERT INTO public.event_config_versions (
    event_id, version_number, action, config_snapshot, created_by
  )
  VALUES (
    v_event.id, v_next_cfg_ver, 'draft_save', v_draft, auth.uid()
  );

  RETURN jsonb_build_object(
    'updated_at', v_updated.updated_at,
    'preparation_status', 'pending_review'
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. PRIVILEGIOS EXPLÍCITOS DE EJECUCIÓN (MÍNIMO PRIVILEGIO)
-- ------------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.is_event_published_or_live(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_event_published_or_live(UUID) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.sanitize_public_invitation_config(JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sanitize_public_invitation_config(JSONB) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_play_v2_session_status(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_play_v2_session_status(TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.set_play_v2_session_status(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_play_v2_session_status(TEXT, TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_authorized_play_operator_config(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_authorized_play_operator_config(TEXT, TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.is_verified_event_client(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_verified_event_client(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.list_event_client_access(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_event_client_access(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.grant_event_client_access(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_event_client_access(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.revoke_event_client_access(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_event_client_access(UUID, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.get_client_celebration_portal(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_celebration_portal(TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.get_client_celebration_rsvp(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_celebration_rsvp(TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.save_client_celebration_play_draft(TEXT, TIMESTAMPTZ, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_client_celebration_play_draft(TEXT, TIMESTAMPTZ, JSONB, TEXT) TO authenticated;

COMMIT;

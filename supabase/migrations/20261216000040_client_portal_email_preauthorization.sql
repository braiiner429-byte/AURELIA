-- Migración pendiente de revisión y autorización antes de aplicar en Supabase de producción.
-- Evoluciona `public.event_client_access` para admitir autorización previa por correo electrónico
-- antes de que el cliente tenga cuenta en Supabase Auth, vinculación automática segura al verificar
-- identidad, soporte multi-cliente por evento y revocación auditable.

BEGIN;

-- 1. Ampliar event_client_access conservando todas las autorizaciones existentes
ALTER TABLE public.event_client_access
  ADD COLUMN IF NOT EXISTS id UUID DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS authorized_email TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS linked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS revoked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;

-- Rellenar id y correo normalizado para registros previos
UPDATE public.event_client_access a
SET id = COALESCE(a.id, gen_random_uuid()),
    authorized_email = COALESCE(a.authorized_email, lower(trim(u.email))),
    status = CASE WHEN u.email_confirmed_at IS NOT NULL THEN 'active' ELSE 'pending' END,
    linked_at = COALESCE(a.linked_at, CASE WHEN u.email_confirmed_at IS NOT NULL THEN a.granted_at ELSE NULL END)
FROM auth.users u
WHERE u.id = a.user_id;

UPDATE public.event_client_access
SET id = gen_random_uuid()
WHERE id IS NULL;

-- Permitir user_id nulo para autorizaciones previas pendientes de verificación
ALTER TABLE public.event_client_access
  DROP CONSTRAINT IF EXISTS event_client_access_pkey;

ALTER TABLE public.event_client_access
  ALTER COLUMN id SET NOT NULL,
  ALTER COLUMN user_id DROP NOT NULL,
  ALTER COLUMN authorized_email SET NOT NULL;

ALTER TABLE public.event_client_access
  ADD PRIMARY KEY (id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'event_client_access_status_check'
  ) THEN
    ALTER TABLE public.event_client_access
      ADD CONSTRAINT event_client_access_status_check
      CHECK (status IN ('pending', 'active', 'revoked'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_event_client_access_event_email
  ON public.event_client_access (event_id, lower(trim(authorized_email)));

CREATE INDEX IF NOT EXISTS idx_event_client_access_email
  ON public.event_client_access (lower(trim(authorized_email)));

-- 2. Verificación segura de cliente autorizado (reconoce cuenta vinculada o correo verificado pre-autorizado)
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
    JOIN auth.users u ON u.id = auth.uid()
    WHERE a.event_id = p_event_id
      AND a.status <> 'revoked'
      AND u.email_confirmed_at IS NOT NULL
      AND NOT COALESCE(u.is_anonymous, FALSE)
      AND (
        a.user_id = auth.uid()
        OR lower(trim(a.authorized_email)) = lower(trim(COALESCE(u.email, '')))
      )
  );
END;
$$;

-- 3. Vinculación automática segura basada exclusivamente en auth.uid() y correo verificado en auth.users
CREATE OR REPLACE FUNCTION public.claim_verified_client_authorizations()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user auth.users%ROWTYPE;
  v_updated INTEGER := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN 0;
  END IF;

  SELECT * INTO v_user
  FROM auth.users
  WHERE id = auth.uid()
    AND email_confirmed_at IS NOT NULL
    AND NOT COALESCE(is_anonymous, FALSE);

  IF NOT FOUND OR v_user.email IS NULL THEN
    RETURN 0;
  END IF;

  UPDATE public.event_client_access a
  SET user_id = v_user.id,
      status = 'active',
      linked_at = COALESCE(a.linked_at, NOW())
  WHERE lower(trim(a.authorized_email)) = lower(trim(v_user.email))
    AND a.status <> 'revoked'
    AND (a.user_id IS NULL OR a.status = 'pending');

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$$;

-- 4. Autorización previa por correo electrónico (no exige cuenta previa)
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
  v_email TEXT := lower(trim(COALESCE(p_email, '')));
  v_user auth.users%ROWTYPE;
  v_has_user BOOLEAN := FALSE;
  v_verified BOOLEAN := FALSE;
  v_status TEXT;
  v_row public.event_client_access%ROWTYPE;
BEGIN
  IF NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Acceso denegado.' USING ERRCODE = '42501';
  END IF;

  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(v_email) > 254 THEN
    RAISE EXCEPTION 'Ingresa un correo electrónico válido.' USING ERRCODE = '22023';
  END IF;

  SELECT u.* INTO v_user
  FROM auth.users u
  WHERE lower(trim(u.email)) = v_email
    AND NOT COALESCE(u.is_anonymous, FALSE)
  LIMIT 1;

  v_has_user := FOUND;
  v_verified := v_has_user AND (v_user.email_confirmed_at IS NOT NULL);
  v_status := CASE WHEN v_verified THEN 'active' ELSE 'pending' END;

  INSERT INTO public.event_client_access (
    event_id,
    user_id,
    authorized_email,
    status,
    granted_by,
    granted_at,
    linked_at,
    revoked_by,
    revoked_at
  )
  VALUES (
    p_event_id,
    CASE WHEN v_has_user THEN v_user.id ELSE NULL END,
    v_email,
    v_status,
    auth.uid(),
    NOW(),
    CASE WHEN v_verified THEN NOW() ELSE NULL END,
    NULL,
    NULL
  )
  ON CONFLICT (event_id, lower(trim(authorized_email))) DO UPDATE
    SET user_id = COALESCE(EXCLUDED.user_id, public.event_client_access.user_id),
        status = EXCLUDED.status,
        granted_by = auth.uid(),
        granted_at = NOW(),
        linked_at = CASE WHEN EXCLUDED.status = 'active' THEN COALESCE(public.event_client_access.linked_at, NOW()) ELSE NULL END,
        revoked_by = NULL,
        revoked_at = NULL
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'user_id', v_row.user_id,
    'email', v_row.authorized_email,
    'status', v_row.status,
    'email_verified', v_verified,
    'granted_at', v_row.granted_at
  );
END;
$$;

-- 5. Listado de autorizaciones con los 3 estados claros (pending, active, revoked)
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
        'id', a.id,
        'user_id', a.user_id,
        'email', COALESCE(u.email, a.authorized_email),
        'full_name', COALESCE(p.full_name, ''),
        'email_verified', COALESCE(u.email_confirmed_at IS NOT NULL, FALSE),
        'status', CASE
          WHEN a.status = 'revoked' THEN 'revoked'
          WHEN u.email_confirmed_at IS NOT NULL THEN 'active'
          ELSE 'pending'
        END,
        'granted_at', a.granted_at,
        'linked_at', a.linked_at,
        'revoked_at', a.revoked_at
      )
      ORDER BY (a.status = 'revoked') ASC, a.granted_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM public.event_client_access a
  LEFT JOIN auth.users u ON u.id = a.user_id
  LEFT JOIN public.profiles p ON p.id = a.user_id
  WHERE a.event_id = p_event_id;

  RETURN v_rows;
END;
$$;

-- 6. Revocación inmediata auditable (por id de autorización o por correo) + compatibilidad con firma anterior
CREATE OR REPLACE FUNCTION public.revoke_event_client_access_by_email(
  p_event_id UUID,
  p_email TEXT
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

  UPDATE public.event_client_access
  SET status = 'revoked',
      revoked_by = auth.uid(),
      revoked_at = NOW()
  WHERE event_id = p_event_id
    AND lower(trim(authorized_email)) = lower(trim(COALESCE(p_email, '')));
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

  UPDATE public.event_client_access
  SET status = 'revoked',
      revoked_by = auth.uid(),
      revoked_at = NOW()
  WHERE event_id = p_event_id
    AND (user_id = p_user_id OR id = p_user_id);
END;
$$;

REVOKE ALL ON FUNCTION public.claim_verified_client_authorizations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_verified_client_authorizations() TO authenticated;

REVOKE ALL ON FUNCTION public.revoke_event_client_access_by_email(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_event_client_access_by_email(UUID, TEXT) TO authenticated;

COMMIT;

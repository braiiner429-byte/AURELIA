-- Migración: Sistema de invitación privada, verificación de correo y creación de contraseña para «Mi celebración»
-- Idempotente: puede ejecutarse nuevamente de forma segura si hubo cambios parciales.
-- Conserva tablas, registros históricos, accesos revocados y políticas RLS existentes.

BEGIN;

-- 1. Ampliar public.event_client_access sin eliminar registros previos
ALTER TABLE public.event_client_access
  ADD COLUMN IF NOT EXISTS id UUID DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS authorized_email TEXT,
  ADD COLUMN IF NOT EXISTS client_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS invite_status TEXT NOT NULL DEFAULT 'pending_send',
  ADD COLUMN IF NOT EXISTS invite_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS invite_error TEXT,
  ADD COLUMN IF NOT EXISTS linked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS revoked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;

-- 2. Completar datos faltantes desde auth.users y public.profiles preservando accesos revocados y estados de envío previos
UPDATE public.event_client_access AS a
SET
  id = COALESCE(a.id, gen_random_uuid()),
  authorized_email = COALESCE(NULLIF(lower(trim(a.authorized_email)), ''), lower(trim(src.email))),
  client_name = CASE
    WHEN a.client_name <> '' THEN a.client_name
    ELSE COALESCE(src.full_name, '')
  END,
  status = CASE
    WHEN a.status = 'revoked' OR a.invite_status = 'revoked' THEN 'revoked'
    WHEN src.email_confirmed_at IS NOT NULL THEN 'active'
    ELSE 'pending'
  END,
  invite_status = CASE
    WHEN a.status = 'revoked' OR a.invite_status = 'revoked' THEN 'revoked'
    WHEN src.email_confirmed_at IS NOT NULL THEN 'active'
    WHEN a.invite_status IN ('sent', 'pending_activation', 'send_error') THEN a.invite_status
    ELSE 'pending_activation'
  END,
  linked_at = CASE
    WHEN a.status = 'revoked' OR a.invite_status = 'revoked' THEN a.linked_at
    ELSE COALESCE(a.linked_at, CASE WHEN src.email_confirmed_at IS NOT NULL THEN a.granted_at ELSE NULL END)
  END
FROM (
  SELECT
    u.id,
    u.email,
    u.email_confirmed_at,
    p.full_name
  FROM auth.users AS u
  LEFT JOIN public.profiles AS p ON p.id = u.id
) AS src
WHERE a.user_id IS NOT NULL
  AND src.id = a.user_id;

UPDATE public.event_client_access
SET id = gen_random_uuid()
WHERE id IS NULL;

-- 3. Migrar clave primaria a (id) de forma idempotente y permitir user_id NULL para preautorización por correo
DO $mig$
DECLARE
  v_pk_cols TEXT;
BEGIN
  SELECT string_agg(att.attname, ',' ORDER BY ord.n)
  INTO v_pk_cols
  FROM pg_constraint AS con
  JOIN pg_class AS rel ON rel.oid = con.conrelid
  JOIN pg_namespace AS nsp ON nsp.oid = rel.relnamespace
  CROSS JOIN LATERAL unnest(con.conkey) WITH ORDINALITY AS ord(attnum, n)
  JOIN pg_attribute AS att ON att.attrelid = rel.oid AND att.attnum = ord.attnum
  WHERE nsp.nspname = 'public'
    AND rel.relname = 'event_client_access'
    AND con.contype = 'p';

  IF v_pk_cols IS DISTINCT FROM 'id' THEN
    ALTER TABLE public.event_client_access
      DROP CONSTRAINT IF EXISTS event_client_access_pkey;
    ALTER TABLE public.event_client_access
      ALTER COLUMN id SET NOT NULL;
    ALTER TABLE public.event_client_access
      ADD CONSTRAINT event_client_access_pkey PRIMARY KEY (id);
  ELSE
    ALTER TABLE public.event_client_access
      ALTER COLUMN id SET NOT NULL;
  END IF;

  ALTER TABLE public.event_client_access
    ALTER COLUMN user_id DROP NOT NULL;

  IF NOT EXISTS (
    SELECT 1
    FROM public.event_client_access
    WHERE authorized_email IS NULL
  ) THEN
    ALTER TABLE public.event_client_access
      ALTER COLUMN authorized_email SET NOT NULL;
  END IF;
END;
$mig$;

ALTER TABLE public.event_client_access
  DROP CONSTRAINT IF EXISTS event_client_access_status_check;

ALTER TABLE public.event_client_access
  ADD CONSTRAINT event_client_access_status_check
  CHECK (status IN ('pending', 'active', 'revoked'));

ALTER TABLE public.event_client_access
  DROP CONSTRAINT IF EXISTS event_client_access_invite_status_check;

ALTER TABLE public.event_client_access
  ADD CONSTRAINT event_client_access_invite_status_check
  CHECK (invite_status IN ('pending_send', 'sent', 'pending_activation', 'active', 'revoked', 'send_error'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_event_client_access_event_email
  ON public.event_client_access (event_id, lower(trim(authorized_email)));

CREATE INDEX IF NOT EXISTS idx_event_client_access_email
  ON public.event_client_access (lower(trim(authorized_email)));

-- 4. Verificación segura de cliente autorizado (revoca de inmediato por evento incluso con sesión activa)
CREATE OR REPLACE FUNCTION public.is_verified_event_client(p_event_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $fn$
BEGIN
  IF auth.uid() IS NULL OR p_event_id IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.event_client_access AS a
    JOIN auth.users AS u ON u.id = auth.uid()
    WHERE a.event_id = p_event_id
      AND a.status <> 'revoked'
      AND a.invite_status <> 'revoked'
      AND u.email_confirmed_at IS NOT NULL
      AND NOT COALESCE(u.is_anonymous, FALSE)
      AND (
        a.user_id = auth.uid()
        OR lower(trim(a.authorized_email)) = lower(trim(COALESCE(u.email, '')))
      )
  );
END;
$fn$;

-- 5. Vinculación automática segura basada exclusivamente en auth.uid() y correo verificado en auth.users
CREATE OR REPLACE FUNCTION public.claim_verified_client_authorizations()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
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

  UPDATE public.event_client_access AS a
  SET
    user_id = v_user.id,
    status = 'active',
    invite_status = 'active',
    invite_error = NULL,
    linked_at = COALESCE(a.linked_at, NOW())
  WHERE lower(trim(a.authorized_email)) = lower(trim(v_user.email))
    AND a.status <> 'revoked'
    AND a.invite_status <> 'revoked'
    AND (a.user_id IS NULL OR a.status <> 'active' OR a.invite_status <> 'active');

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$fn$;

-- 6. Autorización previa por correo y nombre (sin exigir cuenta existente)
-- Eliminar sobrecarga anterior de 2 parámetros para evitar ambigüedad en PostgREST
DROP FUNCTION IF EXISTS public.grant_event_client_access(UUID, TEXT);

CREATE OR REPLACE FUNCTION public.grant_event_client_access(
  p_event_id UUID,
  p_email TEXT,
  p_client_name TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_email TEXT := lower(trim(COALESCE(p_email, '')));
  v_name TEXT := left(trim(COALESCE(p_client_name, '')), 120);
  v_user auth.users%ROWTYPE;
  v_has_user BOOLEAN := FALSE;
  v_verified BOOLEAN := FALSE;
  v_status TEXT;
  v_invite_status TEXT;
  v_row public.event_client_access%ROWTYPE;
BEGIN
  IF NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Acceso denegado.' USING ERRCODE = '42501';
  END IF;

  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(v_email) > 254 THEN
    RAISE EXCEPTION 'Ingresa un correo electrónico válido.' USING ERRCODE = '22023';
  END IF;

  SELECT u.* INTO v_user
  FROM auth.users AS u
  WHERE lower(trim(u.email)) = v_email
    AND NOT COALESCE(u.is_anonymous, FALSE)
  LIMIT 1;

  v_has_user := FOUND;
  v_verified := v_has_user AND (v_user.email_confirmed_at IS NOT NULL);
  v_status := CASE WHEN v_verified THEN 'active' ELSE 'pending' END;
  v_invite_status := CASE WHEN v_verified THEN 'active' ELSE 'pending_send' END;

  INSERT INTO public.event_client_access (
    event_id,
    user_id,
    authorized_email,
    client_name,
    status,
    invite_status,
    invite_error,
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
    v_name,
    v_status,
    v_invite_status,
    NULL,
    auth.uid(),
    NOW(),
    CASE WHEN v_verified THEN NOW() ELSE NULL END,
    NULL,
    NULL
  )
  ON CONFLICT (event_id, lower(trim(authorized_email))) DO UPDATE
    SET
      user_id = COALESCE(EXCLUDED.user_id, public.event_client_access.user_id),
      client_name = CASE
        WHEN EXCLUDED.client_name <> '' THEN EXCLUDED.client_name
        ELSE public.event_client_access.client_name
      END,
      status = EXCLUDED.status,
      invite_status = CASE
        WHEN EXCLUDED.status = 'active' THEN 'active'
        ELSE 'pending_send'
      END,
      invite_error = NULL,
      granted_by = auth.uid(),
      granted_at = NOW(),
      linked_at = CASE
        WHEN EXCLUDED.status = 'active' THEN COALESCE(public.event_client_access.linked_at, NOW())
        ELSE NULL
      END,
      revoked_by = NULL,
      revoked_at = NULL
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'user_id', v_row.user_id,
    'email', v_row.authorized_email,
    'client_name', v_row.client_name,
    'status', v_row.status,
    'invite_status', v_row.invite_status,
    'email_verified', v_verified,
    'existing_account', v_verified,
    'granted_at', v_row.granted_at
  );
END;
$fn$;

-- 7. Registrar resultado real del envío de correo (solo marca 'sent' cuando el proveedor acepta)
CREATE OR REPLACE FUNCTION public.record_client_invite_delivery(
  p_event_id UUID,
  p_email TEXT,
  p_invite_status TEXT,
  p_error TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Acceso denegado.' USING ERRCODE = '42501';
  END IF;

  IF p_invite_status NOT IN ('pending_send', 'sent', 'pending_activation', 'active', 'send_error') THEN
    RAISE EXCEPTION 'Estado de envío inválido.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.event_client_access
  SET
    invite_status = CASE WHEN status = 'revoked' THEN 'revoked' ELSE p_invite_status END,
    invite_sent_at = CASE WHEN p_invite_status IN ('sent', 'pending_activation') THEN NOW() ELSE invite_sent_at END,
    invite_error = CASE WHEN p_invite_status = 'send_error' THEN left(COALESCE(p_error, 'Error de envío'), 300) ELSE NULL END
  WHERE event_id = p_event_id
    AND lower(trim(authorized_email)) = lower(trim(COALESCE(p_email, '')));
END;
$fn$;

-- 8. Listado completo de clientes autorizados con los 6 estados oficiales
CREATE OR REPLACE FUNCTION public.list_event_client_access(p_event_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $fn$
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
        'full_name', COALESCE(NULLIF(a.client_name, ''), p.full_name, ''),
        'email_verified', COALESCE(u.email_confirmed_at IS NOT NULL, FALSE),
        'status', CASE
          WHEN a.status = 'revoked' THEN 'revoked'
          WHEN u.email_confirmed_at IS NOT NULL THEN 'active'
          ELSE 'pending'
        END,
        'invite_status', CASE
          WHEN a.status = 'revoked' OR a.invite_status = 'revoked' THEN 'revoked'
          WHEN u.email_confirmed_at IS NOT NULL THEN 'active'
          ELSE a.invite_status
        END,
        'invite_sent_at', a.invite_sent_at,
        'invite_error', a.invite_error,
        'granted_at', a.granted_at,
        'linked_at', a.linked_at,
        'revoked_at', a.revoked_at
      )
      ORDER BY (a.status = 'revoked') ASC, a.granted_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM public.event_client_access AS a
  LEFT JOIN auth.users AS u ON u.id = a.user_id
  LEFT JOIN public.profiles AS p ON p.id = a.user_id
  WHERE a.event_id = p_event_id;

  RETURN v_rows;
END;
$fn$;

-- 9. Revocación inmediata auditable (por evento, sin afectar otras celebraciones del mismo cliente)
CREATE OR REPLACE FUNCTION public.revoke_event_client_access_by_email(
  p_event_id UUID,
  p_email TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Acceso denegado.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.event_client_access
  SET
    status = 'revoked',
    invite_status = 'revoked',
    revoked_by = auth.uid(),
    revoked_at = NOW()
  WHERE event_id = p_event_id
    AND lower(trim(authorized_email)) = lower(trim(COALESCE(p_email, '')));
END;
$fn$;

CREATE OR REPLACE FUNCTION public.revoke_event_client_access(
  p_event_id UUID,
  p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Acceso denegado.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.event_client_access
  SET
    status = 'revoked',
    invite_status = 'revoked',
    revoked_by = auth.uid(),
    revoked_at = NOW()
  WHERE event_id = p_event_id
    AND (user_id = p_user_id OR id = p_user_id);
END;
$fn$;

-- 10. Permisos explícitos de ejecución para usuarios autenticados (las funciones validan superadmin/uid internamente)
REVOKE ALL ON FUNCTION public.is_verified_event_client(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_verified_event_client(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.claim_verified_client_authorizations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_verified_client_authorizations() TO authenticated;

REVOKE ALL ON FUNCTION public.grant_event_client_access(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grant_event_client_access(UUID, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.record_client_invite_delivery(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_client_invite_delivery(UUID, TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.list_event_client_access(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_event_client_access(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.revoke_event_client_access_by_email(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_event_client_access_by_email(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.revoke_event_client_access(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_event_client_access(UUID, UUID) TO authenticated;

COMMIT;

-- 11. Refrescar caché de esquema de PostgREST inmediatamente
NOTIFY pgrst, 'reload schema';

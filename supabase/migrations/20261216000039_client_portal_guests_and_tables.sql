-- Migración: Unifica la gestión de invitados manuales y mesas entre «Mi celebración» (portal del cliente)
-- y «Aurevia Guest» (administrador), reutilizando exactamente las mismas tablas sin duplicar datos.
-- Compatible con Supabase SQL Editor (evita el falso positivo de Auto-RLS en SELECT ... INTO).
-- Idempotente: puede ejecutarse nuevamente de forma segura.

BEGIN;

-- 1. Políticas RLS seguras para clientes verificados del evento (exclusivamente su propio event_id)
DO $mig$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'event_tables' AND policyname = 'tables_verified_client_all') THEN
    CREATE POLICY "tables_verified_client_all" ON public.event_tables
      FOR ALL TO authenticated
      USING (public.is_verified_event_client(event_id))
      WITH CHECK (public.is_verified_event_client(event_id));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'table_assignments' AND policyname = 'assignments_verified_client_all') THEN
    CREATE POLICY "assignments_verified_client_all" ON public.table_assignments
      FOR ALL TO authenticated
      USING (public.is_verified_event_client(event_id))
      WITH CHECK (public.is_verified_event_client(event_id));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'invitation_groups' AND policyname = 'groups_verified_client_select') THEN
    CREATE POLICY "groups_verified_client_select" ON public.invitation_groups
      FOR SELECT TO authenticated
      USING (public.is_verified_event_client(event_id));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'guests' AND policyname = 'guests_verified_client_select') THEN
    CREATE POLICY "guests_verified_client_select" ON public.guests
      FOR SELECT TO authenticated
      USING (public.is_verified_event_client(event_id));
  END IF;
END;
$mig$;

-- 2. Actualizar assign_guest_to_table con autorización para cliente verificado, bloqueo de sobreocupación y bloqueo a no asistentes
CREATE OR REPLACE FUNCTION public.assign_guest_to_table(
  p_event_id UUID,
  p_guest_id UUID,
  p_table_id UUID DEFAULT NULL,
  p_seat_note TEXT DEFAULT ''
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_table public.event_tables%ROWTYPE;
  v_guest public.guests%ROWTYPE;
  v_occupied INTEGER;
  v_is_admin BOOLEAN;
BEGIN
  v_is_admin := public.is_superadmin() OR public.is_event_owner(p_event_id);
  IF NOT (v_is_admin OR public.is_verified_event_client(p_event_id)) THEN
    RAISE EXCEPTION 'No tienes permisos para asignar mesas en esta celebración.' USING ERRCODE = '42501';
  END IF;

  v_guest := NULL;
  FOR v_guest IN SELECT * FROM public.guests WHERE id = p_guest_id AND event_id = p_event_id LIMIT 1 LOOP
  END LOOP;
  IF v_guest.id IS NULL THEN
    RAISE EXCEPTION 'Invitado no encontrado en esta celebración.' USING ERRCODE = '22023';
  END IF;

  IF p_table_id IS NULL THEN
    DELETE FROM public.table_assignments WHERE event_id = p_event_id AND guest_id = p_guest_id;
    RETURN;
  END IF;

  IF v_guest.attendance_status = 'declined' AND NOT v_is_admin THEN
    RAISE EXCEPTION 'No es posible asignar una mesa a una persona que indicó que no asistirá.' USING ERRCODE = '22023';
  END IF;

  v_table := NULL;
  FOR v_table IN SELECT * FROM public.event_tables WHERE id = p_table_id AND event_id = p_event_id LIMIT 1 FOR UPDATE LOOP
  END LOOP;
  IF v_table.id IS NULL THEN
    RAISE EXCEPTION 'La mesa seleccionada no existe en esta celebración.' USING ERRCODE = '22023';
  END IF;

  v_occupied := (
    SELECT count(*)::integer
    FROM public.table_assignments
    WHERE table_id = p_table_id AND guest_id <> p_guest_id
  );

  IF v_occupied >= v_table.capacity THEN
    RAISE EXCEPTION 'La mesa % ya alcanzó su capacidad máxima (% puestos).', v_table.table_number, v_table.capacity USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.table_assignments (event_id, table_id, guest_id, seat_note)
  VALUES (p_event_id, p_table_id, p_guest_id, COALESCE(trim(p_seat_note), ''))
  ON CONFLICT (guest_id) DO UPDATE
    SET table_id = EXCLUDED.table_id,
        seat_note = EXCLUDED.seat_note,
        updated_at = now();
END;
$fn$;

-- 3. Asignación atómica de una familia / grupo completo a una mesa
CREATE OR REPLACE FUNCTION public.client_assign_group_to_table(
  p_event_id UUID,
  p_group_id UUID,
  p_table_id UUID DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_table public.event_tables%ROWTYPE;
  v_member_ids UUID[];
  v_needed INTEGER;
  v_occupied INTEGER;
BEGIN
  IF NOT (public.is_superadmin() OR public.is_event_owner(p_event_id) OR public.is_verified_event_client(p_event_id)) THEN
    RAISE EXCEPTION 'No tienes permisos para organizar mesas en esta celebración.' USING ERRCODE = '42501';
  END IF;

  v_member_ids := (
    SELECT array_agg(id)
    FROM public.guests
    WHERE event_id = p_event_id AND group_id = p_group_id AND attendance_status <> 'declined'
  );

  IF v_member_ids IS NULL OR array_length(v_member_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'Esta familia no tiene asistentes activos para asignar.' USING ERRCODE = '22023';
  END IF;

  IF p_table_id IS NULL THEN
    DELETE FROM public.table_assignments WHERE event_id = p_event_id AND guest_id = ANY(v_member_ids);
    RETURN array_length(v_member_ids, 1);
  END IF;

  v_table := NULL;
  FOR v_table IN SELECT * FROM public.event_tables WHERE id = p_table_id AND event_id = p_event_id LIMIT 1 FOR UPDATE LOOP
  END LOOP;
  IF v_table.id IS NULL THEN
    RAISE EXCEPTION 'La mesa seleccionada no existe.' USING ERRCODE = '22023';
  END IF;

  v_occupied := (
    SELECT count(*)::integer
    FROM public.table_assignments
    WHERE table_id = p_table_id AND NOT (guest_id = ANY(v_member_ids))
  );

  v_needed := array_length(v_member_ids, 1);
  IF v_occupied + v_needed > v_table.capacity THEN
    RAISE EXCEPTION 'La mesa % no tiene suficientes puestos disponibles (% libres, % requeridos).',
      v_table.table_number, GREATEST(0, v_table.capacity - v_occupied), v_needed USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.table_assignments (event_id, table_id, guest_id, seat_note)
  SELECT p_event_id, p_table_id, unnest(v_member_ids), ''
  ON CONFLICT (guest_id) DO UPDATE
    SET table_id = EXCLUDED.table_id,
        updated_at = now();

  RETURN v_needed;
END;
$fn$;

-- 4. Registro manual unificado de invitado confirmado (+ acompañantes + mesa opcional)
CREATE OR REPLACE FUNCTION public.client_register_manual_guest(
  p_event_id UUID,
  p_full_name TEXT,
  p_companions JSONB DEFAULT '[]'::jsonb,
  p_contact_phone TEXT DEFAULT '',
  p_observations TEXT DEFAULT '',
  p_dietary_notes TEXT DEFAULT '',
  p_table_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_event public.events%ROWTYPE;
  v_is_admin BOOLEAN;
  v_name TEXT := regexp_replace(trim(COALESCE(p_full_name, '')), '\s+', ' ', 'g');
  v_group_id UUID;
  v_primary_id UUID;
  v_comp_count INTEGER;
  v_origin_label TEXT;
  v_comp_name TEXT;
  v_comp JSONB;
BEGIN
  v_is_admin := public.is_superadmin() OR public.is_event_owner(p_event_id);
  IF NOT (v_is_admin OR public.is_verified_event_client(p_event_id)) THEN
    RAISE EXCEPTION 'No tienes permisos para añadir invitados en esta celebración.' USING ERRCODE = '42501';
  END IF;

  v_event := NULL;
  FOR v_event IN SELECT * FROM public.events WHERE id = p_event_id LIMIT 1 LOOP
  END LOOP;
  IF v_event.id IS NULL THEN
    RAISE EXCEPTION 'Celebración no encontrada.' USING ERRCODE = '22023';
  END IF;

  IF length(v_name) NOT BETWEEN 2 AND 140 THEN
    RAISE EXCEPTION 'Escribe el nombre completo del invitado principal.' USING ERRCODE = '22023';
  END IF;
  IF p_companions IS NULL OR jsonb_typeof(p_companions) <> 'array' OR jsonb_array_length(p_companions) > 15 THEN
    RAISE EXCEPTION 'Revisa los acompañantes ingresados.' USING ERRCODE = '22023';
  END IF;

  v_comp_count := jsonb_array_length(p_companions);
  v_origin_label := CASE WHEN v_is_admin THEN 'Manual · Aurevia' ELSE 'Manual · Cliente' END;

  INSERT INTO public.invitation_groups (
    event_id, group_name, group_type, category_label, authorized_quota, contact_phone, notes, is_test_data
  )
  VALUES (
    p_event_id,
    CASE WHEN v_comp_count = 0 THEN v_name ELSE v_name || ' y acompañantes' END,
    CASE WHEN v_comp_count = 0 THEN 'individual' ELSE 'family' END,
    v_origin_label,
    1 + v_comp_count,
    left(trim(COALESCE(p_contact_phone, '')), 40),
    left(trim(COALESCE(p_observations, '')), 400),
    v_event.is_test_data
  )
  RETURNING id INTO v_group_id;

  INSERT INTO public.guests (
    event_id, group_id, full_name, normalized_name, role_in_group, attendance_status, dietary_notes
  )
  VALUES (
    p_event_id, v_group_id, v_name, lower(v_name), 'primary', 'confirmed', left(trim(COALESCE(p_dietary_notes, '')), 240)
  )
  RETURNING id INTO v_primary_id;

  FOR v_comp IN SELECT value FROM jsonb_array_elements(p_companions)
  LOOP
    v_comp_name := regexp_replace(trim(COALESCE(v_comp #>> '{}', '')), '\s+', ' ', 'g');
    IF length(v_comp_name) < 2 THEN
      RAISE EXCEPTION 'Cada acompañante debe tener un nombre válido.' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.guests (
      event_id, group_id, full_name, normalized_name, role_in_group, attendance_status, dietary_notes
    )
    VALUES (
      p_event_id, v_group_id, v_comp_name, lower(v_comp_name), 'companion', 'confirmed', ''
    );
  END LOOP;

  INSERT INTO public.rsvp_responses (event_id, group_id, overall_status, notes, submitted_at)
  VALUES (p_event_id, v_group_id, 'confirmed', left(trim(COALESCE(p_observations, '')), 400), now())
  ON CONFLICT (group_id) DO UPDATE
    SET overall_status = 'confirmed', notes = EXCLUDED.notes, updated_at = now();

  IF p_table_id IS NOT NULL THEN
    PERFORM public.client_assign_group_to_table(p_event_id, v_group_id, p_table_id);
  END IF;

  RETURN jsonb_build_object('group_id', v_group_id, 'primary_guest_id', v_primary_id, 'total_people', 1 + v_comp_count);
END;
$fn$;

-- 5. Edición de invitado existente (libera mesa automáticamente al cambiar a declined)
CREATE OR REPLACE FUNCTION public.client_update_guest_record(
  p_event_id UUID,
  p_guest_id UUID,
  p_full_name TEXT,
  p_attendance_status TEXT,
  p_dietary_notes TEXT DEFAULT '',
  p_observations TEXT DEFAULT '',
  p_table_id UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_guest public.guests%ROWTYPE;
  v_name TEXT := regexp_replace(trim(COALESCE(p_full_name, '')), '\s+', ' ', 'g');
  v_checked_in BOOLEAN;
BEGIN
  IF NOT (public.is_superadmin() OR public.is_event_owner(p_event_id) OR public.is_verified_event_client(p_event_id)) THEN
    RAISE EXCEPTION 'No tienes permisos para editar invitados en esta celebración.' USING ERRCODE = '42501';
  END IF;

  v_guest := NULL;
  FOR v_guest IN SELECT * FROM public.guests WHERE id = p_guest_id AND event_id = p_event_id LIMIT 1 LOOP
  END LOOP;
  IF v_guest.id IS NULL THEN
    RAISE EXCEPTION 'Invitado no encontrado.' USING ERRCODE = '22023';
  END IF;

  IF length(v_name) NOT BETWEEN 2 AND 140 THEN
    RAISE EXCEPTION 'Escribe un nombre válido.' USING ERRCODE = '22023';
  END IF;
  IF p_attendance_status NOT IN ('confirmed', 'pending', 'declined') THEN
    RAISE EXCEPTION 'Estado de asistencia inválido.' USING ERRCODE = '22023';
  END IF;

  v_checked_in := EXISTS (
    SELECT 1 FROM public.check_ins WHERE event_id = p_event_id AND guest_id = p_guest_id AND status = 'checked_in'
  );
  IF v_checked_in AND p_attendance_status = 'declined' THEN
    RAISE EXCEPTION 'Esta persona ya registró ingreso en recepción y no puede marcarse como no asistente.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.guests
  SET full_name = v_name,
      normalized_name = lower(v_name),
      attendance_status = p_attendance_status,
      dietary_notes = left(trim(COALESCE(p_dietary_notes, '')), 240),
      updated_at = now()
  WHERE id = p_guest_id AND event_id = p_event_id;

  IF p_observations IS NOT NULL THEN
    UPDATE public.invitation_groups
    SET notes = left(trim(p_observations), 400), updated_at = now()
    WHERE id = v_guest.group_id AND event_id = p_event_id;
  END IF;

  IF p_attendance_status = 'declined' THEN
    DELETE FROM public.table_assignments WHERE event_id = p_event_id AND guest_id = p_guest_id;
  ELSIF p_table_id IS NOT NULL THEN
    PERFORM public.assign_guest_to_table(p_event_id, p_guest_id, p_table_id, '');
  ELSE
    DELETE FROM public.table_assignments WHERE event_id = p_event_id AND guest_id = p_guest_id;
  END IF;
END;
$fn$;

-- 6. Retiro controlado de invitado (protege registros con check-in)
CREATE OR REPLACE FUNCTION public.client_remove_guest_record(
  p_event_id UUID,
  p_guest_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_guest public.guests%ROWTYPE;
  v_checked_in BOOLEAN;
  v_remaining INTEGER;
BEGIN
  IF NOT (public.is_superadmin() OR public.is_event_owner(p_event_id) OR public.is_verified_event_client(p_event_id)) THEN
    RAISE EXCEPTION 'No tienes permisos para retirar invitados en esta celebración.' USING ERRCODE = '42501';
  END IF;

  v_guest := NULL;
  FOR v_guest IN SELECT * FROM public.guests WHERE id = p_guest_id AND event_id = p_event_id LIMIT 1 LOOP
  END LOOP;
  IF v_guest.id IS NULL THEN
    RETURN;
  END IF;

  v_checked_in := EXISTS (
    SELECT 1 FROM public.check_ins WHERE event_id = p_event_id AND guest_id = p_guest_id
  );
  IF v_checked_in THEN
    RAISE EXCEPTION 'No se puede retirar este registro porque ya tiene historial de acreditación o ingreso.' USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.table_assignments WHERE event_id = p_event_id AND guest_id = p_guest_id;
  DELETE FROM public.guests WHERE id = p_guest_id AND event_id = p_event_id;

  v_remaining := (
    SELECT count(*)::integer
    FROM public.guests
    WHERE group_id = v_guest.group_id AND event_id = p_event_id
  );

  IF v_remaining = 0 THEN
    DELETE FROM public.invitation_groups WHERE id = v_guest.group_id AND event_id = p_event_id;
  END IF;
END;
$fn$;

-- 7. Grants seguros exclusivamente para usuarios autenticados
REVOKE ALL ON FUNCTION public.assign_guest_to_table(UUID, UUID, UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.client_assign_group_to_table(UUID, UUID, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.client_register_manual_guest(UUID, TEXT, JSONB, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.client_update_guest_record(UUID, UUID, TEXT, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.client_remove_guest_record(UUID, UUID) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.assign_guest_to_table(UUID, UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.client_assign_group_to_table(UUID, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.client_register_manual_guest(UUID, TEXT, JSONB, TEXT, TEXT, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.client_update_guest_record(UUID, UUID, TEXT, TEXT, TEXT, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.client_remove_guest_record(UUID, UUID) TO authenticated;

-- 8. Realtime para sincronización en vivo entre cliente y administrador
DO $mig$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.event_tables;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.table_assignments;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.guests;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
END;
$mig$;

COMMIT;

NOTIFY pgrst, 'reload schema';

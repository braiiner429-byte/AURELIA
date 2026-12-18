-- Aplicar manualmente en aurevia-dev con autorización. Conserva la firma, los grants y los controles de acceso.
BEGIN;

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
            'role_in_group', g.role_in_group,
            'submitted_at', r.submitted_at,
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
      'rsvp_mode', CASE WHEN v_event.published_config #>> '{guestRsvp,mode}' = 'simple' THEN 'simple' ELSE 'advanced' END,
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

COMMIT;

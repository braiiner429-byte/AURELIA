-- Base PostgreSQL desechable con el esquema de Aurevia y las migraciones 033 y 034.
BEGIN;

INSERT INTO auth.users (id, email, email_confirmed_at, is_anonymous) VALUES
  ('00000000-0000-4000-8000-000000003401', 'studio@example.invalid', now(), false),
  ('00000000-0000-4000-8000-000000003402', NULL, NULL, true),
  ('00000000-0000-4000-8000-000000003403', NULL, NULL, true),
  ('00000000-0000-4000-8000-000000003404', 'cliente@example.invalid', now(), false);
UPDATE public.profiles SET role = 'superadmin' WHERE id = '00000000-0000-4000-8000-000000003401';

INSERT INTO public.events (id, owner_id, slug, title, status, published_config, rsvp_deadline, is_test_data) VALUES
  ('00000000-0000-4000-8000-000000003410', '00000000-0000-4000-8000-000000003401', 'local-rsvp-prueba', 'Confirmación local', 'published',
   '{"guestRsvp":{"mode":"simple","allowCompanions":true,"plannedCapacity":2}}', now() + interval '1 day', true),
  ('00000000-0000-4000-8000-000000003411', '00000000-0000-4000-8000-000000003401', 'local-rsvp-cerrado', 'Confirmación cerrada', 'published',
   '{"guestRsvp":{"mode":"simple","allowCompanions":false}}', now() - interval '1 day', true),
  ('00000000-0000-4000-8000-000000003412', '00000000-0000-4000-8000-000000003401', 'local-rsvp-individual', 'Confirmación individual', 'published',
   '{"guestRsvp":{"mode":"simple","allowCompanions":false}}', now() + interval '1 day', true);

INSERT INTO public.event_client_access (event_id, user_id, granted_by) VALUES
  ('00000000-0000-4000-8000-000000003410', '00000000-0000-4000-8000-000000003404', '00000000-0000-4000-8000-000000003401');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000003402', true);

DO $$
DECLARE
  resolved jsonb;
BEGIN
  BEGIN
    PERFORM public.get_simple_guest_rsvp('local-rsvp-prueba');
    RAISE EXCEPTION 'Se esperaba rechazo antes de validar la invitación.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM public.validate_and_grant_guest_access('local-rsvp-prueba', NULL);
  PERFORM public.validate_and_grant_guest_access('local-rsvp-cerrado', NULL);
  PERFORM public.validate_and_grant_guest_access('local-rsvp-individual', NULL);
  BEGIN
    PERFORM public.submit_guest_rsvp('local-rsvp-prueba', 'demo-accredited', 'declined', p_data_consent => true);
    RAISE EXCEPTION 'Un token sintético no debe enviar el formulario avanzado.';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Enlace de invitación inválido o revocado.' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.submit_simple_guest_rsvp('local-rsvp-prueba', 'X', 'confirmed', '[]', true);
    RAISE EXCEPTION 'Se esperaba rechazo del nombre inválido.';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  BEGIN
    PERFORM public.submit_simple_guest_rsvp('local-rsvp-prueba', 'Invitado principal', 'confirmed', '[]', false);
    RAISE EXCEPTION 'Se esperaba rechazo por falta de consentimiento.';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  BEGIN
    PERFORM public.submit_simple_guest_rsvp('local-rsvp-cerrado', 'Invitado principal', 'confirmed', '[]', true);
    RAISE EXCEPTION 'Se esperaba rechazo por fecha límite.';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  BEGIN
    PERFORM public.submit_simple_guest_rsvp('local-rsvp-individual', 'Invitado principal', 'confirmed', '["Prueba acompañante"]', true);
    RAISE EXCEPTION 'Se esperaba rechazo del acompañante sin permiso.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  resolved := public.submit_simple_guest_rsvp('local-rsvp-prueba', 'Invitado principal', 'confirmed', '["Prueba acompañante"]', true);
  IF resolved #>> '{response,decision}' IS DISTINCT FROM 'confirmed' OR
     resolved #>> '{response,companions,0}' IS DISTINCT FROM 'Prueba acompañante' THEN
    RAISE EXCEPTION 'No llegó la respuesta afirmativa con su acompañante.';
  END IF;
  IF public.submit_simple_guest_rsvp('local-rsvp-prueba', 'Segundo envío', 'declined', '[]', true) IS DISTINCT FROM resolved OR
     public.get_simple_guest_rsvp('local-rsvp-prueba') IS DISTINCT FROM resolved THEN
    RAISE EXCEPTION 'Falló la idempotencia o la recuperación.';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000003403', true);
  PERFORM public.validate_and_grant_guest_access('local-rsvp-prueba', NULL);
  BEGIN
    PERFORM public.submit_simple_guest_rsvp('local-rsvp-prueba', 'Invitado adicional', 'confirmed', '[]', true);
    RAISE EXCEPTION 'Se esperaba rechazo por cupo lleno.';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  PERFORM public.submit_simple_guest_rsvp('local-rsvp-prueba', 'Invitado adicional', 'declined', '[]', true);
  BEGIN
    PERFORM public.get_client_celebration_portal('local-rsvp-prueba');
    RAISE EXCEPTION 'El invitado no debe poder abrir Mi celebración.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000003404', true);
  resolved := public.get_client_celebration_portal('local-rsvp-prueba');
  IF resolved #>> '{event,rsvp_mode}' IS DISTINCT FROM 'simple' OR
     resolved #>> '{rsvp_stats,confirmed_guests}' IS DISTINCT FROM '2' OR
     resolved #>> '{rsvp_stats,declined_guests}' IS DISTINCT FROM '1' OR
     NOT EXISTS (
       SELECT FROM jsonb_array_elements(resolved->'rsvp_guests') AS guest
       WHERE guest->>'role_in_group' = 'companion' AND guest->>'submitted_at' IS NOT NULL
     ) THEN
    RAISE EXCEPTION 'Mi celebración no recibió las tres personas y la fecha del acompañante.';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000003401', true);
  IF (SELECT count(*) FROM public.rsvp_responses WHERE event_id = '00000000-0000-4000-8000-000000003410') <> 2 OR
     (SELECT sum(confirmed_count) FROM public.rsvp_responses WHERE event_id = '00000000-0000-4000-8000-000000003410') <> 2 THEN
    RAISE EXCEPTION 'Studio no recibió las dos respuestas.';
  END IF;
  PERFORM public.admin_correct_simple_guest_rsvp(
    '00000000-0000-4000-8000-000000003410',
    (SELECT group_id FROM public.rsvp_responses
     WHERE event_id = '00000000-0000-4000-8000-000000003410' AND overall_status = 'confirmed'),
    'declined'
  );
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000003402', true);
  IF public.get_simple_guest_rsvp('local-rsvp-prueba') #>> '{response,decision}' IS DISTINCT FROM 'declined' THEN
    RAISE EXCEPTION 'El invitado no recibió el estado corregido desde Studio.';
  END IF;
END $$;

SELECT 'OK: acceso, asistencia, rechazo, acompañantes, fecha límite, cupo, idempotencia, Studio y Mi celebración' AS resultado;
ROLLBACK;

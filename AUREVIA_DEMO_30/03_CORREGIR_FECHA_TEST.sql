-- Corrige solo draft_config.eventDate y, si existe, published_config.eventDate.
-- Destino: aurevia-dev · qyjiqluwzhkyiwvfwepe. No publica ni altera otros datos.
-- La fecha proviene de events.event_date (timestamptz); NULL se conserva como NULL.
BEGIN;
SET LOCAL lock_timeout = '10s';

DO $fix$
DECLARE
  v_event public.events%ROWTYPE;
  v_iso text;
  v_date_json jsonb;
BEGIN
  SELECT * INTO STRICT v_event
  FROM public.events
  WHERE id='d30a0000-2026-4a30-8e30-000000000030'::uuid
    AND slug='valeria-alejandro-demo-30'
    AND is_test_data IS TRUE
  FOR UPDATE;

  IF jsonb_typeof(v_event.draft_config) IS DISTINCT FROM 'object'
     OR (v_event.published_config IS NOT NULL
         AND jsonb_typeof(v_event.published_config) IS DISTINCT FROM 'object') THEN
    RAISE EXCEPTION 'Configuración TEST no es un objeto JSON; no se modificó.';
  END IF;
  IF (SELECT count(*) FROM public.guests g WHERE g.event_id=v_event.id AND g.full_name LIKE 'Invitado TEST %') <> 30
     OR (SELECT count(*) FROM public.event_tables t WHERE t.event_id=v_event.id) <> 5
     OR v_event.enabled_modules->>'rsvp' <> 'true'
     OR v_event.enabled_modules->>'tables' <> 'true'
     OR v_event.enabled_modules->>'gallery' <> 'true'
     OR v_event.enabled_modules->>'guestbook' <> 'true'
     OR v_event.enabled_modules->>'games' <> 'true'
     OR v_event.enabled_modules->>'big_screen' <> 'true'
     OR NOT EXISTS (SELECT 1 FROM public.play_individual_events p WHERE p.event_id=v_event.id)
     OR NOT EXISTS (SELECT 1 FROM public.event_media_settings s WHERE s.event_id=v_event.id)
     OR NOT EXISTS (SELECT 1 FROM public.live_program_state l WHERE l.event_id=v_event.id) THEN
    RAISE EXCEPTION 'La integridad del demo TEST no coincide con 30 invitados, cinco mesas y módulos; no se modificó.';
  END IF;

  IF v_event.event_date IS NULL THEN
    v_iso := NULL;
    v_date_json := 'null'::jsonb;
  ELSE
    v_iso := to_char(v_event.event_date AT TIME ZONE 'UTC',
                     'YYYY-MM-DD"T"HH24:MI:SS.US') || '+00:00';
    v_date_json := to_jsonb(v_iso);
  END IF;

  RAISE NOTICE 'Fecha persistida: %, draft_config.eventDate actual: %, zona: %',
    v_event.event_date,v_event.draft_config->>'eventDate',v_event.timezone;

  UPDATE public.events
  SET draft_config=jsonb_set(draft_config,'{eventDate}',v_date_json,true),
      published_config=CASE WHEN published_config IS NULL THEN NULL
        ELSE jsonb_set(published_config,'{eventDate}',v_date_json,true) END,
      updated_at=clock_timestamp()
  WHERE id=v_event.id;

  IF (SELECT draft_config->>'eventDate' FROM public.events WHERE id=v_event.id)
       IS DISTINCT FROM v_iso THEN
    RAISE EXCEPTION 'La fecha normalizada no pasó la verificación; transacción cancelada.';
  END IF;
  IF v_event.published_config IS NOT NULL
     AND (SELECT published_config->>'eventDate' FROM public.events WHERE id=v_event.id)
        IS DISTINCT FROM v_iso THEN
    RAISE EXCEPTION 'published_config.eventDate no pasó la verificación; transacción cancelada.';
  END IF;
END;
$fix$;

COMMIT;

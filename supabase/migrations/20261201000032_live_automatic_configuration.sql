BEGIN;

DO $$
BEGIN
  IF to_regclass('public.live_program_state') IS NULL
     OR to_regclass('public.events') IS NULL
     OR NOT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'events' AND column_name = 'enabled_modules'
     ) THEN
    RAISE EXCEPTION 'Dependencias de Aurevia Live incompletas; no se instaló la configuración automática.';
  END IF;
END;
$$;

ALTER TABLE public.live_program_state
  ADD COLUMN IF NOT EXISTS automation_config JSONB NOT NULL DEFAULT
  '{"startsAt":null,"endsAt":null,"pace":"equilibrado","content":{"photos":true,"dedications":true,"qr":true,"playResults":true}}'::jsonb;

COMMENT ON COLUMN public.live_program_state.automation_config IS
  'Preferencias de presentación automática de Aurevia Live; solo el propietario del evento puede modificarlas por RLS existente.';

COMMIT;

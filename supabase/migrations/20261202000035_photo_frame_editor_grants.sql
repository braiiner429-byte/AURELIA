BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class
    WHERE oid = 'public.photo_frames'::regclass AND relrowsecurity
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'photo_frames' AND policyname = 'photo_frames_admin_all'
  ) THEN
    RAISE EXCEPTION 'Se requieren RLS y la política administrativa de la migración 018.';
  END IF;
END $$;

ALTER POLICY photo_frames_admin_all ON public.photo_frames TO authenticated
USING (
  (event_id IS NOT NULL AND public.is_event_owner(event_id))
  OR (event_id IS NULL AND is_reusable AND owner_user_id = auth.uid() AND public.is_superadmin())
)
WITH CHECK (
  (event_id IS NOT NULL AND public.is_event_owner(event_id))
  OR (event_id IS NULL AND is_reusable AND owner_user_id = auth.uid() AND public.is_superadmin())
);

ALTER POLICY photo_frames_guest_read ON public.photo_frames TO authenticated
USING (active AND event_id IS NOT NULL AND public.has_event_guest_access(event_id));

REVOKE ALL ON public.photo_frames FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON public.photo_frames TO authenticated;

COMMIT;

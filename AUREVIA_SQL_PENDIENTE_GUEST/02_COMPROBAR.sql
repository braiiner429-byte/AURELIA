-- Solo lectura: estructuras, RLS y privilegios efectivos de la migración 033.
SELECT to_regclass('public.simple_rsvp_identities') AS identity_table,
       to_regprocedure('public.get_simple_guest_rsvp(text)') AS read_rpc,
       to_regprocedure('public.submit_simple_guest_rsvp(text,text,text,jsonb,boolean)') AS submit_rpc,
       to_regprocedure('public.admin_correct_simple_guest_rsvp(uuid,uuid,text)') AS correction_rpc,
       (SELECT relrowsecurity FROM pg_class WHERE oid=to_regclass('public.simple_rsvp_identities')) AS rls_enabled,
       has_table_privilege('anon','public.simple_rsvp_identities','SELECT') AS anon_can_read_identity,
       has_table_privilege('authenticated','public.simple_rsvp_identities','SELECT') AS guest_can_read_identity,
       has_function_privilege('anon','public.submit_simple_guest_rsvp(text,text,text,jsonb,boolean)','EXECUTE') AS anon_can_submit,
       has_function_privilege('authenticated','public.submit_simple_guest_rsvp(text,text,text,jsonb,boolean)','EXECUTE') AS authenticated_can_submit;
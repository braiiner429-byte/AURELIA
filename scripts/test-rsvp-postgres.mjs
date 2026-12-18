import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pgBin = process.env.AUREVIA_TEST_PG_BIN ?? 'C:/Program Files/PostgreSQL/19/bin';
const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = await mkdtemp(join(tmpdir(), 'aurevia-pg-rsvp-'));
const data = join(fixture, 'data');
const log = join(fixture, 'postgres.log');
const listener = createServer();
await new Promise((resolve, reject) => listener.once('error', reject).listen(0, '127.0.0.1', resolve));
const port = String(listener.address().port);
await new Promise((resolve) => listener.close(resolve));

function run(tool, args, input) {
  const result = spawnSync(join(pgBin, `${tool}.exe`), args, {
    env: { ...process.env, PGCLIENTENCODING: 'UTF8', PGOPTIONS: '-c client_min_messages=warning' },
    input, stdio: [input ? 'pipe' : 'ignore', 'inherit', 'inherit'], windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Falló ${tool} con código ${result.status}. Registro local: ${log}`);
}

// Servidor desechable sin datos del usuario y ligado exclusivamente a loopback.
run('initdb', ['-D', data, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--no-locale', '--no-sync']);
run('pg_ctl', ['-D', data, '-l', log, '-o', `-h 127.0.0.1 -p ${port} -c wal_level=logical`, '-w', 'start']);
try {
  const psql = ['-X', '-h', '127.0.0.1', '-p', port, '-U', 'postgres', '-d', 'postgres', '-q', '-v', 'ON_ERROR_STOP=1'];
  run('psql', [...psql, '-f', join(root, 'supabase/tests/play_individual_progress.sql')]);
  // Contratos mínimos para ejecutar el SQL oficial sin acceder a Supabase.
  run('psql', psql, `
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE SCHEMA auth;
CREATE SCHEMA storage;
CREATE SCHEMA extensions;
CREATE EXTENSION pgcrypto WITH SCHEMA extensions;
CREATE PUBLICATION supabase_realtime;
CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb DEFAULT '{}', is_anonymous boolean DEFAULT false);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.role', true),'') $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated;
CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
CREATE TABLE storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text, name text, owner uuid);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$ SELECT string_to_array($1,'/') $$;
`);
  const dir = join(root, 'supabase/migrations');
  const migrations = (await readdir(dir)).filter((name) => {
    const number = Number(name.slice(8, 14));
    return name.endsWith('.sql') && number <= 34 && ![2, 4].includes(number);
  }).sort();
  for (const name of migrations) {
    if (name.startsWith('20261201000027_')) {
      run('psql', psql, `
        INSERT INTO auth.users(id, email, email_confirmed_at)
        VALUES ('00000000-0000-4000-8000-000000002701', 'bloqueo-play@example.test', now());
        SET request.jwt.claim.role = 'service_role';
        UPDATE public.profiles SET role = 'superadmin' WHERE id = '00000000-0000-4000-8000-000000002701';
      `);
      run('psql', [...psql, '-f', join(root, 'supabase/tests/play_configuration_lock_validation.sql')]);
    }
    console.log(name);
    run('psql', [...psql, '-f', join(dir, name)]);
  }
  run('psql', psql, `
    INSERT INTO public.events(id, owner_id, slug, title, status, published_config, is_test_data)
    VALUES ('00000000-0000-4000-8000-000000002702', '00000000-0000-4000-8000-000000002701',
      'play-ensayo', 'Ensayo local de premiación', 'published', '{}', true);
    INSERT INTO public.play_individual_events(event_id, enabled, starts_at, trivia, dilemma, secret_phrase)
    VALUES ('00000000-0000-4000-8000-000000002702', true, now() - interval '1 minute',
      (SELECT jsonb_agg(jsonb_build_object('prompt', 'Trivia ' || n, 'options', ARRAY['A','B','C','D'], 'correct', 1))
       FROM generate_series(1,10) n),
      (SELECT jsonb_agg(jsonb_build_object('prompt', 'Dilema ' || n, 'options', ARRAY['A','B'], 'correct', 1))
       FROM generate_series(1,5) n),
      'Gracias por acompañarnos hoy');
  `);
  for (const name of [
    'play_individual_invitation_access.sql',
    'play_individual_awards.sql',
    'play_test_content_seed.sql',
    'play_rehearsal_access.sql',
  ]) {
    run('psql', [...psql, '-f', join(root, 'supabase/tests', name)]);
  }
  run('psql', [...psql, '-f', join(root, 'supabase/tests/simple_rsvp_portal_local.sql')]);
  run('psql', psql, `DO $$ BEGIN
    IF has_table_privilege('authenticated', 'public.photo_frames', 'INSERT') THEN
      RAISE EXCEPTION 'El esquema previo ya tiene permiso directo de inserción.';
    END IF;
  END $$;`);
  run('psql', [...psql, '-f', join(dir, '20261202000035_photo_frame_editor_grants.sql')]);
  run('psql', [...psql, '-f', join(root, 'supabase/tests/photo_frame_editor_local.sql')]);
  run('psql', [...psql, '-f', join(dir, '20261202000036_official_commercial_prices.sql')]);
  run('psql', psql, `DO $$ BEGIN
    IF (SELECT count(*) FROM public.commercial_packages WHERE (code, price_cop) IN
      (('essential', 50000), ('memories', 80000), ('experience', 130000), ('signature', 349900))) <> 4 THEN
      RAISE EXCEPTION 'Los precios del catálogo comercial no coinciden.';
    END IF;
  END $$;`);
} finally {
  run('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop']);
}

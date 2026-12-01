import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { getSupabaseClient } from '@/lib/supabase';
import { individualPlayPath } from './playIndividualApi';

const question = z.object({ prompt: z.string(), options: z.array(z.string()), correct: z.number() });
const settingsSchema = z.object({
  enabled: z.boolean(), startsAt: z.string().nullable(), awardsAt: z.string().nullable(),
  prize: z.string().nullable(), clientEditing: z.boolean(), ready: z.boolean(), locked: z.boolean(),
  trivia: z.array(question).nullable(), dilemma: z.array(question).nullable(), phrase: z.string().nullable(),
  revision: z.number(),
});
const rehearsalSchema = z.object({ slug: z.string(), pin: z.string(), passes: z.array(z.string()) });
type Settings = z.infer<typeof settingsSchema>;
type Question = z.infer<typeof question>;
const field = 'block w-full rounded-xl border border-champagne/40 px-3 py-2 text-base';

export async function getPlaySettings(slug: string) {
  const { data, error } = await getSupabaseClient().rpc('play_individual_settings', { p_slug: slug });
  if (error) throw error;
  return data ? settingsSchema.parse(data) : null;
}

function localDate(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function PlayAdminSettings({ slug }: { slug: string }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [trial, setTrial] = useState<z.infer<typeof rehearsalSchema> | null>(null);
  useEffect(() => { void getPlaySettings(slug).then(setSettings).catch(() => setNotice('No se pudo cargar Aurevia Play.')); }, [slug]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings || busy) return;
    const form = new FormData(event.currentTarget);
    const start = String(form.get('start') ?? '');
    const award = String(form.get('award') ?? '');
    setBusy(true);
    setNotice('');
    try {
      const { error } = await getSupabaseClient().rpc('play_individual_configure', {
        p_slug: slug, p_enabled: form.has('enabled'), p_start: new Date(start || settings.startsAt || '').toISOString(),
        p_award: award ? new Date(award).toISOString() : settings.locked ? settings.awardsAt : null,
        p_prize: String(form.get('prize') ?? settings.prize ?? ''), p_client: form.has('client'),
      });
      if (error) throw error;
      setSettings(await getPlaySettings(slug));
      setNotice('Configuración guardada.');
    } catch { setNotice('No se pudo guardar. Revisa que la premiación sea posterior al inicio.'); }
    finally { setBusy(false); }
  }

  async function rehearsal(close: boolean) {
    setBusy(true);
    setNotice('');
    try {
      const client = getSupabaseClient();
      if (close && trial) {
        const { error } = await client.rpc('play_individual_simulate', { p_slug: trial.slug });
        if (error) throw error;
        setNotice('Premiación del ensayo comprobada en servidor. Consulta la pantalla.');
      } else {
        const { data, error } = await client.rpc('play_individual_rehearsal', { p_slug: slug });
        if (error) throw error;
        setTrial(rehearsalSchema.parse(data));
        setNotice('Ensayo disponible.');
      }
    } catch { setNotice('No se pudo iniciar o cerrar el ensayo. Verifica que los juegos estén completos.'); }
    finally { setBusy(false); }
  }

  if (!settings) return <p role="status">{notice || 'Cargando Aurevia Play…'}</p>;
  return <section className="space-y-5">
    <h2 className="font-serif text-3xl text-emeraldDeep">Aurevia Play Individual</h2>
    <form key={JSON.stringify(settings)} onSubmit={save} className="grid max-w-xl gap-3">
      <label><input name="enabled" type="checkbox" defaultChecked={settings.enabled} disabled={settings.locked} /> Activar Aurevia Play</label>
      <label>Inicio <input className={field} name="start" type="datetime-local" required
        disabled={settings.locked} defaultValue={localDate(settings.startsAt)} /></label>
      <label>Premiación opcional <input className={field} name="award" type="datetime-local"
        disabled={settings.locked} defaultValue={localDate(settings.awardsAt)} /></label>
      <label>Premio opcional <input className={field} name="prize" maxLength={120}
        disabled={settings.locked} defaultValue={settings.prize ?? ''} /></label>
      <label><input name="client" type="checkbox" defaultChecked={settings.clientEditing} disabled={settings.locked} /> Autorizar al cliente para personalizar los juegos</label>
      <Button type="submit" disabled={busy}>Guardar configuración</Button>
    </form>
    {!settings.ready && <p>Completa las preguntas y el mensaje para habilitar la partida.</p>}
    <div className="flex flex-wrap gap-2">
      <Button type="button" disabled={busy || !settings.ready} onClick={() => void rehearsal(false)}>{trial ? 'Reiniciar ensayo' : 'Crear ensayo'}</Button>
      <Link className="inline-flex items-center underline" to={`${individualPlayPath(slug)}/live`}>Pantalla automática</Link>
    </div>
    {trial && <div className="space-y-3 rounded-xl bg-ivory p-4">
      <p>PIN del ensayo <strong>{trial.pin}</strong></p>
      <div className="flex flex-wrap gap-3">
        {trial.passes.map((pass, index) => <Link key={pass} className="underline"
          to={`${individualPlayPath(trial.slug)}?t=${encodeURIComponent(pass)}`}>Invitación de ensayo {index + 1}</Link>)}
        <Link className="underline" to={`${individualPlayPath(trial.slug)}/live`}>Pantalla de ensayo</Link>
      </div>
      <Button type="button" disabled={busy} onClick={() => void rehearsal(true)}>Simular premiación</Button>
    </div>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export function PlayContentEditor({ slug, onSaved }: { slug: string; onSaved?: () => void }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [notice, setNotice] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { void getPlaySettings(slug).then(setSettings).catch(() => setNotice('No se pudieron cargar los juegos.')); }, [slug]);
  const ready = !!settings && [settings.trivia, settings.dilemma].every((list) => list?.every((item) =>
    item.prompt.trim().length >= 4 && item.options.every((option) => option.trim().length >= 2)
      && new Set(item.options.map((option) => option.trim().toLowerCase())).size === item.options.length))
    && (settings.phrase?.trim().split(/\s+/).length ?? 0) >= 2;

  useEffect(() => {
    if (!settings || !ready || !dirty || busy || failed || settings.locked) return;
    const timeout = window.setTimeout(() => {
      const draft = settings;
      setBusy(true);
      setNotice('Guardando…');
      void (async () => {
        try {
          const { error } = await getSupabaseClient().rpc('play_individual_save_settings', {
            p_slug: slug, p_trivia: draft.trivia, p_dilemma: draft.dilemma,
            p_phrase: draft.phrase ?? '', p_revision: draft.revision,
          });
          if (error) throw error;
          setSettings({ ...draft, revision: draft.revision + 1 });
          setDirty(false);
          setNotice('Cambios guardados.');
          onSaved?.();
        } catch {
          setFailed(true);
          setNotice('No se guardó. Recarga si otra persona editó los juegos o la partida ya comenzó.');
        } finally { setBusy(false); }
      })();
    }, 850);
    return () => window.clearTimeout(timeout);
  }, [settings, ready, dirty, busy, failed, slug, onSaved]);

  if (!settings?.trivia || !settings.dilemma) return notice ? <p role="status">{notice}</p> : null;
  const update = (key: 'trivia' | 'dilemma', i: number, item: Question) => {
    setDirty(true);
    setFailed(false);
    setSettings({ ...settings, [key]: settings[key]?.map((old, index) => index === i ? item : old) });
  };
  return <section className="space-y-4 rounded-xl bg-white p-4 text-emeraldDeep">
    <h2 className="font-serif text-2xl">Personaliza tus juegos</h2>
    <fieldset disabled={settings.locked || busy} className="space-y-4">
      {(['trivia', 'dilemma'] as const).map((key) => <details key={key} className="rounded-lg border border-champagne/40 p-3">
        <summary className="cursor-pointer font-semibold">{key === 'trivia' ? 'Trivia' : 'El gran dilema'}</summary>
        {settings[key]?.map((item, index) => <div key={index} className="mt-4 space-y-2">
          <label>Pregunta {index + 1}<input className={field} value={item.prompt} maxLength={300}
            onChange={(event) => update(key, index, { ...item, prompt: event.target.value })} /></label>
          <select className={field} aria-label={`Respuesta oficial de la pregunta ${index + 1}`} value={item.correct}
            onChange={(event) => update(key, index, { ...item, correct: Number(event.target.value) })}>
            {item.options.map((option, i) => <option value={i + 1} key={i}>{`Correcta: ${option || i + 1}`}</option>)}
          </select>
          {item.options.map((option, i) => <label key={i}>Opción {i + 1}<input className={field} value={option} maxLength={200}
            onChange={(event) => update(key, index, { ...item, options: item.options.map((text, j) => i === j ? event.target.value : text) })} /></label>)}
        </div>)}
      </details>)}
      <label>Mensaje secreto<textarea className={field} value={settings.phrase ?? ''} maxLength={160} rows={3}
        onChange={(event) => { setSettings({ ...settings, phrase: event.target.value }); setDirty(true); setFailed(false); }} /></label>
    </fieldset>
    <p role="status">{settings.locked ? 'Los juegos ya comenzaron y la edición está cerrada.'
      : dirty && !ready ? 'Completa todas las opciones y el mensaje para guardar.' : notice || 'Los cambios completos se guardan automáticamente.'}</p>
  </section>;
}

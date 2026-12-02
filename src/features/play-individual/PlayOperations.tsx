import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, MonitorPlay, Sparkles } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { getSupabaseClient } from '@/lib/supabase';
import { individualPlayPath } from './playIndividualApi';
import { PLAY_TEST_DILEMMAS, PLAY_TEST_SECRET_PHRASE, PLAY_TEST_TRIVIA } from './playTestContent.mjs';

const question = z.object({ prompt: z.string(), options: z.array(z.string()), correct: z.number() });
const settingsSchema = z.object({
  enabled: z.boolean(), startsAt: z.string().nullable(), awardsAt: z.string().nullable(),
  prize: z.string().nullable(), clientEditing: z.boolean(), ready: z.boolean(), locked: z.boolean(),
  trivia: z.array(question).nullable(), dilemma: z.array(question).nullable(), phrase: z.string().nullable(),
  revision: z.number(),
});
const rehearsalSchema = z.object({ slug: z.string(), passes: z.array(z.string()) });
type Settings = z.infer<typeof settingsSchema>;
type Question = z.infer<typeof question>;
const field = 'mt-1.5 block w-full rounded-xl border border-champagne/40 bg-white px-3.5 py-2.5 text-sm text-emeraldDeep transition focus:border-champagne focus:outline-none';

function hasCustomPlayContent(settings: Settings) {
  const customQuestions = (items: Question[] | null, prefix: string, options: string[]) =>
    items?.some((item, index) => item.prompt !== `${prefix} ${index + 1}`
      || item.correct !== 1
      || item.options.some((option, optionIndex) => option !== options[optionIndex])) ?? false;
  return settings.ready
    || Boolean(settings.phrase?.trim())
    || customQuestions(settings.trivia, 'Pregunta', ['A', 'B', 'C', 'D'])
    || customQuestions(settings.dilemma, 'Dilema', ['A', 'B']);
}

function playErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object') {
    const detail = error as { code?: unknown; message?: unknown };
    if (typeof detail.message === 'string') {
      return `${typeof detail.code === 'string' ? `[${detail.code}] ` : ''}${detail.message}`;
    }
  }
  return fallback;
}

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

export function PlayAdminSettings({ slug, isTestEvent = false }: { slug: string; isTestEvent?: boolean }) {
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

  async function loadTestContent() {
    if (!isTestEvent || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const current = await getPlaySettings(slug);
      if (!current || !current.startsAt) {
        throw new Error('Guarda primero una fecha de inicio en la configuración de Aurevia Play.');
      }
      if (current.locked) {
        throw new Error('La configuración ya está bloqueada porque la partida inició.');
      }
      if (hasCustomPlayContent(current) && !window.confirm(
        'Este evento ya tiene preguntas o un mensaje personalizado. ¿Quieres reemplazarlos por el contenido de prueba?',
      )) return;

      const { error } = await getSupabaseClient().rpc('play_individual_save_settings', {
        p_slug: slug,
        p_trivia: PLAY_TEST_TRIVIA,
        p_dilemma: PLAY_TEST_DILEMMAS,
        p_phrase: PLAY_TEST_SECRET_PHRASE,
        p_revision: current.revision,
      });
      if (error) throw error;
      setSettings(await getPlaySettings(slug));
      setNotice('Contenido de prueba cargado. Los cuatro desafíos fotográficos predeterminados ya están incluidos.');
    } catch (error) {
      setNotice(playErrorMessage(error, 'No se pudo cargar el contenido de prueba.'));
    } finally {
      setBusy(false);
    }
  }

  if (!settings) return <p role="status" className="text-sm text-graphite-muted">{notice || 'Cargando Aurevia Play…'}</p>;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-dark">Experiencia interactiva</p>
          <h2 className="font-serif text-3xl text-emeraldDeep">Aurevia Play Individual</h2>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${settings.ready ? 'bg-emeraldDeep/10 text-emeraldDeep' : 'bg-sand text-graphite'}`}>
          {settings.locked ? <Lock size={13} aria-hidden="true" /> : <CheckCircle2 size={13} aria-hidden="true" />}
          {settings.locked ? 'Iniciado (bloqueado)' : settings.ready ? 'Contenido listo' : 'Pendiente de contenido'}
        </span>
      </div>

      <form key={JSON.stringify(settings)} onSubmit={save} className="space-y-4 rounded-2xl border border-champagne/30 bg-ivory/60 p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-3 rounded-xl border border-champagne/25 bg-white px-4 py-3 text-sm font-medium text-emeraldDeep">
            <input name="enabled" type="checkbox" defaultChecked={settings.enabled} disabled={settings.locked} className="h-4 w-4 accent-emeraldDeep" />
            Activar Aurevia Play
          </label>
          <label className="flex items-center gap-3 rounded-xl border border-champagne/25 bg-white px-4 py-3 text-sm font-medium text-emeraldDeep">
            <input name="client" type="checkbox" defaultChecked={settings.clientEditing} disabled={settings.locked} className="h-4 w-4 accent-emeraldDeep" />
            Autorizar edición del cliente
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold uppercase tracking-[0.14em] text-graphite-muted">
            Inicio
            <input className={field} name="start" type="datetime-local" required disabled={settings.locked} defaultValue={localDate(settings.startsAt)} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.14em] text-graphite-muted">
            Premiación opcional
            <input className={field} name="award" type="datetime-local" disabled={settings.locked} defaultValue={localDate(settings.awardsAt)} />
          </label>
        </div>

        <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-graphite-muted">
          Premio opcional
          <input className={field} name="prize" maxLength={120} placeholder="Ej. Cena para dos o detalle especial" disabled={settings.locked} defaultValue={settings.prize ?? ''} />
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit" disabled={busy}>Guardar configuración</Button>
          {isTestEvent && (
            <Button type="button" variant="outline" disabled={busy || settings.locked || !settings.startsAt} onClick={() => void loadTestContent()}>
              Cargar contenido de prueba
            </Button>
          )}
          <Button type="button" variant="outline" disabled={busy || !settings.ready} onClick={() => void rehearsal(false)}>
            {trial ? 'Reiniciar ensayo' : 'Crear ensayo'}
          </Button>
          <Link
            className="inline-flex items-center gap-1.5 rounded-full border border-champagne/50 px-4 py-2 text-sm font-medium text-emeraldDeep transition hover:bg-sand/50"
            to={`${individualPlayPath(slug)}/live`}
          >
            <MonitorPlay size={15} aria-hidden="true" /> Pantalla automática
          </Link>
        </div>
      </form>

      {!settings.ready && (
        <p className="rounded-xl border border-champagne/40 bg-sand/40 px-4 py-3 text-sm text-emeraldDeep">
          Completa las preguntas y el mensaje secreto para habilitar la partida y el ensayo.
        </p>
      )}

      {trial && (
        <div className="space-y-4 rounded-2xl border border-champagne/40 bg-ivory p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-serif text-xl text-emeraldDeep">Entorno de ensayo activo</p>
            <span className="rounded-full bg-emeraldDeep px-3.5 py-1 text-xs font-semibold text-white">
              Acceso temporal · 4 horas
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {trial.passes.map((pass, index) => (
              <Link
                key={pass}
                className="rounded-full border border-champagne/50 bg-white px-4 py-2 text-xs font-semibold text-emeraldDeep transition hover:border-champagne"
                to={`${individualPlayPath(trial.slug)}?play_pass=${encodeURIComponent(pass)}`}
              >
                Invitación de ensayo {index + 1}
              </Link>
            ))}
            <Link
              className="rounded-full border border-emeraldDeep/30 bg-emeraldDeep/5 px-4 py-2 text-xs font-semibold text-emeraldDeep transition hover:bg-emeraldDeep/10"
              to={`${individualPlayPath(trial.slug)}/live?play_pass=${encodeURIComponent(trial.passes[0] ?? '')}`}
            >
              Pantalla de ensayo
            </Link>
          </div>
          <Button type="button" disabled={busy} onClick={() => void rehearsal(true)}>Simular premiación</Button>
        </div>
      )}

      {notice && <p role="status" className="text-sm font-medium text-emeraldDeep">{notice}</p>}
    </section>
  );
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

  if (!settings?.trivia || !settings.dilemma) return notice ? <p role="status" className="text-sm">{notice}</p> : null;
  const update = (key: 'trivia' | 'dilemma', i: number, item: Question) => {
    setDirty(true);
    setFailed(false);
    setSettings({ ...settings, [key]: settings[key]?.map((old, index) => index === i ? item : old) });
  };

  return (
    <section className="space-y-5 rounded-3xl border border-champagne/35 bg-ivory/75 p-5 text-emeraldDeep shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne-dark">
            <Sparkles size={13} aria-hidden="true" /> Contenido de Aurevia Play
          </span>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl">Personaliza tus juegos</h2>
        </div>
        <p role="status" className="rounded-full border border-champagne/40 bg-white px-3.5 py-1.5 text-xs font-medium text-emeraldDeep">
          {settings.locked
            ? 'Los juegos ya comenzaron y la edición está cerrada.'
            : dirty && !ready
              ? 'Completa todas las opciones y el mensaje para guardar.'
              : notice || 'Guardado automático activo'}
        </p>
      </div>

      <fieldset disabled={settings.locked || busy} className="space-y-4">
        {(['trivia', 'dilemma'] as const).map((key) => (
          <details key={key} className="group rounded-2xl border border-champagne/35 bg-white p-4 sm:p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between font-serif text-xl font-semibold text-emeraldDeep">
              <span>{key === 'trivia' ? '¿Cuánto me conoces? (Trivia)' : 'El gran dilema'}</span>
              <span className="text-xs font-sans font-medium uppercase tracking-[0.16em] text-champagne-dark">
                {settings[key]?.length ?? 0} preguntas
              </span>
            </summary>
            <div className="mt-4 space-y-5 border-t border-champagne/20 pt-4">
              {settings[key]?.map((item, index) => (
                <div key={index} className="space-y-3 rounded-xl border border-sand bg-ivory/40 p-4">
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-graphite-muted">
                    Pregunta {index + 1}
                    <input
                      className={field}
                      value={item.prompt}
                      maxLength={300}
                      onChange={(event) => update(key, index, { ...item, prompt: event.target.value })}
                    />
                  </label>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-graphite-muted">
                    Respuesta oficial
                    <select
                      className={field}
                      aria-label={`Respuesta oficial de la pregunta ${index + 1}`}
                      value={item.correct}
                      onChange={(event) => update(key, index, { ...item, correct: Number(event.target.value) })}
                    >
                      {item.options.map((option, i) => (
                        <option value={i + 1} key={i}>{`Correcta: ${option || i + 1}`}</option>
                      ))}
                    </select>
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {item.options.map((option, i) => (
                      <label key={i} className="block text-xs font-medium text-graphite-muted">
                        Opción {i + 1}
                        <input
                          className={field}
                          value={option}
                          maxLength={200}
                          onChange={(event) => update(key, index, {
                            ...item,
                            options: item.options.map((text, j) => i === j ? event.target.value : text),
                          })}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </details>
        ))}

        <div className="rounded-2xl border border-champagne/35 bg-white p-4 sm:p-5">
          <label className="block font-serif text-xl font-semibold text-emeraldDeep">
            El mensaje secreto
            <span className="mt-0.5 block font-sans text-xs font-normal text-graphite-muted">
              Frase de agradecimiento que tus invitados ordenarán al final de la experiencia.
            </span>
            <textarea
              className={field}
              value={settings.phrase ?? ''}
              maxLength={160}
              rows={3}
              onChange={(event) => {
                setSettings({ ...settings, phrase: event.target.value });
                setDirty(true);
                setFailed(false);
              }}
            />
          </label>
        </div>
      </fieldset>
    </section>
  );
}

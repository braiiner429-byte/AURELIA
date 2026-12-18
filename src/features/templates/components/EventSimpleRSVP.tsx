import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CalendarCheck, Check, Heart, Plus, Sparkles, Trash2 } from 'lucide-react';
import { saveDemoRsvp, useDemoRsvp } from '@/features/demo/demoRsvp';
import { AureviaDiamond } from '@/components/brand';
import { getSimpleGuestRsvp, submitSimpleGuestRsvp, type SimpleGuestRsvp } from '@/features/guests/api/guestsApi';
import type { InvitationConfig } from '@/types/template.types';

const inputClass = 'min-h-12 rounded-xl border border-[#D9C8B3] bg-white px-3.5 text-base';

function rsvpError(error: unknown, demo: boolean) {
  const detail = error && typeof error === 'object' ? error as { code?: string; message?: string } : {};
  if (demo) return 'El navegador no pudo guardar la simulación. Verifica que permita almacenamiento local.';
  if (detail.code === 'PGRST202' || detail.code === '42883') return 'Las confirmaciones sencillas aún no están habilitadas en el servidor de esta invitación.';
  if (detail.code === 'RSVP_SESSION' && detail.message) return detail.message;
  if (detail.code && ['42501', '22023', '23514', '55000'].includes(detail.code) && detail.message) return detail.message;
  return 'No pudimos consultar o guardar tu respuesta. Intenta de nuevo.';
}

export function EventSimpleRSVP({ config, slug, preview, demo, demoScope }: {
  config: InvitationConfig;
  slug?: string;
  preview?: boolean;
  demo?: boolean;
  demoScope?: string;
}) {
  const scope = demo ? demoScope ?? `template:${slug ?? ''}:${config.templateId}` : undefined;
  const demoAnswer = useDemoRsvp(scope);
  const [remote, setRemote] = useState<SimpleGuestRsvp | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState('');
  const [decision, setDecision] = useState<'confirmed' | 'declined'>('confirmed');
  const [companions, setCompanions] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reveal, setReveal] = useState<'idle' | 'handoff' | 'card'>('idle');
  const [error, setError] = useState<string | null>(null);
  const submission = useRef(false);
  const saved = scope ? demoAnswer : remote?.response;
  const canAddCompanions = Boolean(config.guestRsvp?.allowCompanions);
  const handoff = reveal === 'handoff';

  useEffect(() => {
    if (preview || demo || !slug) return;
    let active = true;
    void getSimpleGuestRsvp(slug).then(
      (value) => { if (active) setRemote(value); },
      (reason: unknown) => { if (active) setLoadError(rsvpError(reason, false)); },
    );
    return () => { active = false; };
  }, [slug, preview, demo, attempt]);

  useEffect(() => {
    if (!handoff) return;
    const timeout = window.setTimeout(() => setReveal('card'), 400);
    return () => window.clearTimeout(timeout);
  }, [handoff]);

  useEffect(() => {
    if (!scope || demoAnswer) return;
    setName('');
    setCompanions([]);
    setConsent(false);
    setDecision('confirmed');
    setReveal('idle');
    setError(null);
  }, [scope, demoAnswer]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview || saved || submission.current || (!scope && (!slug || !remote || remote.deadline_passed))) return;
    setError(null);
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const guestNames = decision === 'confirmed' && canAddCompanions ? companions.map((value) => value.trim().replace(/\s+/g, ' ')) : [];
    if (cleanName.length < 2) return setError('Escribe tu nombre completo.');
    if (guestNames.some((value) => value.length < 2)) return setError('Completa el nombre de cada acompañante.');
    const uniqueNames = new Set([cleanName, ...guestNames].map((value) => value.toLocaleLowerCase('es-CO')));
    if (uniqueNames.size !== 1 + guestNames.length) return setError('Escribe un nombre diferente para cada persona.');
    if (!consent) return setError('Autoriza el tratamiento de datos para confirmar.');

    submission.current = true;
    setSubmitting(true);
    const input = { name: cleanName, decision, companions: guestNames, dataConsent: consent };
    try {
      let response: SimpleGuestRsvp['response'];
      if (scope) {
        response = saveDemoRsvp(scope, input);
      } else if (slug) {
        const value = await submitSimpleGuestRsvp({ slug, ...input });
        response = value.response;
        setRemote(value);
      } else {
        return;
      }
      const shouldMorph = response?.decision === 'confirmed' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setReveal(shouldMorph ? 'handoff' : 'card');
    } catch (reason) {
      setError(rsvpError(reason, Boolean(scope)));
    } finally {
      submission.current = false;
      setSubmitting(false);
    }
  }

  const confirmed = saved?.decision === 'confirmed';
  const count = saved ? 1 + saved.companions.length : 0;

  return (
    <section id="aurevia-rsvp-section" aria-label="Confirmación de asistencia" className="mx-auto my-4 w-[calc(100%-2rem)] max-w-lg scroll-mt-32 rounded-3xl border border-[#E5D8C5] bg-[#FFFDFA] p-5 text-[#342D27] shadow-sm sm:p-7">
      {demo && <p className="mb-3 text-center text-xs text-[#68574A]">Simulación · Los datos quedan en este navegador</p>}
      {saved && !handoff ? (
        <div role="status" className={`rsvp-result rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] p-6 text-center ${reveal === 'card' ? confirmed ? 'rsvp-confirmed' : 'rsvp-declined' : ''}`}>
          {confirmed && <div aria-hidden="true" className="rsvp-seal relative mx-auto mb-4 grid h-20 w-20 place-content-center gap-0.5 rounded-full border border-[#B99A65] bg-[#EDE2D2] font-serif text-[#68574A]">
            <span>{config.monogram || 'A'}</span>
            <svg viewBox="0 0 24 24" className="mx-auto h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path pathLength="1" d="m5 12 4 4L19 6" /></svg>
            <Sparkles className="rsvp-glint absolute -right-4 top-0 h-5 w-5 text-[#B99A65]" />
          </div>}
          <div className="rsvp-message">
            <h2 className="font-serif text-2xl font-semibold">{confirmed ? '¡Qué alegría contar contigo!' : 'Gracias por hacérnoslo saber'}</h2>
            {confirmed && <p className="mt-2 text-sm">Tu asistencia ha sido confirmada</p>}
            <p className="mt-2 text-sm font-semibold">{saved.name}{confirmed && ` · ${count} ${count === 1 ? 'persona confirmada' : 'personas confirmadas'}`}</p>
            {confirmed && saved.companions.length > 0 && <p className="mt-1 text-sm text-[#68574A]">Acompañantes: {saved.companions.join(', ')}</p>}
            {confirmed && config.guestRsvp?.thankYouMessage && <p className="mt-2 text-sm text-[#68574A]">{remote?.thank_you_message || config.guestRsvp.thankYouMessage}</p>}
            <div className="mt-4 flex justify-center">
              <AureviaDiamond behavior={confirmed ? 'confirm' : 'static'} size={16} withLines triggerKey={saved.name} />
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="text-center">
            <CalendarCheck aria-hidden="true" className="mx-auto mb-2 h-6 w-6 text-[#876637]" />
            <h2 className="text-3xl font-semibold" style={{ fontFamily: `var(--ev-font-heading, "${config.theme.fontHeading}", Georgia, serif)` }}>¿Nos acompañas?</h2>
            <p className="mt-2 text-sm text-[#68574A]">Queremos compartir este momento especial contigo.</p>
          </div>
          {loadError ? (
            <div role="alert" className="mt-5 space-y-2 text-center text-sm">
              <p>{loadError}</p>
              <button type="button" className="min-h-11 font-semibold underline" onClick={() => { setLoadError(null); setAttempt((value) => value + 1); }}>Volver a consultar</button>
            </div>
          ) : !demo && !preview && !remote ? (
            <p role="status" className="mt-5 text-center text-sm">Consultando tu confirmación…</p>
          ) : remote?.deadline_passed && !handoff ? (
            <p className="mt-5 text-center text-sm">El plazo para confirmar ya cerró.</p>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <label className="block text-sm font-medium">Nombre completo
                <input required minLength={2} maxLength={140} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={`${inputClass} mt-1 block w-full`} />
              </label>
              <div role="group" aria-label="¿Asistirás?" className="grid grid-cols-2 gap-2">
                {([{ value: 'confirmed', text: 'Sí, asistiré' }, { value: 'declined', text: 'No podré asistir' }] as const).map(({ value, text }) => (
                  <button key={value} type="button" aria-pressed={decision === value} onClick={() => setDecision(value)} className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-[#D9C8B3] bg-[#FAF7F2] p-2 text-sm font-semibold motion-safe:transition-colors aria-pressed:border-[#B99A65] aria-pressed:bg-[#EDE2D2]">
                    {value === 'confirmed' && <Heart aria-hidden="true" size={16} />}
                    {text}
                  </button>
                ))}
              </div>
              {decision === 'confirmed' && canAddCompanions && <div className="space-y-2">
                {companions.map((value, index) => <div key={index} className="flex gap-2">
                  <input required minLength={2} maxLength={140} aria-label={`Nombre del acompañante ${index + 1}`} placeholder="Nombre del acompañante" value={value} onChange={(event) => setCompanions((rows) => rows.map((row, i) => i === index ? event.target.value : row))} className={`${inputClass} min-w-0 flex-1`} />
                  <button type="button" onClick={() => setCompanions((rows) => rows.filter((_, i) => i !== index))} aria-label={`Quitar acompañante ${index + 1}`} className="rounded-xl border border-[#D9C8B3] px-3"><Trash2 size={16} /></button>
                </div>)}
                {companions.length < 8 && <button type="button" onClick={() => setCompanions((rows) => [...rows, ''])} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[#D9C8B3] px-3 text-xs font-semibold"><Plus size={14} /> Añadir acompañante</button>}
              </div>}
              <label className="flex items-start gap-2 text-xs leading-5 text-[#68574A]">
                <input required type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[#68574A]" />
                Autorizo el tratamiento de estos datos para organizar la asistencia a esta celebración.
              </label>
              {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
              <button disabled={preview || submitting || handoff} className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#B99A65] px-4 py-3 text-sm font-bold text-[#342D27] motion-safe:transition-colors active:scale-[0.98] ${handoff ? 'rsvp-accepted-button' : 'disabled:opacity-70'}`}>
                {handoff ? <><Check size={18} aria-hidden="true" /> Asistencia confirmada</> : preview ? 'Vista previa' : submitting ? 'Guardando…' : 'Confirmar asistencia'}
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}

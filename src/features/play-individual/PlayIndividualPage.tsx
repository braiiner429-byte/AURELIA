import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Brain, Camera, Check, Clock3, Lock, Mail, QrCode, Scale, Sparkles, Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  resolveSignedUrlsForPaths, validateGuestEventAccess, type GuestEventPayload,
} from '@/features/events/api/eventsApi';
import { SignatureQrCode } from '@/features/play-v2/components/SignaturePrimitives';
import { getPlaySupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { usePageSeo } from '@/lib/seo';
import { resolveInvitationConfig, type InvitationConfig } from '@/types/template.types';
import { PlayInvitationTheme } from './PlayInvitationTheme';
import { PlayMoments, PlaySecret } from './PlayFinalGames';
import { usePlayParticipationUrl } from './usePlayParticipationUrl';
import {
  consumePlayAccessHandoff, createPlayAccessHandoff, joinPlay, readPlayProgress, readPlaySummary,
  savePlayAnswer, validatePlayRehearsalPass, type PlayProgress, type PlaySummary,
} from './playIndividualApi';
import { useInvitationPlayStatus } from './useInvitationPlayStatus';

const experiences = ['¿Cuánto me conoces?', 'El gran dilema', 'Cuatro momentos', 'El mensaje secreto'];
const questionTotals = [10, 5];
const gameIcons = [Brain, Scale, Camera, Mail];
const optionLetters = ['A', 'B', 'C', 'D', 'E', 'F'];

export function PlayIndividualPage() {
  const { eventSlug } = useParams();
  usePageSeo({ title: 'Aurevia Play', noindex: true });
  return eventSlug ? <PlayForEvent key={eventSlug} slug={eventSlug} /> : null;
}

function PlayForEvent({ slug }: { slug: string }) {
  const [participantAuthId, setParticipantAuthId] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [accessRequest, setAccessRequest] = useState({ pin: '' });
  const [payload, setPayload] = useState<GuestEventPayload | null>(null);
  const [invitation, setInvitation] = useState<InvitationConfig>();
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [snapshot, setSnapshot] = useState<{ userId: string; state: PlayProgress } | null>(null);
  const progress = snapshot && snapshot.userId === participantAuthId ? snapshot.state : null;
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [search] = useSearchParams();
  const invitationToken = search.get('t');
  const playAccessToken = search.get('play_access');
  const rehearsalPass = search.get('play_pass');
  const baseParticipationUrl = usePlayParticipationUrl(slug);
  const participationUrl = rehearsalPass
    ? `${baseParticipationUrl}?play_pass=${encodeURIComponent(rehearsalPass)}`
    : baseParticipationUrl;
  const playClient = getPlaySupabaseClient();
  const playStatus = useInvitationPlayStatus(payload?.access_granted ? payload.event_id : null, true, playClient);
  const available = playStatus?.state === 'available' || playStatus?.state === 'finished';
  const acceptingNewPlayers = playStatus?.state === 'available';
  const [award, setAward] = useState<PlaySummary | null>(null);
  const [claimNotice, setClaimNotice] = useState('');
  const inFlight = useRef(false);
  const currentIdentity = useRef<string | null>(null);

  useEffect(() => {
    if (!payload?.access_granted || !available || !participantAuthId) return;
    let current = true;
    const refresh = () => void readPlaySummary(payload.event_id).then((state) => {
      if (current) setAward(state);
    }).catch(() => undefined);
    refresh();
    const timer = window.setInterval(refresh, 25_000);
    return () => { current = false; window.clearInterval(timer); };
  }, [payload, available, participantAuthId]);

  useEffect(() => {
    if (!available || !isSupabaseConfigured) return;
    let current = true;
    const client = getPlaySupabaseClient();
    const syncIdentity = (session: { user: { id: string } } | null) => {
      const id = session?.user.id ?? null;
      currentIdentity.current = id;
      setParticipantAuthId(id);
    };
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => syncIdentity(session));
    void client.auth.getSession().then(({ data }) => { if (current) syncIdentity(data.session); });
    return () => { current = false; subscription.unsubscribe(); };
  }, [available]);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    setSnapshot(null);

    async function load() {
      try {
        const client = playClient;
        let event = await validateGuestEventAccess(slug, accessRequest.pin || undefined, client);
        if (!accessRequest.pin && playAccessToken) {
          const transferred = await consumePlayAccessHandoff(slug, playAccessToken, client);
          if (transferred) event = await validateGuestEventAccess(slug, undefined, client);
        } else if (!accessRequest.pin && rehearsalPass) {
          const authorized = await validatePlayRehearsalPass(slug, rehearsalPass, client);
          if (authorized) event = await validateGuestEventAccess(slug, undefined, client);
        }
        if (!current) return;
        setPayload(event);
        if (!event?.access_granted) return;
        const config = resolveInvitationConfig(event, event.published_config);
        setInvitation(config);
        void resolveSignedUrlsForPaths([config.heroPhotoPath, config.logoPath], client).then((urls) => {
          if (current) setSignedUrls(urls);
        }).catch(() => undefined);
      } catch {
        if (current) setError(accessRequest.pin ? 'No pudimos validar el PIN. Verifícalo e inténtalo de nuevo.'
          : 'No pudimos abrir Aurevia Play. Inténtalo de nuevo.');
      } finally {
        if (current) setLoading(false);
      }
    }

    void load();
    return () => { current = false; };
  }, [slug, accessRequest]);

  useEffect(() => {
    if (!available || !payload?.access_granted || !participantAuthId) {
      setSnapshot(null);
      return;
    }
    let current = true;
    void readPlayProgress(payload.event_id).then((state) => {
      if (current && currentIdentity.current === participantAuthId) setSnapshot({ userId: participantAuthId, state });
    }).catch(() => undefined);
    return () => { current = false; };
  }, [available, payload?.event_id, payload?.access_granted, participantAuthId]);

  function submitPin(event: FormEvent) {
    event.preventDefault();
    setAccessRequest({ pin: pin.trim() });
  }

  async function identify(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current || !payload || !acceptingNewPlayers) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      const client = getPlaySupabaseClient();
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;
      let userId = sessionData.session?.user.id;
      if (!userId) {
        const { data, error: authError } = await client.auth.signInAnonymously();
        if (authError || !data.user) throw authError ?? new Error('No se pudo crear la sesión de participación.');
        userId = data.user.id;
      }
      currentIdentity.current = userId;
      setParticipantAuthId(userId);
      const state = await joinPlay(payload.event_id, name);
      if (currentIdentity.current === userId) setSnapshot({ userId, state });
    } catch {
      setError('No pudimos iniciar tu partida. Revisa el nombre e inténtalo de nuevo.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function answer(question: number, choice: number) {
    if (inFlight.current || !participantAuthId || !payload || progress?.status !== 'open' || progress.game > 2) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      const state = await savePlayAnswer(payload.event_id, progress.game, question, choice);
      if (currentIdentity.current === participantAuthId) setSnapshot({ userId: participantAuthId, state });
    } catch {
      try {
        const latest = await readPlayProgress(payload.event_id);
        if (currentIdentity.current !== participantAuthId) return;
        setSnapshot({ userId: participantAuthId, state: latest });
        if (!('answers' in latest && latest.answers.some((item) => item.game === progress.game
          && item.question === question))) {
          setError('La respuesta no se guardó. Puedes intentarlo de nuevo.');
        }
      } catch {
        if (currentIdentity.current === participantAuthId) {
          setError('No pudimos confirmar el guardado. Vuelve a cargar el progreso.');
        }
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function switchParticipant() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      const { error: authError } = await getPlaySupabaseClient().auth.signOut({ scope: 'local' });
      if (authError) throw authError;
      setPin('');
      setAccessRequest({ pin: '' });
      setName('');
      setClaimNotice('');
    } catch {
      setError('No pudimos cerrar tu sesión de Play. Inténtalo de nuevo.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function claimPrize() {
    const claimToken = invitationToken || rehearsalPass;
    if (!payload || !claimToken || busy) return;
    setBusy(true);
    try {
      const { error: claimError } = await getPlaySupabaseClient().rpc('play_individual_claim_prize', {
        p_event_id: payload.event_id, p_token: claimToken,
      });
      if (claimError) throw claimError;
      setClaimNotice('Inscripción guardada. Completa los cuatro juegos antes del cierre.');
    } catch { setClaimNotice('No se pudo inscribir esta partida. La invitación puede estar usada o la premiación cerrada.'); }
    finally { setBusy(false); }
  }

  async function returnToInvitation(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (rehearsalPass) {
      window.location.assign(`/e/${encodeURIComponent(slug)}?play_pass=${encodeURIComponent(rehearsalPass)}`);
      return;
    }
    if (payload?.access_granted) {
      try {
        const handoff = await createPlayAccessHandoff(payload.event_id, playClient);
        const query = new URLSearchParams({ play_access: handoff });
        if (invitationToken) query.set('t', invitationToken);
        window.location.assign(`/e/${encodeURIComponent(slug)}?${query.toString()}`);
        return;
      } catch { /* El enlace de invitación conserva su validación normal. */ }
    }
    window.location.assign(`/e/${encodeURIComponent(slug)}`);
  }

  const active = progress && 'game' in progress ? progress : null;
  const unanswered = active?.questions.find((question) => !active.answers.some(
    (item) => item.game === active.game && item.question === question.question,
  ));
  const retry = () => setAccessRequest({ pin: accessRequest.pin });

  if (!loading && payload?.access_granted && playStatus === null) {
    const query = search.toString();
    return <Navigate to={`/e/${encodeURIComponent(slug)}${query ? `?${query}` : ''}`} replace />;
  }
  const activeTotal = active && active.game <= 2 ? questionTotals[active.game - 1] : 0;
  const activePct = activeTotal && unanswered ? Math.round(((unanswered.question - 1) / activeTotal) * 100) : 0;

  return (
    <PlayInvitationTheme config={invitation} signedUrls={signedUrls}>
      <nav className="flex flex-wrap items-center justify-between gap-2 px-1" aria-label="Aurevia Play">
        <Link
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium opacity-85 transition hover:opacity-100"
          to={`/e/${encodeURIComponent(slug)}`}
          onClick={(event) => void returnToInvitation(event)}
        >
          <ArrowLeft size={16} aria-hidden="true" /> Volver a la invitación
        </Link>
        {active && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm('Tu partida se guarda en este navegador. Si cambias de participante, perderás el acceso a esta sesión.')) {
                void switchParticipant();
              }
            }}
            className="min-h-11 text-xs uppercase tracking-[0.16em] opacity-75 underline decoration-current/40 underline-offset-4 transition hover:opacity-100 disabled:opacity-50"
          >
            Cambiar de participante
          </button>
        )}
      </nav>

      {error && (
        <p role="alert" className="rounded-2xl border border-red-300/60 bg-red-50/90 px-4 py-3 text-sm text-red-900">
          {error}
        </p>
      )}

      {loading ? (
        <div role="status" className="play-surface px-6 py-10 text-center">
          <p className="play-heading text-xl">Preparando tu experiencia…</p>
        </div>
      ) : playStatus === undefined ? (
        <div role="status" className="play-surface px-6 py-10 text-center">
          <p className="play-heading text-xl">Verificando la disponibilidad de Aurevia Play…</p>
        </div>
      ) : payload?.require_guest_pin && !payload.access_granted ? (
        <form onSubmit={submitPin} className="play-surface play-reveal space-y-5 p-6 sm:p-8">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--ev-accent)' }}>
              <Lock size={13} aria-hidden="true" /> Celebración privada
            </span>
            <h2 className="play-heading text-2xl sm:text-3xl">Ingresa el PIN de la invitación</h2>
          </div>
          <Input
            label="PIN de la invitación"
            type="password"
            value={pin}
            required
            onChange={(event) => setPin(event.target.value)}
          />
          <button type="submit" className="play-action w-full">Validar acceso</button>
        </form>
      ) : !available ? (
        <div className="play-surface play-reveal space-y-4 p-6 text-center sm:p-8">
          <Clock3 className="mx-auto" size={24} style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
          {playStatus?.state === 'scheduled' ? (
            <p role="status" className="play-heading text-xl">
              Aurevia Play estará disponible durante la celebración. Puedes volver a esta invitación cuando comience.
            </p>
          ) : (
            <p role="status" className="play-heading text-xl">
              Aurevia Play no está habilitado para esta celebración.
            </p>
          )}
          {error && <Button onClick={retry}>Reintentar</Button>}
        </div>
      ) : progress?.status === 'join' && !acceptingNewPlayers ? (
        <div className="play-surface play-reveal space-y-2 p-6 text-center sm:p-8">
          <p role="status" className="play-heading text-2xl">Aurevia Play ya cerró</p>
          <p className="text-sm opacity-80">Gracias por acompañarnos en esta celebración.</p>
        </div>
      ) : progress?.status === 'join' ? (
        <form onSubmit={identify} className="play-surface play-reveal space-y-5 p-6 sm:p-8">
          <div className="space-y-1.5 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: 'var(--ev-accent)' }}>
              Bienvenido
            </p>
            <h2 className="play-heading text-3xl">¿Cómo te llamas?</h2>
            <p className="text-sm opacity-75">Tu avance se guardará automáticamente en este navegador.</p>
          </div>
          <Input
            label="Tu nombre"
            autoComplete="given-name"
            value={name}
            required
            minLength={2}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" className="play-action w-full" disabled={busy}>
            {busy ? 'Preparando partida…' : 'Comenzar a jugar'}
          </button>
        </form>
      ) : (
        <div className="space-y-5">
          <ol aria-label="Tu progreso" className="grid grid-cols-2 gap-3">
            {experiences.map((expName, index) => {
              const Icon = gameIcons[index];
              const game = index + 1;
              const count = active?.answers.filter((item) => item.game === game).length ?? 0;
              const completed = Boolean(active && game < active.game);
              const status = completed
                ? 'Completado'
                : active && game === active.game
                  ? (active.status === 'closed' ? 'Cerrado' : 'En curso')
                  : 'Próximo';
              return (
                <li
                  key={expName}
                  className={`play-surface p-4 transition ${status === 'En curso' ? 'play-current' : completed ? 'opacity-90' : 'opacity-70'}`}
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--ev-accent) 16%, transparent)',
                        color: 'var(--ev-accent)',
                      }}
                    >
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    {completed ? (
                      <Check size={16} style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
                    ) : status === 'Próximo' ? (
                      <Lock size={14} className="opacity-60" aria-hidden="true" />
                    ) : (
                      <Sparkles size={14} style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-[10px] uppercase tracking-[0.18em] opacity-65">
                    Capítulo 0{game}
                  </p>
                  <h2 className="play-heading mt-0.5 text-base leading-snug sm:text-lg">{expName}</h2>
                  <p className="mt-1 text-xs opacity-80">
                    {status}
                    {index < 2 && ` · ${count}/${questionTotals[index]}`}
                    {index === 2 && ` · ${active?.photos.length ?? 0}/4`}
                  </p>
                </li>
              );
            })}
          </ol>

          {progress?.status === 'scheduled' && (
            <div className="play-surface p-5 text-center text-sm">
              Comienza el {new Date(progress.startsAt).toLocaleString('es-CO')}.
            </div>
          )}

          {active?.status === 'closed' && (
            <div className="play-surface p-5 text-center text-sm">
              La participación ha cerrado.
            </div>
          )}

          {active && award?.awardEnabled && (
            <aside className="play-surface space-y-3 p-5">
              <div className="flex items-center gap-2.5">
                <Trophy size={18} style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
                <h2 className="play-heading text-xl">Premiación</h2>
              </div>
              {award.award ? (
                <p className="text-sm font-medium">
                  {award.award.name
                    ? `Ganador: ${award.award.name} · ${award.award.score} puntos`
                    : 'No hubo partidas elegibles.'}
                </p>
              ) : invitationToken || rehearsalPass ? (
                <button
                  type="button"
                  className="play-action w-full sm:w-auto"
                  disabled={busy || active.status === 'closed'}
                  onClick={() => void claimPrize()}
                >
                  Inscribirme con mi invitación
                </button>
              ) : (
                <p className="text-sm opacity-80">
                  Para inscribirte en la premiación, abre Aurevia Play desde tu invitación personalizada.
                </p>
              )}
              {claimNotice && <p role="status" className="text-sm font-medium">{claimNotice}</p>}
            </aside>
          )}

          {active && active.game > 1 && (
            <div
              key={active.game}
              role="status"
              className="play-surface play-unlock-banner flex items-center gap-3 px-5 py-3.5 text-sm font-medium"
              style={{ borderColor: 'var(--ev-accent)' }}
            >
              <Sparkles size={18} style={{ color: 'var(--ev-accent)' }} className="shrink-0" aria-hidden="true" />
              <span>¡Completaste <strong>{experiences[active.game - 2]}</strong>!</span>
            </div>
          )}

          {active && payload && participantAuthId && active.game >= 3 && (
            <PlayMoments
              key={participantAuthId}
              eventId={payload.event_id}
              slug={slug}
              state={active}
              config={invitation}
              onProgress={(state) => {
                if (currentIdentity.current === participantAuthId) setSnapshot({ userId: participantAuthId, state });
              }}
            />
          )}

          {active && payload && participantAuthId && active.game >= 4 && (
            <PlaySecret
              key={participantAuthId}
              eventId={payload.event_id}
              state={active}
              onProgress={(state) => {
                if (currentIdentity.current === participantAuthId) setSnapshot({ userId: participantAuthId, state });
              }}
            />
          )}

          {active?.status === 'open' && unanswered && (
            <section
              key={`${active.game}-${unanswered.question}`}
              aria-labelledby="current-question"
              className="play-surface play-reveal space-y-5 p-6 sm:p-7"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.18em] opacity-75">
                  <span>{experiences[active.game - 1]}</span>
                  <span>Pregunta {unanswered.question} de {activeTotal}</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Progreso de preguntas"
                  aria-valuenow={unanswered.question - 1}
                  aria-valuemin={0}
                  aria-valuemax={activeTotal}
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'color-mix(in srgb, currentColor 12%, transparent)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${activePct}%`, backgroundColor: 'var(--ev-accent)' }}
                  />
                </div>
              </div>

              <h2 id="current-question" className="play-heading text-2xl leading-snug sm:text-3xl">
                {unanswered.prompt}
              </h2>

              <div className="grid gap-2.5">
                {unanswered.options.map((option, index) => (
                  <button
                    key={index}
                    type="button"
                    disabled={busy}
                    onClick={() => void answer(unanswered.question, index + 1)}
                    className="play-chip flex min-h-14 items-center gap-3.5 px-4 py-3 text-left"
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                      style={{
                        border: '1px solid var(--ev-accent)',
                        color: 'var(--ev-accent)',
                      }}
                    >
                      {optionLetters[index] ?? index + 1}
                    </span>
                    <span className="text-sm sm:text-base">{option}</span>
                  </button>
                ))}
              </div>

              <p aria-live="polite" className="text-xs opacity-70">
                {busy ? 'Guardando tu respuesta…' : 'Tu elección se guarda automáticamente al tocarla.'}
              </p>
            </section>
          )}

          {(error || progress?.status === 'scheduled' || !progress) && (
            <Button disabled={busy} onClick={retry}>Cargar progreso</Button>
          )}
        </div>
      )}

      {!loading && available && (
        <details className="play-surface p-5">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold">
            <span className="inline-flex items-center gap-2">
              <QrCode size={17} style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
              QR de participación
            </span>
            <span className="text-xs uppercase tracking-[0.16em] opacity-65">Mostrar</span>
          </summary>
          <div className="mt-4 flex flex-col items-center gap-3 border-t pt-4" style={{ borderColor: 'var(--play-border)' }}>
            <a
              href={participationUrl}
              aria-label="Abrir enlace del QR de participación"
              className="rounded-2xl bg-white p-3 shadow-sm"
            >
              <SignatureQrCode
                url={participationUrl}
                size={172}
                accentColor={invitation?.theme.accentColor ?? '#C5A059'}
              />
            </a>
            <p className="text-center text-xs opacity-75">
              Comparte este código para invitar a más asistentes a jugar desde su teléfono.
            </p>
          </div>
        </details>
      )}
    </PlayInvitationTheme>
  );
}

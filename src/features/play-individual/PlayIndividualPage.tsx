import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Brain, Scale, Camera, Mail, Sparkles, Lock, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  resolveSignedUrlsForPaths, validateGuestEventAccess, type GuestEventPayload,
} from '@/features/events/api/eventsApi';
import { SignatureQrCode } from '@/features/play-v2/components/SignaturePrimitives';
import { getPlaySupabaseClient, getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { usePageSeo } from '@/lib/seo';
import { resolveInvitationConfig, type InvitationConfig } from '@/types/template.types';
import { PlayInvitationTheme } from './PlayInvitationTheme';
import { PlayMoments, PlaySecret } from './PlayFinalGames';
import { usePlayParticipationUrl } from './usePlayParticipationUrl';
import {
  joinPlay, readPlayProgress, readPlaySummary, savePlayAnswer, type PlayProgress, type PlaySummary,
} from './playIndividualApi';
import { useInvitationPlayStatus } from './useInvitationPlayStatus';

const experiences = ['¿Cuánto me conoces?', 'El gran dilema', 'Cuatro momentos', 'El mensaje secreto'];
const questionTotals = [10, 5];
const gameIcons = [Brain, Scale, Camera, Mail];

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
  const participationUrl = usePlayParticipationUrl(slug);
  const [search] = useSearchParams();
  const invitationToken = search.get('t');
  const playStatus = useInvitationPlayStatus(payload?.access_granted ? payload.event_id : null, true);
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
        const client = getSupabaseClient();
        const event = await validateGuestEventAccess(slug, accessRequest.pin || undefined, client);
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
    if (!payload || !invitationToken || busy) return;
    setBusy(true);
    try {
      const { error: claimError } = await getPlaySupabaseClient().rpc('play_individual_claim_prize', {
        p_event_id: payload.event_id, p_token: invitationToken,
      });
      if (claimError) throw claimError;
      setClaimNotice('Inscripción guardada. Completa los cuatro juegos antes del cierre.');
    } catch { setClaimNotice('No se pudo inscribir esta partida. La invitación puede estar usada o la premiación cerrada.'); }
    finally { setBusy(false); }
  }

  const active = progress && 'game' in progress ? progress : null;
  const unanswered = active?.questions.find((question) => !active.answers.some(
    (item) => item.game === active.game && item.question === question.question,
  ));
  const retry = () => setAccessRequest({ pin: accessRequest.pin });

  return (
    <PlayInvitationTheme config={invitation} signedUrls={signedUrls}>
      <nav className="flex flex-wrap items-center justify-between gap-2" aria-label="Aurevia Play">
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold underline" to={`/e/${encodeURIComponent(slug)}`}>
          Volver a la invitación
        </Link>
        {active && <button type="button" disabled={busy} onClick={() => {
          if (window.confirm('Tu partida se guarda en este navegador. Si cambias de participante, perderás el acceso a esta sesión.')) {
            void switchParticipant();
          }
        }} className="min-h-11 text-sm font-semibold underline disabled:opacity-60">Cambiar de participante</button>}
      </nav>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      {loading ? <p role="status">Cargando Aurevia Play…</p>
        : payload?.require_guest_pin && !payload.access_granted ? (
          <form onSubmit={submitPin} className="space-y-3 rounded-2xl bg-white p-5 text-slate-900">
            <Input label="PIN de la invitación" type="password" value={pin} required
              onChange={(event) => setPin(event.target.value)} />
            <Button type="submit">Validar acceso</Button>
          </form>
        ) : !available ? (
          <div className="space-y-3">
            {playStatus?.state === 'scheduled'
              ? <p role="status">Aurevia Play estará disponible durante la celebración. Puedes volver a esta invitación cuando comience.</p>
              : <p role="status">Aurevia Play no está habilitado para esta celebración.</p>}
            {error && <Button onClick={retry}>Reintentar</Button>}
          </div>
        ) : progress?.status === 'join' && !acceptingNewPlayers ? (
          <p role="status">Aurevia Play ya cerró. Gracias por acompañarnos.</p>
        ) : progress?.status === 'join' ? (
          <form onSubmit={identify} className="play-surface space-y-4 p-6">
            <h2 className="play-heading text-2xl">¿Cómo te llamas?</h2>
            <Input label="Tu nombre" autoComplete="given-name" value={name} required minLength={2} maxLength={60}
              onChange={(event) => setName(event.target.value)} />
            <button type="submit" className="play-action w-full" disabled={busy}>Comenzar a jugar</button>
            <p className="text-sm">Puedes regresar a tu partida desde este mismo navegador.</p>
          </form>
        ) : (
          <div className="space-y-5">
            <ol aria-label="Tu progreso" className="grid grid-cols-2 gap-3">
              {experiences.map((name, index) => {
                const Icon = gameIcons[index];
                const game = index + 1;
                const count = active?.answers.filter((item) => item.game === game).length ?? 0;
                const completed = Boolean(active && game < active.game);
                const status = completed ? 'Completado'
                  : active && game === active.game ? (active.status === 'closed' ? 'Cerrado' : 'Disponible')
                    : 'Bloqueado';
                return (
                  <li key={name} className={`play-surface p-4 ${status === 'Disponible' ? 'play-current' : ''}`}>
                    <div className="mb-3 flex items-center justify-between"><Icon size={22} aria-hidden="true" />
                      {completed ? <Check size={17} aria-hidden="true" /> : status === 'Bloqueado' && <Lock size={15} aria-hidden="true" />}</div>
                    <h2 className="play-heading text-lg">{name}</h2>
                    <p className="mt-1 text-sm">
                      {status}{index < 2 && ` · ${count}/${questionTotals[index]}`}
                      {index === 2 && ` · ${active?.photos.length ?? 0}/4`}
                    </p>
                  </li>
                );
              })}
            </ol>
            {progress?.status === 'scheduled' && <p>Comienza el {new Date(progress.startsAt).toLocaleString('es')}.</p>}
            {active?.status === 'closed' && <p>La participación ha cerrado.</p>}
            {active && award?.awardEnabled && <aside className="play-surface space-y-2 p-4">
              <h2 className="play-heading text-xl">Premiación</h2>
              {award.award ? <p>{award.award.name ? `Ganó ${award.award.name} · ${award.award.score} puntos` : 'No hubo partidas elegibles.'}</p>
                : invitationToken ? <Button disabled={busy || active.status === 'closed'} onClick={() => void claimPrize()}>
                    Inscribirme con mi invitación
                  </Button> : <p>Para inscribirte, abre Aurevia Play desde tu invitación personalizada.</p>}
              {claimNotice && <p role="status">{claimNotice}</p>}
            </aside>}
            {active && active.game > 1 && <p key={active.game} role="status" className="play-reveal flex items-center gap-2 font-semibold">
              <Sparkles size={18} aria-hidden="true" /> ¡Completaste {experiences[active.game - 2]}!
            </p>}
            {active && payload && participantAuthId && active.game >= 3 && <PlayMoments key={participantAuthId}
              eventId={payload.event_id} slug={slug} state={active} config={invitation}
              onProgress={(state) => {
                if (currentIdentity.current === participantAuthId) setSnapshot({ userId: participantAuthId, state });
              }} />}
            {active && payload && participantAuthId && active.game >= 4 && <PlaySecret key={participantAuthId}
              eventId={payload.event_id} state={active} onProgress={(state) => {
                if (currentIdentity.current === participantAuthId) setSnapshot({ userId: participantAuthId, state });
              }} />}
            {active?.status === 'open' && unanswered && (
              <section key={`${active.game}-${unanswered.question}`} aria-labelledby="current-question"
                className="play-surface play-reveal space-y-4 p-5">
                <p className="text-sm">Pregunta {unanswered.question} de {questionTotals[active.game - 1]}</p>
                <progress aria-label="Progreso de preguntas" className="w-full accent-current"
                  value={unanswered.question - 1} max={questionTotals[active.game - 1]} />
                <h2 id="current-question" className="play-heading text-2xl">{unanswered.prompt}</h2>
                <div className="grid gap-2">
                  {unanswered.options.map((option, index) => (
                    <button key={index} type="button" disabled={busy}
                      onClick={() => void answer(unanswered.question, index + 1)}
                      className="play-chip min-h-14 px-4 text-left disabled:opacity-60">
                      {option}
                    </button>
                  ))}
                </div>
                <p aria-live="polite" className="text-sm">{busy ? 'Guardando…' : 'Tu elección se guarda al seleccionarla.'}</p>
              </section>
            )}
            {(error || progress?.status === 'scheduled' || !progress) && <Button disabled={busy} onClick={retry}>Cargar progreso</Button>}
          </div>
        )}
      {!loading && available && (
        <details className="rounded-2xl border border-slate-300 bg-white p-4 text-slate-900">
          <summary className="min-h-11 cursor-pointer font-semibold">QR de participación</summary>
          <div className="flex justify-center">
            <a href={participationUrl} aria-label="Abrir enlace del QR de participación">
              <SignatureQrCode url={participationUrl}
                size={176} accentColor={invitation?.theme.accentColor ?? '#C5A059'} />
            </a>
          </div>
        </details>
      )}
    </PlayInvitationTheme>
  );
}

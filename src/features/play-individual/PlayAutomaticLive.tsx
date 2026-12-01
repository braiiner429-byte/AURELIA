import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { validateGuestEventAccess, resolveSignedUrlsForPaths } from '@/features/events/api/eventsApi';
import { listApprovedGalleryMedia, listApprovedGuestMessages } from '@/features/memories/api/memoriesApi';
import { SignatureQrCode } from '@/features/play-v2/components/SignaturePrimitives';
import { getPlaySupabaseClient, getSupabaseClient } from '@/lib/supabase';
import { resolveInvitationConfig, type InvitationConfig } from '@/types/template.types';
import { PlayInvitationTheme } from './PlayInvitationTheme';
import { readInvitationPlayStatus, readPlaySummary, type InvitationPlayStatus, type PlaySummary } from './playIndividualApi';
import { usePlayParticipationUrl } from './usePlayParticipationUrl';

export function PlayAutomaticLive() {
  const { eventSlug } = useParams();
  return eventSlug ? <AutomaticScreen key={eventSlug} slug={eventSlug} /> : null;
}

function AutomaticScreen({ slug }: { slug: string }) {
  const participationUrl = usePlayParticipationUrl(slug);
  const [pin, setPin] = useState('');
  const [request, setRequest] = useState({ pin: '' });
  const [needsPin, setNeedsPin] = useState(false);
  const [connected, setConnected] = useState(false);
  const [config, setConfig] = useState<InvitationConfig>();
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<PlaySummary | null>(null);
  const [playStatus, setPlayStatus] = useState<InvitationPlayStatus | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [fullscreenNotice, setFullscreenNotice] = useState('');

  useEffect(() => {
    let current = true;
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        // Primero usa la sesión general de invitado; Play Auth se inicia solo después del horario.
        const client = getSupabaseClient();
        const event = await validateGuestEventAccess(slug, request.pin || undefined, client);
        if (!current) return;
        setNeedsPin(Boolean(event?.require_guest_pin && !event.access_granted));
        if (!event?.access_granted) {
          setConnected(false);
          setConfig(undefined);
          setUrls({});
          setPhotos([]);
          setMessages([]);
          setSummary(null);
          setPlayStatus(null);
          return;
        }
        const theme = resolveInvitationConfig(event, event.published_config);
        const status = await readInvitationPlayStatus(event.event_id, client);
        setPlayStatus(status);
        let summaryRequest: Promise<PlaySummary | null> = Promise.resolve(null);
        if (status?.enabled && status.state !== 'scheduled') {
          const playClient = getPlaySupabaseClient();
          const playEvent = await validateGuestEventAccess(slug, request.pin || undefined, playClient);
          if (playEvent?.access_granted) summaryRequest = readPlaySummary(event.event_id, playClient);
        }
        const state = await Promise.allSettled([
          summaryRequest,
          resolveSignedUrlsForPaths([theme.heroPhotoPath, theme.logoPath], client),
          listApprovedGalleryMedia({ slug, limit: 12, client }),
          listApprovedGuestMessages(event.event_id, client),
        ]);
        if (!current) return;
        setConfig(theme);
        if (state[0].status === 'fulfilled') setSummary(state[0].value);
        if (state[1].status === 'fulfilled') setUrls(state[1].value);
        if (state[2].status === 'fulfilled') setPhotos(state[2].value.items.flatMap((item) => item.thumbUrl ? [item.thumbUrl] : []));
        if (state[3].status === 'fulfilled') setMessages(state[3].value.slice(0, 8).map((item) => item.message_text));
        setConnected(true);
      } catch { if (current) setConnected(false); }
      finally { pending = false; }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15_000);
    window.addEventListener('online', refresh);
    return () => { current = false; window.clearInterval(timer); window.removeEventListener('online', refresh); };
  }, [slug, request]);

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((old) => old + 1), 8500);
    return () => window.clearInterval(timer);
  }, []);

  function unlock(event: FormEvent) {
    event.preventDefault();
    setRequest({ pin: pin.trim() });
  }

  async function fullscreen() {
    try { await document.documentElement.requestFullscreen(); }
    catch { setFullscreenNotice('Usa la opción de pantalla completa del navegador.'); }
  }

  const scenes: Array<{ id: string; content: ReactNode }> = [
    { id: 'bienvenida', content: <h2>Bienvenidos a {config?.title ?? 'la celebración'}</h2> },
    ...(playStatus?.enabled ? [{ id: 'qr', content: <><h2>Participa en Aurevia Play</h2>
      <SignatureQrCode size={200} url={participationUrl}
        accentColor={config?.theme.accentColor ?? '#C5A059'} /></> }] : []),
    ...(playStatus?.state === 'scheduled' ? [{ id: 'proximamente', content: <><h2>Aurevia Play</h2>
      <p>Disponible durante la celebración</p></> }] : []),
    ...photos.map((src, i) => ({ id: `foto-${i}`, content: <img src={src} alt="Fotografía aprobada de la celebración"
      className="mx-auto max-h-[48vh] max-w-full rounded-2xl object-contain" /> })),
    ...messages.map((message, i) => ({ id: `mensaje-${i}`, content: <blockquote>«{message}»</blockquote> })),
    ...(summary ? [{ id: 'estadísticas', content: <><h2>{summary.participants} participantes</h2>
      <p>{summary.completed} completaron las cuatro experiencias</p></> }] : []),
    ...(summary?.ranking.length ? [{ id: 'ranking', content: <><h2>Clasificación</h2><ol className="text-xl">
      {summary.ranking.slice(0, 5).map((person, i) => <li key={i}>{person.name} · {person.score} puntos</li>)}
    </ol></> }] : []),
    ...(summary?.award ? [{ id: 'premiación', content: <><h2>Premiación</h2>
      {summary.award.name ? <p>{summary.award.name} · {summary.award.score} puntos</p> : <p>No hubo partidas elegibles.</p>}
      {summary.award.name && summary.award.prize && <p>{summary.award.prize}</p>}</> }] : []),
    { id: 'gracias', content: <h2>Gracias por celebrar con nosotros</h2> },
  ];
  const scene = scenes[index % scenes.length];
  return <PlayInvitationTheme config={config} signedUrls={urls} wide>
    <div className="flex flex-wrap justify-between gap-2">
      <p role="status">{needsPin ? 'Pantalla privada' : playStatus?.state === 'scheduled' ? 'Próximamente'
        : playStatus?.state === 'finished' ? 'Experiencia finalizada' : connected ? 'En vivo' : 'Reconectando…'}</p>
      <Button size="sm" onClick={() => void fullscreen()}>Pantalla completa</Button>
    </div>
    {fullscreenNotice && <p>{fullscreenNotice}</p>}
    {needsPin || (!connected && !config) ? <form onSubmit={unlock} className="flex flex-wrap gap-2">
      <label>PIN de la celebración <input type="password" value={pin} onChange={(event) => setPin(event.target.value)}
        className="rounded border px-3 py-2 text-slate-900" /></label>
      <Button>Ver pantalla</Button>
    </form> : <section key={scene.id} className="play-surface play-reveal play-heading flex min-h-[38vh] flex-col
      items-center justify-center gap-4 overflow-auto p-5 text-center text-3xl sm:text-5xl">
      {scene.content}
    </section>}
  </PlayInvitationTheme>;
}

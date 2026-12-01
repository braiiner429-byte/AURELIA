import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { Lock, Maximize2, Quote, Sparkles, Trophy, Users } from 'lucide-react';
import { validateGuestEventAccess, resolveSignedUrlsForPaths } from '@/features/events/api/eventsApi';
import { listApprovedGalleryMedia, listApprovedGuestMessages } from '@/features/memories/api/memoriesApi';
import { SignatureMonogramCrest, SignatureQrCode } from '@/features/play-v2/components/SignaturePrimitives';
import { resolvePlayV2Theme } from '@/features/play-v2/themeAdapter';
import { TemplateOrnament } from '@/features/templates/components/TemplateOrnament';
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
        // La pantalla consulta la invitación con la sesión general. Play Auth solo se usa
        // después de que el estado oficial habilite el juego.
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
        if (!current) return;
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

  const cover = config?.heroPhotoPath ? urls[config.heroPhotoPath] : undefined;
  const resolved = resolvePlayV2Theme(config);

  const scenes: Array<{ id: string; label: string; content: ReactNode }> = [
    {
      id: 'bienvenida',
      label: 'Bienvenida',
      content: (
        <div className="grid w-full max-w-5xl items-center gap-8 md:grid-cols-[1.15fr_0.85fr] md:text-left">
          <div className="space-y-4">
            <span
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.24em]"
              style={{ border: `1px solid ${resolved.stageBorder}`, color: resolved.accentColor }}
            >
              <Sparkles size={13} aria-hidden="true" /> {resolved.occasionTag}
            </span>
            <h2 className="play-heading text-4xl leading-[1.08] sm:text-6xl">
              Bienvenidos a {config?.title ?? 'la celebración'}
            </h2>
            {config?.honorees && (
              <p className="text-lg sm:text-2xl" style={{ color: resolved.stageMutedText }}>
                {config.honorees}
              </p>
            )}
            {config && config.identity?.ornamentStyle !== 'minimal' && (
              <div className="pt-1 md:flex md:justify-start">
                <TemplateOrnament templateId={config.templateId} />
              </div>
            )}
          </div>
          <div className="flex justify-center">
            {cover ? (
              <div
                className="relative aspect-[4/5] w-full max-w-xs overflow-hidden rounded-[2rem] border shadow-2xl"
                style={{ borderColor: resolved.stageBorder }}
              >
                <img src={cover} alt="" className="h-full w-full object-cover" />
              </div>
            ) : (
              <SignatureMonogramCrest monogram={resolved.monogram} theme={resolved} size="xl" onStage />
            )}
          </div>
        </div>
      ),
    },
    ...(playStatus?.enabled ? [{
      id: 'qr',
      label: 'Participa',
      content: (
        <div className="grid w-full max-w-4xl items-center gap-8 md:grid-cols-2 md:text-left">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.24em]" style={{ color: resolved.accentColor }}>
              Aurevia Play
            </p>
            <h2 className="play-heading text-4xl leading-tight sm:text-5xl">
              Participa desde tu teléfono
            </h2>
            <p className="text-base leading-relaxed sm:text-lg" style={{ color: resolved.stageMutedText }}>
              Escanea el código con tu cámara y vive las cuatro experiencias de esta noche a tu propio ritmo.
            </p>
          </div>
          <div className="flex justify-center">
            <div className="rounded-[2rem] bg-white p-5 shadow-2xl">
              <SignatureQrCode size={220} url={participationUrl} accentColor={resolved.accentColor} />
            </div>
          </div>
        </div>
      ),
    }] : []),
    ...(playStatus?.state === 'scheduled' ? [{
      id: 'proximamente',
      label: 'Próximamente',
      content: (
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em]" style={{ color: resolved.accentColor }}>Aurevia Play</p>
          <h2 className="play-heading text-4xl sm:text-5xl">Disponible durante la celebración</h2>
        </div>
      ),
    }] : []),
    ...photos.map((src, i) => ({
      id: `foto-${i}`,
      label: 'Momentos',
      content: (
        <figure className="flex flex-col items-center gap-4">
          <div
            className="overflow-hidden rounded-[2rem] border p-2 shadow-2xl"
            style={{ borderColor: resolved.stageBorder, backgroundColor: 'rgba(255,255,255,0.03)' }}
          >
            <img
              src={src}
              alt="Fotografía aprobada de la celebración"
              className="max-h-[60vh] max-w-full rounded-[1.5rem] object-contain"
            />
          </div>
          <figcaption className="text-xs uppercase tracking-[0.24em]" style={{ color: resolved.stageMutedText }}>
            Recuerdos compartidos
          </figcaption>
        </figure>
      ),
    })),
    ...messages.map((message, i) => ({
      id: `mensaje-${i}`,
      label: 'Dedicatorias',
      content: (
        <div className="mx-auto max-w-4xl space-y-5 text-center">
          <Quote className="mx-auto opacity-75" size={32} style={{ color: resolved.accentColor }} aria-hidden="true" />
          <blockquote className="play-heading text-3xl leading-snug sm:text-5xl">
            «{message}»
          </blockquote>
        </div>
      ),
    })),
    ...(summary ? [{
      id: 'estadísticas',
      label: 'En juego',
      content: (
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <span
            className="inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-semibold uppercase tracking-[0.24em]"
            style={{ border: `1px solid ${resolved.stageBorder}`, color: resolved.accentColor }}
          >
            <Users size={14} aria-hidden="true" /> Participación en vivo
          </span>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="play-surface p-8">
              <p className="play-heading text-6xl sm:text-7xl" style={{ color: resolved.accentColor }}>
                {summary.participants}
              </p>
              <p className="mt-2 text-base" style={{ color: resolved.stageMutedText }}>
                participantes en la celebración
              </p>
            </div>
            <div className="play-surface p-8">
              <p className="play-heading text-6xl sm:text-7xl" style={{ color: resolved.accentColor }}>
                {summary.completed}
              </p>
              <p className="mt-2 text-base" style={{ color: resolved.stageMutedText }}>
                completaron las cuatro experiencias
              </p>
            </div>
          </div>
        </div>
      ),
    }] : []),
    ...(summary?.ranking.length ? [{
      id: 'ranking',
      label: 'Clasificación',
      content: (
        <div className="w-full max-w-2xl space-y-5">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em]" style={{ color: resolved.accentColor }}>
              Mejores puntuaciones
            </p>
            <h2 className="play-heading mt-1 text-4xl sm:text-5xl">Clasificación</h2>
          </div>
          <ol className="space-y-3 text-left">
            {summary.ranking.slice(0, 5).map((person, i) => (
              <li
                key={i}
                className="play-surface flex items-center justify-between gap-4 px-5 py-3.5"
                style={i === 0 ? { borderColor: resolved.accentColor } : undefined}
              >
                <span className="flex items-center gap-3.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                    style={{
                      backgroundColor: i === 0 ? resolved.accentColor : 'rgba(255,255,255,0.08)',
                      color: i === 0 ? resolved.accentButtonTextColor : resolved.stageText,
                    }}
                  >
                    {i + 1}
                  </span>
                  <span className="play-heading text-xl sm:text-2xl">{person.name}</span>
                </span>
                <span className="text-sm font-semibold uppercase tracking-[0.14em]" style={{ color: resolved.accentColor }}>
                  {person.score} pts
                </span>
              </li>
            ))}
          </ol>
        </div>
      ),
    }] : []),
    ...(summary?.award ? [{
      id: 'premiación',
      label: 'Premiación',
      content: (
        <div className="mx-auto max-w-3xl space-y-5 text-center">
          <div className="flex justify-center">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-full border"
              style={{ borderColor: resolved.accentColor, backgroundColor: `${resolved.accentColor}20`, color: resolved.accentColor }}
            >
              <Trophy size={36} aria-hidden="true" />
            </div>
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em]" style={{ color: resolved.accentColor }}>
            Gran Premiación
          </p>
          {summary.award.name ? (
            <>
              <h2 className="play-heading text-5xl leading-tight sm:text-7xl">{summary.award.name}</h2>
              <p className="text-xl font-medium" style={{ color: resolved.accentColor }}>
                {summary.award.score} puntos
              </p>
              {summary.award.prize && (
                <div
                  className="mx-auto inline-block rounded-full px-6 py-2.5 text-base font-medium"
                  style={{ border: `1px solid ${resolved.stageBorder}`, backgroundColor: resolved.stageSurface }}
                >
                  {summary.award.prize}
                </div>
              )}
            </>
          ) : (
            <h2 className="play-heading text-3xl sm:text-5xl">No hubo partidas elegibles</h2>
          )}
        </div>
      ),
    }] : []),
    {
      id: 'gracias',
      label: 'Cierre',
      content: (
        <div className="mx-auto max-w-3xl space-y-5 text-center">
          <SignatureMonogramCrest monogram={resolved.monogram} theme={resolved} size="lg" onStage />
          <h2 className="play-heading text-4xl leading-tight sm:text-6xl">
            Gracias por celebrar con nosotros
          </h2>
          {config && config.identity?.ornamentStyle !== 'minimal' && (
            <TemplateOrnament templateId={config.templateId} />
          )}
        </div>
      ),
    },
  ];

  const scene = scenes[index % scenes.length];

  return (
    <PlayInvitationTheme config={config} signedUrls={urls} wide>
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <span
            role="status"
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium"
            style={{ border: `1px solid ${resolved.stageBorder}`, backgroundColor: resolved.stageSurface }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: connected ? '#34d399' : resolved.accentColor }}
              aria-hidden="true"
            />
            {connected ? 'En vivo' : needsPin ? 'Pantalla privada' : 'Reconectando…'}
          </span>
          {config?.title && (
            <span className="hidden text-xs uppercase tracking-[0.22em] sm:inline" style={{ color: resolved.stageMutedText }}>
              {config.title}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void fullscreen()}
          className="inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] transition hover:brightness-110"
          style={{
            border: `1px solid ${resolved.stageBorder}`,
            backgroundColor: resolved.stageSurface,
            color: resolved.stageText,
          }}
        >
          <Maximize2 size={13} aria-hidden="true" /> Pantalla completa
        </button>
      </header>

      {fullscreenNotice && <p className="text-center text-xs opacity-75">{fullscreenNotice}</p>}

      {needsPin || (!connected && !config) ? (
        <div className="flex flex-1 items-center justify-center">
          <form onSubmit={unlock} className="play-surface w-full max-w-md space-y-4 p-7 text-center">
            <Lock className="mx-auto" size={24} style={{ color: resolved.accentColor }} aria-hidden="true" />
            <h2 className="play-heading text-2xl">Pantalla privada</h2>
            <label className="block text-left text-xs uppercase tracking-[0.16em] opacity-75">
              PIN de la celebración
              <input
                type="password"
                value={pin}
                onChange={(event) => setPin(event.target.value)}
                className="mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-slate-900"
              />
            </label>
            <button type="submit" className="play-action w-full">Ver pantalla</button>
          </form>
        </div>
      ) : (
        <section
          key={scene.id}
          className="play-live-scene flex flex-1 flex-col items-center justify-center px-2 py-4 text-center sm:px-6"
        >
          {scene.content}
        </section>
      )}

      <footer className="flex items-center justify-between px-1 text-[11px] uppercase tracking-[0.22em]" style={{ color: resolved.stageMutedText }}>
        <span>Aurevia Play Live</span>
        <span>{scene.label}</span>
      </footer>
    </PlayInvitationTheme>
  );
}

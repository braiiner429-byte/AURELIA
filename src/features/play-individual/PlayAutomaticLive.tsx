import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Lock, Maximize2, Quote, Sparkles, Trophy, Users } from 'lucide-react';
import { AureviaDiamond } from '@/components/brand';
import { validateGuestEventAccess, resolveSignedUrlsForPaths } from '@/features/events/api/eventsApi';
import { listAllApprovedBigScreenMedia, listApprovedGuestMessages } from '@/features/memories/api/memoriesApi';
import { subscribeToEventSocialChanges } from '@/features/memories/api/socialRealtime';
import { fetchBigScreenState } from '@/features/live/api/liveApi';
import { DEFAULT_LIVE_AUTOMATION_CONFIG, getLiveAutomationPhase, getLiveSceneIntervalMs, normalizeLiveAutomationConfig, selectAutomaticLiveScenes } from '@/features/live/liveAutomation.mjs';
import { SignatureMonogramCrest, SignatureQrCode } from '@/features/play-v2/components/SignaturePrimitives';
import { resolvePlayV2Theme } from '@/features/play-v2/themeAdapter';
import { TemplateOrnament } from '@/features/templates/components/TemplateOrnament';
import { getSupabaseClient } from '@/lib/supabase';
import { resolveInvitationConfig, type InvitationConfig } from '@/types/template.types';
import { PlayInvitationTheme } from './PlayInvitationTheme';
import {
  readInvitationPlayStatus, readPlaySummary, validatePlayRehearsalPass,
  type InvitationPlayStatus, type PlaySummary,
} from './playIndividualApi';
import { usePlayParticipationUrl } from './usePlayParticipationUrl';
import { createLivePhotoScenes, type LivePhotoItem, type LivePhotoScene } from './livePhotoSchedule.mjs';
import { LivePhotoSceneView } from './LivePhotoSceneView';

export function PlayAutomaticLive() {
  const { eventSlug } = useParams();
  const [search] = useSearchParams();
  return eventSlug ? <AutomaticScreen key={eventSlug} slug={eventSlug} rehearsalPass={search.get('play_pass')} /> : null;
}

function AutomaticScreen({ slug, rehearsalPass }: { slug: string; rehearsalPass: string | null }) {
  const baseParticipationUrl = usePlayParticipationUrl(slug);
  const socialParticipationUrl = new URL(`/social/${encodeURIComponent(slug)}`, baseParticipationUrl).href;
  const participationUrl = rehearsalPass
    ? `${baseParticipationUrl}?play_pass=${encodeURIComponent(rehearsalPass)}`
    : baseParticipationUrl;
  const [pin, setPin] = useState('');
  const [request, setRequest] = useState({ pin: '' });
  const [needsPin, setNeedsPin] = useState(false);
  const [connected, setConnected] = useState(false);
  const [config, setConfig] = useState<InvitationConfig>();
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<PlaySummary | null>(null);
  const [playStatus, setPlayStatus] = useState<InvitationPlayStatus | null>(null);
  const [automationConfig, setAutomationConfig] = useState(DEFAULT_LIVE_AUTOMATION_CONFIG);
  const [clockNow, setClockNow] = useState(Date.now());
  const [serverTimeOffset, setServerTimeOffset] = useState(0);
  const [liveEnabled, setLiveEnabled] = useState(false);
  const [socialEnabled, setSocialEnabled] = useState(false);
  const [photos, setPhotos] = useState<LivePhotoScene[]>([]);
  const [failedPhotoIds, setFailedPhotoIds] = useState<Set<string>>(() => new Set());
  const [messages, setMessages] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [fullscreenNotice, setFullscreenNotice] = useState('');
  const photoScenesRef = useRef<LivePhotoScene[]>([]);
  const lastPresentedPhotoIdsRef = useRef<string[]>([]);
  const configRef = useRef<InvitationConfig>();
  const invitationUrlsRef = useRef<Record<string, string>>({});
  const automationRef = useRef(automationConfig);

  useEffect(() => { automationRef.current = automationConfig; }, [automationConfig]);

  function applyPhotoDeck(items: LivePhotoItem[]) {
    const previous = photoScenesRef.current;
    const previousIds = previous.flatMap((slide) => slide.photos.map((item) => item.id));
    const nextIds = items.map((item) => item.id);
    const sameIds = previousIds.length === nextIds.length
      && previousIds.every((id) => nextIds.includes(id));
    const nextById = new Map(items.map((item) => [item.id, item]));
    const next = sameIds
      ? previous.map((slide) => ({ ...slide, photos: slide.photos.map((item) => nextById.get(item.id)!) }))
      : createLivePhotoScenes(items, { avoidIds: lastPresentedPhotoIdsRef.current });
    photoScenesRef.current = next;
    setPhotos(next);
    setFailedPhotoIds(new Set());
  }

  useEffect(() => {
    let current = true;
    let pending = false;
    let pendingAgain = false;
    let unsubscribeRealtime: (() => void) | null = null;
    let channelEventId: string | null = null;
    let debounceTimer: number | null = null;
    let offlineExpiryTimer: number | null = null;
    let lastSocialSync = 0;
    let forceSocialSync = true;
    let socialConfiguration = '';

    function scheduleRefresh() {
      forceSocialSync = true;
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => void refresh(), 350);
    }

    function handleOnline() {
      forceSocialSync = true;
      void refresh();
    }

    async function refreshSocial(eventId: string, socialOn: boolean, guestbookOn: boolean, client: ReturnType<typeof getSupabaseClient>) {
      const [galleryResult, dedicationsResult] = await Promise.allSettled([
        socialOn && automationRef.current.content.photos ? listAllApprovedBigScreenMedia({ slug, client })
          : Promise.resolve({ items: [], total: 0 }),
        socialOn && guestbookOn && automationRef.current.content.dedications ? listApprovedGuestMessages(eventId, client) : Promise.resolve([]),
      ]);
      if (!current) return;
      const gallery = galleryResult.status === 'fulfilled' ? galleryResult.value : { items: [], total: 0 };
      const dedications = dedicationsResult.status === 'fulfilled' ? dedicationsResult.value : [];
      const socialPhotos: LivePhotoItem[] = gallery.items
        .filter((item) => item.allow_big_screen === true && item.consent_accepted === true && item.thumbUrl)
        .map((item) => ({
          id: `social:${item.id}`, url: item.thumbUrl!, source: 'social',
          createdAt: item.created_at, featured: item.is_featured, width: item.width, height: item.height,
        }));
      const invitationPhotos: LivePhotoItem[] = [];
      if (automationRef.current.content.photos && socialPhotos.length < 4 && configRef.current) {
        const invitationConfig = configRef.current;
        const paths = [invitationConfig.heroPhotoPath, ...invitationConfig.galleryPhotos.map((item) => item.storagePath)]
          .filter((path): path is string => Boolean(path));
        for (const path of [...new Set(paths)]) {
          const url = invitationUrlsRef.current[path];
          if (!url) continue;
          invitationPhotos.push({
            id: `invitation:${path}`, url, source: 'invitation', createdAt: '',
            width: null, height: null,
          });
          if (socialPhotos.length + invitationPhotos.length >= 4) break;
        }
      }
      applyPhotoDeck([...socialPhotos, ...invitationPhotos]);
      setMessages(dedications.slice(0, 8).map((item) => item.message_text));
    }

    async function refresh() {
      if (pending) {
        pendingAgain = true;
        return;
      }
      pending = true;
      try {
        // La pantalla consulta la invitación con la sesión general. Play Auth solo se usa
        // después de que el estado oficial habilite el juego.
        const client = getSupabaseClient();
        let event = await validateGuestEventAccess(slug, request.pin || undefined, client);
        if (!event?.access_granted && !request.pin && rehearsalPass) {
          if (await validatePlayRehearsalPass(slug, rehearsalPass, client)) {
            event = await validateGuestEventAccess(slug, undefined, client);
          }
        }
        if (!current) return;
        setNeedsPin(Boolean(event?.require_guest_pin && !event.access_granted));
        if (!event?.access_granted) {
          if (offlineExpiryTimer !== null) window.clearTimeout(offlineExpiryTimer);
          setConnected(false);
          setLiveEnabled(false);
          setSocialEnabled(false);
          setConfig(undefined);
          setUrls({});
          configRef.current = undefined;
          invitationUrlsRef.current = {};
          applyPhotoDeck([]);
          setMessages([]);
          setSummary(null);
          setPlayStatus(null);
          unsubscribeRealtime?.();
          unsubscribeRealtime = null;
          channelEventId = null;
          return;
        }
        const theme = resolveInvitationConfig(event, event.published_config);
        const isLiveEnabled = event.enabled_modules.big_screen === true;
        const socialOn = isLiveEnabled && event.enabled_modules.gallery === true;
        const guestbookOn = socialOn && event.enabled_modules.guestbook === true;
        const nextSocialConfiguration = `${isLiveEnabled}:${socialOn}:${guestbookOn}`;
        if (nextSocialConfiguration !== socialConfiguration) forceSocialSync = true;
        socialConfiguration = nextSocialConfiguration;
        setConfig(theme);
        configRef.current = theme;
        setLiveEnabled(isLiveEnabled);
        setSocialEnabled(socialOn);
        if (!socialOn) {
          unsubscribeRealtime?.();
          unsubscribeRealtime = null;
          channelEventId = null;
        } else if (channelEventId !== event.event_id) {
          unsubscribeRealtime?.();
          channelEventId = event.event_id;
          unsubscribeRealtime = subscribeToEventSocialChanges(event.event_id, client, scheduleRefresh);
        }
        if (!isLiveEnabled) {
          setConnected(true);
          applyPhotoDeck([]);
          setMessages([]);
          setSummary(null);
          setPlayStatus(null);
          return;
        }
        if (offlineExpiryTimer !== null) {
          window.clearTimeout(offlineExpiryTimer);
          offlineExpiryTimer = null;
        }
        const projection = await fetchBigScreenState(slug).catch(() => null);
        const serverTimestamp = projection?.server_now ? Date.parse(projection.server_now) : Number.NaN;
        if (Number.isFinite(serverTimestamp)) setServerTimeOffset(serverTimestamp - Date.now());
        if (projection?.event?.id === event.event_id) {
          const nextAutomation = normalizeLiveAutomationConfig(projection.program_state?.automation_config);
          if (JSON.stringify(nextAutomation) !== JSON.stringify(automationRef.current)) forceSocialSync = true;
          automationRef.current = nextAutomation;
          setAutomationConfig(nextAutomation);
        }
        const status = await readInvitationPlayStatus(event.event_id, client).catch(() => null);
        if (!current) return;
        setPlayStatus(status);
        let summaryRequest: Promise<PlaySummary | null> = Promise.resolve(null);
        if (status?.enabled && status.state !== 'scheduled' && automationRef.current.content.playResults) {
          summaryRequest = readPlaySummary(event.event_id, client);
        } else setSummary(null);
        const invitationPaths = [theme.heroPhotoPath, theme.logoPath, ...theme.galleryPhotos.map((item) => item.storagePath)];
        const assetsResult = await resolveSignedUrlsForPaths(invitationPaths, client);
        if (!current) return;
        setUrls(assetsResult);
        invitationUrlsRef.current = assetsResult;
        const shouldSyncSocial = forceSocialSync || Date.now() - lastSocialSync >= 15 * 60_000;
        forceSocialSync = false;
        const state = await Promise.allSettled([
          summaryRequest,
          shouldSyncSocial ? refreshSocial(event.event_id, socialOn, guestbookOn, client) : Promise.resolve(),
        ]);
        if (shouldSyncSocial) lastSocialSync = Date.now();
        if (!current) return;
        if (state[0].status === 'fulfilled') setSummary(state[0].value);
        setConnected(true);
      } catch {
        if (current) {
          setConnected(false);
          if (offlineExpiryTimer === null) {
            offlineExpiryTimer = window.setTimeout(() => {
              if (!current) return;
              applyPhotoDeck([]);
              setMessages([]);
              setUrls({});
              invitationUrlsRef.current = {};
              setSummary(null);
              setPlayStatus(null);
              offlineExpiryTimer = null;
            }, 120_000);
          }
        }
      }
      finally {
        pending = false;
        if (pendingAgain && current) {
          pendingAgain = false;
          void refresh();
        }
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60_000);
    window.addEventListener('online', handleOnline);
    return () => {
      current = false;
      window.clearInterval(timer);
      window.removeEventListener('online', handleOnline);
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      if (offlineExpiryTimer !== null) window.clearTimeout(offlineExpiryTimer);
      unsubscribeRealtime?.();
    };
  }, [slug, request, rehearsalPass]);

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((old) => old + 1), getLiveSceneIntervalMs(automationConfig.pace));
    return () => window.clearInterval(timer);
  }, [automationConfig.pace]);

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 30_000);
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

  const visiblePhotoScenes = photos.flatMap((photoScene) => {
    const items = photoScene.photos.filter((item) => !failedPhotoIds.has(item.id));
    if (!items.length) return [];
    const layout = ['single', 'duo', 'triptych', 'mosaic'][items.length - 1] as LivePhotoScene['layout'];
    const orientation: LivePhotoScene['orientation'] = items.every((item) => item.width && item.height && item.width >= item.height) ? 'landscape'
      : items.every((item) => item.width && item.height && item.width < item.height) ? 'portrait'
        : items.some((item) => item.width && item.height) ? 'mixed' : 'unknown';
    return [{ ...photoScene, layout, orientation, photos: items }];
  });

  const allScenes: Array<{ id: string; label: string; content: ReactNode; preloadUrls?: string[]; photoIds?: string[]; requiresSocial?: boolean }> = liveEnabled ? [
    {
      id: 'bienvenida',
      label: 'Bienvenida',
      content: (() => {
        const parsedDate = config?.eventDate ? new Date(config.eventDate) : null;
        const formattedDate = parsedDate && !Number.isNaN(parsedDate.getTime())
          ? new Intl.DateTimeFormat('es-CO', { dateStyle: 'long' }).format(parsedDate)
          : null;
        const isModernLayout = resolved.ornamentStyle === 'minimal' || resolved.ornamentStyle === 'geometric';
        return (
          <div className={`grid w-full max-w-5xl items-center gap-8 ${cover ? (isModernLayout ? 'md:grid-cols-[0.9fr_1.1fr] md:text-left' : 'md:grid-cols-[1.15fr_0.85fr] md:text-left') : 'text-center'}`}>
            <div className={`space-y-4 ${cover && isModernLayout ? 'md:order-2' : ''}`}>
              <div className={`flex flex-wrap items-center gap-3 ${cover ? 'justify-center md:justify-start' : 'justify-center'}`}>
                <SignatureMonogramCrest monogram={resolved.monogram} theme={resolved} size="sm" onStage />
                <span
                  className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.24em]"
                  style={{ border: `1px solid ${resolved.stageBorder}`, color: resolved.accentColor }}
                >
                  <Sparkles size={13} aria-hidden="true" /> {resolved.occasionTag}
                </span>
              </div>
              <h2 className="play-heading text-4xl leading-[1.06] sm:text-6xl">
                {config?.honorees || config?.title || 'Bienvenidos a la celebración'}
              </h2>
              {config?.honorees && config?.title && (
                <p className="text-xl font-medium sm:text-2xl" style={{ color: resolved.stageText }}>
                  {config.title}
                </p>
              )}
              {(config?.subtitle || formattedDate) && (
                <p className="text-sm uppercase tracking-[0.22em] sm:text-base" style={{ color: resolved.stageMutedText }}>
                  {[config?.subtitle, formattedDate].filter(Boolean).join(' · ')}
                </p>
              )}
              {config && !isModernLayout && (
                <div className={`pt-1 ${cover ? 'md:flex md:justify-start' : 'flex justify-center'}`}>
                  <TemplateOrnament templateId={config.templateId} />
                </div>
              )}
            </div>
            {cover && (
              <div className={`flex justify-center ${isModernLayout ? 'md:order-1' : ''}`}>
                <div
                  className="relative aspect-[4/5] w-full max-w-sm overflow-hidden rounded-[2rem] border p-2 shadow-2xl"
                  style={{ borderColor: resolved.stageBorder, backgroundColor: 'rgba(255,255,255,0.03)' }}
                >
                  <div className="h-full w-full overflow-hidden rounded-[1.5rem]">
                    <img src={cover} alt="" className="play-ken-burns h-full w-full object-cover object-center" />
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })(),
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
    ...(socialEnabled ? [{
      id: 'social-qr',
      label: 'Comparte tus recuerdos',
      content: (
        <div className="grid w-full max-w-4xl items-center gap-8 md:grid-cols-2 md:text-left">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.24em]" style={{ color: resolved.accentColor }}>
              Aurevia Social
            </p>
            <h2 className="play-heading text-4xl leading-tight sm:text-5xl">Comparte tus recuerdos</h2>
            <p className="text-base leading-relaxed sm:text-lg" style={{ color: resolved.stageMutedText }}>
              Escanea el código para compartir fotografías y dedicatorias autorizadas.
            </p>
          </div>
          <div className="flex justify-center">
            <div className="rounded-[2rem] bg-white p-5 shadow-2xl">
              <SignatureQrCode size={220} url={socialParticipationUrl} accentColor={resolved.accentColor} />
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
    ...visiblePhotoScenes.map((photoScene) => ({
      id: photoScene.id,
      label: photoScene.photos.some((photo) => photo.source === 'social') ? 'Recuerdos compartidos' : 'Fotografías de la invitación',
      photoIds: photoScene.photos.map((photo) => photo.id),
      requiresSocial: photoScene.photos.every((photo) => photo.source === 'social'),
      preloadUrls: photoScene.photos.map((photo) => photo.url),
      content: (
        <LivePhotoSceneView
          scene={photoScene}
          borderColor={resolved.stageBorder}
          mutedTextColor={resolved.stageMutedText}
          onImageError={(photoId) => setFailedPhotoIds((current) => {
            const next = new Set(current);
            next.add(photoId);
            if (next.size > 100) next.delete(next.values().next().value!);
            return next;
          })}
        />
      ),
    })),
    ...messages.map((message, i) => {
      const photoPool = visiblePhotoScenes.flatMap((s) => s.photos);
      const companion = photoPool.length > 0 ? photoPool[i % photoPool.length] : null;
      return {
        id: `mensaje-${i}`,
        label: 'Dedicatorias',
        content: companion ? (
          <div className="grid w-full max-w-5xl items-center gap-8 md:grid-cols-[1.15fr_0.85fr] md:text-left">
            <div className="space-y-5">
              <Quote className="opacity-75" size={32} style={{ color: resolved.accentColor }} aria-hidden="true" />
              <blockquote className="play-heading text-3xl leading-snug sm:text-5xl">
                «{message}»
              </blockquote>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: resolved.accentColor }}>
                Dedicatoria de la celebración
              </p>
            </div>
            <div className="flex justify-center">
              <div
                className="overflow-hidden rounded-[1.75rem] border p-2 shadow-2xl"
                style={{ borderColor: resolved.stageBorder, backgroundColor: 'rgba(255,255,255,0.03)' }}
              >
                <img
                  src={companion.url}
                  alt={companion.source === 'social' ? 'Fotografía de Aurevia Social autorizada para pantalla' : 'Fotografía original de la invitación'}
                  className="play-ken-burns max-h-[54vh] w-auto max-w-full rounded-[1.25rem] object-contain"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-5 text-center">
            <Quote className="mx-auto opacity-75" size={32} style={{ color: resolved.accentColor }} aria-hidden="true" />
            <blockquote className="play-heading text-3xl leading-snug sm:text-5xl">
              «{message}»
            </blockquote>
          </div>
        ),
      };
    }),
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
  ] : [{
    id: 'live-no-disponible', label: 'Aurevia Live', content: (
      <div className="mx-auto max-w-3xl space-y-4 text-center">
        <h2 className="play-heading text-4xl sm:text-5xl">Aurevia Live no está habilitado para esta celebración.</h2>
      </div>
    ),
  }];

  const livePhase = getLiveAutomationPhase(automationConfig, clockNow + serverTimeOffset);
  const scenes = liveEnabled ? selectAutomaticLiveScenes(allScenes, {
    liveEnabled, socialEnabled, playEnabled: Boolean(playStatus?.enabled), phase: livePhase,
    content: automationConfig.content,
  }) : allScenes;

  const scene = scenes[index % scenes.length];

  useEffect(() => {
    lastPresentedPhotoIdsRef.current = scene.photoIds ?? [];
  }, [scene.id]);

  useEffect(() => {
    for (let offset = 1; offset <= scenes.length; offset += 1) {
      const upcoming = scenes[(index + offset) % scenes.length];
      if (!upcoming.preloadUrls?.length) continue;
      const preloaders = upcoming.preloadUrls.map((url) => {
        const image = new Image();
        image.src = url;
        return image;
      });
      return () => preloaders.forEach((image) => { image.src = ''; });
    }
  }, [index, photos, failedPhotoIds]);

  return (
    <PlayInvitationTheme config={config} signedUrls={urls} wide>
      <header className="flex flex-wrap items-center justify-between gap-3 px-1 opacity-75 transition-opacity duration-300 hover:opacity-100 focus-within:opacity-100">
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
        <span className="inline-flex items-center gap-2">
          <AureviaDiamond behavior="glint" size={13} triggerKey={scene.id} />
          <span>Aurevia Live</span>
        </span>
        <span>{scene.label}</span>
      </footer>
    </PlayInvitationTheme>
  );
}

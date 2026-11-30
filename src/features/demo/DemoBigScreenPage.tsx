/**
 * DemoBigScreenPage — Demostración Unificada 16:9 de Aurevia Live + Aurevia Play TV.
 * - Elimina pantallas antiguas (ruleta/cabina DJ V1) y reutiliza los motores actuales:
 *   1. Aurevia Live 16:9 alimentado en tiempo real por las fotos y dedicatorias de Aurevia Social.
 *   2. Aurevia Play TV 16:9 oficial (PlayV2TvPage) para preguntas, resultados, desempates y podio.
 * - Estrictamente aislado al entorno de demostración.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Heart,
  Maximize2,
  Minimize2,
  Sparkles,
} from 'lucide-react';
import { RESTRUCTURED_PLANS } from '@/features/commercial/commercialCatalog';
import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { PlayV2TvPage } from '@/features/play-v2/pages/PlayV2TvPage';
import { createDefaultPlayV2Config } from '@/features/play-v2/types';
import { usePlayV2LocalSession } from '@/features/play-v2/usePlayV2LocalSession';
import {
  listSocialDedications,
  listSocialFeed,
  subscribeToSocialLocalChanges,
  type ResolvedSocialEvent,
} from '@/features/social/socialApi';
import {
  createDefaultSocialConfig,
  type SocialDedicationItem,
  type SocialPhotoItem,
} from '@/features/social/types';

type UnifiedScreenScene =
  | 'welcome'
  | 'gallery_slideshow'
  | 'live_mosaic'
  | 'dedications'
  | 'play_games'
  | 'play_tiebreak'
  | 'play_podium';

const SLUG_TO_PORTAL_ROUTE: Record<DemoSlug, string> = {
  'boda-valeria-alejandro': '/boda',
  'xv-isabella': '/xv',
  'cumpleanos-golden-night': '/cumpleanos',
  'baby-shower-emma': '/demo/baby-shower',
  'graduacion-valentina': '/demo/graduacion',
  'aurevia-business-summit-2027': '/demo/corporativo',
};

const SLUG_TO_CATEGORY: Record<DemoSlug, CelebrationCategoryId> = {
  'boda-valeria-alejandro': 'wedding',
  'xv-isabella': 'quinceanera',
  'cumpleanos-golden-night': 'birthday',
  'baby-shower-emma': 'baby_shower',
  'graduacion-valentina': 'graduation',
  'aurevia-business-summit-2027': 'corporate',
};

export function DemoBigScreenPage({
  forcedSlug,
}: {
  forcedSlug?: DemoSlug;
} = {}) {
  const { demoSlug = 'boda-valeria-alejandro' } = useParams<{ demoSlug: string }>();
  const resolvedSlug: DemoSlug =
    ((forcedSlug ?? demoSlug) as DemoSlug) in DEMO_EVENTS
      ? ((forcedSlug ?? demoSlug) as DemoSlug)
      : 'boda-valeria-alejandro';

  const def = DEMO_EVENTS[resolvedSlug];
  const perms = RESTRUCTURED_PLANS[def.recommendedPackageCode].permissions;
  const theme = def.config.theme;

  const [scene, setScene] = useState<UnifiedScreenScene>('welcome');
  const [photos, setPhotos] = useState<SocialPhotoItem[]>([]);
  const [dedications, setDedications] = useState<SocialDedicationItem[]>([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isFs, setIsFs] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const playConfig = useMemo(
    () =>
      def.config.playV2 ??
      createDefaultPlayV2Config(def.coupleOrHonoree, def.config.title || def.headline, {
        enabled: perms.games,
      }),
    [def.config.playV2, def.config.title, def.coupleOrHonoree, def.headline, perms.games],
  );

  const playSession = usePlayV2LocalSession({
    slug: resolvedSlug,
    eventTitle: def.config.title || def.headline,
    honorees: def.coupleOrHonoree,
    eventDateLabel: def.dateLabel,
    config: playConfig,
    pausedPolling: !perms.games,
  });

  const resolvedSocialEvent: ResolvedSocialEvent = useMemo(
    () => ({
      id: `demo-${resolvedSlug}`,
      slug: resolvedSlug,
      title: def.config.title || def.headline,
      eventDate: def.config.eventDate,
      source: 'demo_catalog',
      enabledModules: {
        rsvp: true,
        tables: perms.tables,
        gallery: perms.liveGallery,
        guestbook: perms.guestbook,
        big_screen: true,
        games: perms.games,
      },
      invitationConfig: def.config,
      socialConfig: createDefaultSocialConfig({ enabled: perms.liveGallery }),
      heroImageUrl: def.coverPhotoUrl,
      signedFrameUrls: {},
    }),
    [def, perms, resolvedSlug],
  );

  const refreshSocialMedia = useCallback(async () => {
    if (!perms.liveGallery) return;
    const [feedRes, dedRes] = await Promise.all([
      listSocialFeed({
        event: resolvedSocialEvent,
        actorKey: 'live_screen',
        filter: 'recent',
        limit: 12,
      }),
      listSocialDedications(resolvedSocialEvent),
    ]);
    setPhotos(feedRes.items.filter((p) => p.allowBigScreen !== false));
    setDedications(dedRes);
  }, [perms.liveGallery, resolvedSocialEvent]);

  useEffect(() => {
    void refreshSocialMedia();
    return subscribeToSocialLocalChanges(resolvedSlug, () => {
      void refreshSocialMedia();
    });
  }, [refreshSocialMedia, resolvedSlug]);

  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
    const joinTarget = `${origin}${SLUG_TO_PORTAL_ROUTE[resolvedSlug]}`;
    void QRCode.toDataURL(joinTarget, {
      width: 360,
      margin: 2,
      color: { dark: '#14261F', light: '#FAF8F3' },
    }).then(setQrDataUrl);
  }, [resolvedSlug]);

  // Avance suave del carrusel fotográfico
  useEffect(() => {
    if (scene !== 'gallery_slideshow' || photos.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % photos.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [photos.length, scene]);

  const handleSelectScene = (next: UnifiedScreenScene) => {
    setScene(next);
    if (!perms.games) return;

    if (next === 'play_games') {
      if (playSession.state.status === 'idle') {
        playSession.startPlayV2();
      }
      if (Object.keys(playSession.state.participants).length === 0) {
        playSession.simulateLabParticipants({ count: 10, tieMode: 'none' });
      }
      playSession.unlockGameManually('trivia');
      playSession.setTriviaStep(0, 'open');
      playSession.setTvOverrideScene('auto');
    } else if (next === 'play_tiebreak') {
      playSession.seedTieScenarioDemo();
      playSession.setTvOverrideScene('auto');
    } else if (next === 'play_podium') {
      if (Object.keys(playSession.state.participants).length === 0) {
        playSession.simulateLabParticipants({ count: 10, tieMode: 'none' });
      }
      playSession.evaluateAndPreparePodium();
      playSession.setTvOverrideScene('podium');
    }
  };

  const toggleFs = async () => {
    try {
      if (!document.fullscreenElement && rootRef.current) {
        await rootRef.current.requestFullscreen();
        setIsFs(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFs(false);
      }
    } catch {
      // ignore
    }
  };

  const sceneOptions: Array<{ id: UnifiedScreenScene; label: string; visible: boolean }> = [
    { id: 'welcome', label: 'Bienvenida', visible: true },
    { id: 'gallery_slideshow', label: 'Galería fotográfica', visible: perms.liveGallery },
    { id: 'live_mosaic', label: 'Mosaico en vivo', visible: perms.liveGallery },
    { id: 'dedications', label: 'Dedicatorias', visible: perms.guestbook },
    { id: 'play_games', label: 'Preguntas y juegos', visible: perms.games },
    { id: 'play_tiebreak', label: 'Desempates', visible: perms.games },
    { id: 'play_podium', label: 'Podio final', visible: perms.games },
  ];

  const isPlayTvActive =
    scene === 'play_games' || scene === 'play_tiebreak' || scene === 'play_podium';
  const currentSlide = photos[slideIdx % Math.max(1, photos.length)];

  return (
    <div
      ref={rootRef}
      className="relative flex h-screen w-screen flex-col justify-between overflow-hidden bg-[#090D0B] text-[#FAF8F3] select-none"
    >
      {/* ESCENAS DE AUREVIA PLAY TV 16:9 OFICIAL */}
      {isPlayTvActive && perms.games ? (
        <div className="absolute inset-0">
          <PlayV2TvPage slugOverride={resolvedSlug} embeddedInDemo />
        </div>
      ) : (
        /* ESCENAS AUDIOVISUALES DE AUREVIA LIVE 16:9 */
        <div
          className="relative flex flex-1 flex-col justify-between p-8 sm:p-12"
          style={{
            background: `radial-gradient(circle at 50% 0%, ${theme.primaryColor} 0%, #090D0B 82%)`,
          }}
        >
          <div className="pointer-events-none absolute inset-5 rounded-[2rem] border border-white/10" />

          {/* Cabecera discreta 16:9 */}
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <p
                className="text-[11px] font-bold uppercase tracking-[0.3em]"
                style={{ color: theme.accentColor }}
              >
                Aurevia Live · Proyección 16:9
              </p>
              <p
                className="mt-0.5 text-2xl font-semibold"
                style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
              >
                {def.coupleOrHonoree}
              </p>
            </div>

            {qrDataUrl && (
              <div className="hidden items-center gap-3 rounded-2xl border border-white/15 bg-black/40 p-2.5 backdrop-blur-md md:flex">
                <div className="px-2 text-right">
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.22em]"
                    style={{ color: theme.accentColor }}
                  >
                    Participa en vivo
                  </p>
                  <p className="text-xs text-white/80">Escanea con tu celular</p>
                </div>
                <img src={qrDataUrl} alt="QR Participación" className="h-16 w-16 rounded-xl" />
              </div>
            )}
          </div>

          {/* 1. BIENVENIDA PERSONALIZADA */}
          {scene === 'welcome' && (
            <div className="relative z-10 my-auto mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <span
                  className="inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-bold uppercase tracking-[0.26em]"
                  style={{
                    borderColor: `${theme.accentColor}66`,
                    color: theme.accentColor,
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {def.config.title || def.categoryLabel}
                </span>
                <h1
                  className="text-5xl font-semibold leading-[1.05] text-white sm:text-7xl"
                  style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
                >
                  {def.coupleOrHonoree}
                </h1>
                <p className="max-w-xl text-base text-white/80 sm:text-lg">
                  {def.config.subtitle ||
                    'Comparte tus fotografías, dedica unas palabras y vive cada momento de nuestra celebración.'}
                </p>
                <p className="text-xs uppercase tracking-[0.24em] text-white/60">
                  {def.dateLabel} · {def.cityLabel}
                </p>
              </div>

              <div className="hidden lg:col-span-5 lg:flex lg:justify-end">
                <div
                  className="aspect-[4/5] w-80 overflow-hidden rounded-[2rem] border-2 shadow-2xl"
                  style={{ borderColor: `${theme.accentColor}80` }}
                >
                  <img
                    src={def.coverPhotoUrl}
                    alt={def.coupleOrHonoree}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. GALERÍA FOTOGRÁFICA EN ALTA CALIDAD */}
          {scene === 'gallery_slideshow' && currentSlide && (
            <div className="relative z-10 my-auto mx-auto flex w-full max-w-5xl flex-col items-center text-center">
              <div className="max-h-[62vh] overflow-hidden rounded-3xl border border-white/15 bg-black/50 p-2 shadow-2xl">
                <img
                  src={currentSlide.originalUrl || currentSlide.thumbUrl || def.coverPhotoUrl}
                  alt={currentSlide.caption}
                  className="max-h-[58vh] rounded-2xl object-contain"
                />
              </div>
              <div className="mt-4 space-y-1">
                <p
                  className="text-2xl font-semibold"
                  style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
                >
                  {currentSlide.participantName}
                  {currentSlide.tableLabel ? ` · ${currentSlide.tableLabel}` : ''}
                </p>
                {currentSlide.caption && (
                  <p className="text-sm text-white/80">“{currentSlide.caption}”</p>
                )}
              </div>
            </div>
          )}

          {/* 3. MOSAICO EN VIVO */}
          {scene === 'live_mosaic' && (
            <div className="relative z-10 my-auto mx-auto grid w-full max-w-6xl grid-cols-2 gap-4 sm:grid-cols-3">
              {photos.slice(0, 6).map((p) => (
                <div
                  key={p.id}
                  className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/15 bg-black/40 shadow-lg"
                >
                  {p.thumbUrl && (
                    <img
                      src={p.thumbUrl}
                      alt={p.participantName}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-xs">
                    <span className="truncate font-semibold">{p.participantName}</span>
                    <span className="inline-flex items-center gap-1 text-rose-300">
                      <Heart className="h-3 w-3 fill-rose-400 text-rose-400" />
                      {p.reactionsCount}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 4. DEDICATORIAS ("PALABRAS QUE SE QUEDAN") */}
          {scene === 'dedications' && (
            <div className="relative z-10 my-auto mx-auto grid w-full max-w-5xl gap-6 md:grid-cols-2">
              {dedications.slice(0, 4).map((d) => (
                <article
                  key={d.id}
                  className="rounded-3xl border border-white/15 bg-black/35 p-7 backdrop-blur-md"
                >
                  <p
                    className="text-2xl italic leading-relaxed text-white sm:text-3xl"
                    style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
                  >
                    “{d.messageText}”
                  </p>
                  <p
                    className="mt-4 text-xs font-bold uppercase tracking-[0.22em]"
                    style={{ color: theme.accentColor }}
                  >
                    {d.authorName}
                    {d.tableLabel ? ` · ${d.tableLabel}` : ''}
                  </p>
                </article>
              ))}
            </div>
          )}

          <div className="h-10" />
        </div>
      )}

      {/* BARRA FLOTANTE DE NAVEGACIÓN DE ESCENAS 16:9 (EXCLUSIVA DE DEMOSTRACIÓN) */}
      <div className="fixed inset-x-0 bottom-4 z-50 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/75 px-3 py-1.5 backdrop-blur-xl">
          <Link
            to={SLUG_TO_PORTAL_ROUTE[resolvedSlug]}
            className="inline-flex items-center gap-1 text-xs font-semibold text-white/90 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#B99A61]" />
            <span>Invitación</span>
          </Link>
          <span className="text-white/25">|</span>
          <Link
            to={`/experiencias?cat=${SLUG_TO_CATEGORY[resolvedSlug]}`}
            className="text-xs font-medium text-white/75 hover:text-white"
          >
            Experiencias
          </Link>
        </div>

        <div className="play-no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-black/75 p-1.5 backdrop-blur-xl">
          {sceneOptions
            .filter((s) => s.visible)
            .map((opt) => {
              const active = scene === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectScene(opt.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#B99A61] text-[#14261F]'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}

          {scene === 'play_tiebreak' && playSession.state.activeTiebreakDisplay && (
            <button
              type="button"
              onClick={() => playSession.executeTiebreakDraw()}
              className="shrink-0 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-black"
            >
              Resolver desempate
            </button>
          )}

          <button
            type="button"
            onClick={() => void toggleFs()}
            className="rounded-full p-1.5 text-white/80 hover:bg-white/15"
            title="Pantalla completa"
          >
            {isFs ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

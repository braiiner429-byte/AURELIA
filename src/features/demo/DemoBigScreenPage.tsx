/**
 * DemoBigScreenPage — Demostración Unificada 16:9 de Aurevia Live + Aurevia Play TV.
 * - Reutiliza los motores oficiales actuales:
 *   1. Aurevia Live 16:9 alimentado por las fotografías y dedicatorias de Aurevia Social.
 *   2. Aurevia Play TV 16:9 oficial (PlayV2TvPage) para preguntas, resultados, desempate y podio cinematográfico.
 * - Paletas cinematográficas diferenciadas por categoría para demostraciones.
 * - Respeta los módulos incluidos según ?plan=memories | experience.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SIGNATURE_DEMO } from './signatureDemo';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Camera,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import { DEMO_SLUG_LIGHT_IDENTITIES } from '@/lib/luxuryLightTheme';
import { getLocalEventByIdOrSlug } from '@/features/play-v2/localEventStore';
import { resolveEventTheme } from '@/lib/resolveEventTheme';
import { appendReturnTo, HOME_SECTION_ROUTES, resolveContextualReturn } from '@/lib/demoReturnNavigation';
import {
  PlayV2TvPage,
  type PlayV2TvPaletteOverride,
} from '@/features/play-v2/pages/PlayV2TvPage';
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
  | 'photo_spotlight'
  | 'live_mosaic'
  | 'dedications'
  | 'play_questions'
  | 'play_tiebreak'
  | 'play_podium'
  | 'farewell';

interface ScreenPalette extends PlayV2TvPaletteOverride {
  label: string;
  soft: string;
}

const DEMO_SCREEN_PALETTES: Record<DemoSlug, ScreenPalette> = {
  'boda-valeria-alejandro': {
    label: DEMO_SLUG_LIGHT_IDENTITIES['boda-valeria-alejandro'].identityName,
    bg: '#FAF7F2',
    secondary: '#E4CCC8',
    accent: '#B99A65',
    soft: '#EDE2D2',
    text: '#5A4A3E',
    isLight: true,
  },
  'marble-signature': {
    label: 'Marble Champagne',
    bg: '#FAF6EE',
    secondary: '#E5D3B3',
    accent: '#B89146',
    soft: '#F1E8D8',
    text: '#362D24',
    isLight: true,
  },
  'xv-isabella': {
    label: DEMO_SLUG_LIGHT_IDENTITIES['xv-isabella'].identityName,
    bg: '#FBF9FC',
    secondary: '#E7DCEA',
    accent: '#C2A269',
    soft: '#F3ECF6',
    text: '#574954',
    isLight: true,
  },
  'cumpleanos-golden-night': {
    label: DEMO_SLUG_LIGHT_IDENTITIES['cumpleanos-golden-night'].identityName,
    bg: '#FBF7EE',
    secondary: '#EDE2D2',
    accent: '#C49A55',
    soft: '#F3E7D4',
    text: '#5B4A3C',
    isLight: true,
  },
  'baby-shower-emma': {
    label: DEMO_SLUG_LIGHT_IDENTITIES['baby-shower-emma'].identityName,
    bg: '#FBF7F1',
    secondary: '#EAD3CF',
    accent: '#B99A65',
    soft: '#EDE2D2',
    text: '#5E4E42',
    isLight: true,
  },
  'graduacion-valentina': {
    label: DEMO_SLUG_LIGHT_IDENTITIES['graduacion-valentina'].identityName,
    bg: '#F8FAFC',
    secondary: '#DCE4EE',
    accent: '#B99A65',
    soft: '#EBF0F6',
    text: '#4D4740',
    isLight: true,
  },
  'aurevia-business-summit-2027': {
    label: DEMO_SLUG_LIGHT_IDENTITIES['aurevia-business-summit-2027'].identityName,
    bg: '#FAF8F5',
    secondary: '#E6E4DF',
    accent: '#B99A65',
    soft: '#EDE9E2',
    text: '#524942',
    isLight: true,
  },
};

const SALON_DIM_PALETTES: Record<DemoSlug, ScreenPalette> = {
  'boda-valeria-alejandro': {
    label: 'Salón Tenue · Champagne',
    bg: '#3B322B',
    secondary: '#56473C',
    accent: '#D5B575',
    soft: '#EDE2D2',
    text: '#FFF8ED',
    isLight: false,
  },
  'marble-signature': {
    label: 'Salón Tenue · Marble Champagne',
    bg: '#362D24',
    secondary: '#524438',
    accent: '#C5A059',
    soft: '#EFE4D2',
    text: '#FAF6EE',
    isLight: false,
  },
  'xv-isabella': {
    label: 'Salón Tenue · Lavanda',
    bg: '#382D42',
    secondary: '#594A68',
    accent: '#D5B575',
    soft: '#F4E6D8',
    text: '#FFF8ED',
    isLight: false,
  },
  'cumpleanos-golden-night': {
    label: 'Salón Tenue · Dorado',
    bg: '#382D24',
    secondary: '#5C4736',
    accent: '#DEB368',
    soft: '#F7E4C8',
    text: '#FFF8ED',
    isLight: false,
  },
  'baby-shower-emma': {
    label: 'Salón Tenue · Arena',
    bg: '#4A3F36',
    secondary: '#69594D',
    accent: '#D9BC8C',
    soft: '#FAF7F2',
    text: '#FFF8ED',
    isLight: false,
  },
  'graduacion-valentina': {
    label: 'Salón Tenue · Azul Perla',
    bg: '#2D3A4B',
    secondary: '#455970',
    accent: '#D2B170',
    soft: '#F4EFE6',
    text: '#FFF8ED',
    isLight: false,
  },
  'aurevia-business-summit-2027': {
    label: 'Salón Tenue · Platino',
    bg: '#35383E',
    secondary: '#4E535C',
    accent: '#D2B170',
    soft: '#ECEAE5',
    text: '#FFF8ED',
    isLight: false,
  },
};

const SLUG_TO_PORTAL_ROUTE: Record<DemoSlug, string> = {
  'boda-valeria-alejandro': '/boda',
  'marble-signature': '/demo/marble-signature',
  'xv-isabella': '/xv',
  'cumpleanos-golden-night': '/cumpleanos',
  'baby-shower-emma': '/demo/baby-shower',
  'graduacion-valentina': '/demo/graduacion',
  'aurevia-business-summit-2027': '/demo/corporativo',
};

export function DemoBigScreenPage({
  forcedSlug,
}: {
  forcedSlug?: DemoSlug;
} = {}) {
  const { demoSlug = 'boda-valeria-alejandro' } = useParams<{ demoSlug: string }>();
  const [searchParams] = useSearchParams();
  const planParam = searchParams.get('plan');
  const activePlan: 'memories' | 'experience' =
    planParam === 'memories' ? 'memories' : 'experience';
  const playEnabled = activePlan === 'experience';

  const resolvedSlug: DemoSlug =
    ((forcedSlug ?? demoSlug) as DemoSlug) in DEMO_EVENTS
      ? ((forcedSlug ?? demoSlug) as DemoSlug)
      : 'boda-valeria-alejandro';

  const def = DEMO_EVENTS[resolvedSlug];
  const localStudioMatch = getLocalEventByIdOrSlug(resolvedSlug);
  const effectiveLiveConfig = localStudioMatch?.config ?? def.config;
  const isSignatureDemo = resolvedSlug === SIGNATURE_DEMO.slug && activePlan === 'experience';
  const theme = effectiveLiveConfig.theme;
  const resolvedLiveTheme = resolveEventTheme(effectiveLiveConfig);
  const [ambientMode, setAmbientMode] = useState<'light' | 'dim'>('light');
  const baseDemoPalette =
    ambientMode === 'light'
      ? DEMO_SCREEN_PALETTES[resolvedSlug]
      : SALON_DIM_PALETTES[resolvedSlug];
  const palette = localStudioMatch
    ? {
        ...baseDemoPalette,
        isLight: !resolvedLiveTheme.isDark,
        bg: resolvedLiveTheme.bg,
        surface: resolvedLiveTheme.surface,
        text: resolvedLiveTheme.text,
        muted: resolvedLiveTheme.mutedText,
        accent: resolvedLiveTheme.accent,
        secondary: resolvedLiveTheme.secondary,
        soft: resolvedLiveTheme.secondary,
        border: resolvedLiveTheme.hairline,
        glow: `rgba(${resolvedLiveTheme.lightingRgb}, 0.25)`,
      }
    : baseDemoPalette;

  const [scene, setScene] = useState<UnifiedScreenScene>('live_mosaic');
  const [questionSubMode, setQuestionSubMode] = useState<'open' | 'results' | 'dilemma'>('open');
  const [photos, setPhotos] = useState<SocialPhotoItem[]>([]);
  const [dedications, setDedications] = useState<SocialDedicationItem[]>([]);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isFs, setIsFs] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const playConfig = useMemo(() => {
    const raw =
      def.config.playV2 ??
      createDefaultPlayV2Config(def.coupleOrHonoree, def.config.title || def.headline, {
        enabled: playEnabled,
      });
    return {
      ...raw,
      enabled: playEnabled,
      preparationStatus: 'ready' as const,
      trivia: {
        ...raw.trivia,
        questions: raw.trivia.questions.map((q) => ({ ...q, correctConfirmed: true })),
      },
      dilemma: {
        ...raw.dilemma,
        items: raw.dilemma.items.map((d) => ({ ...d, officialConfirmed: true })),
      },
    };
  }, [def.config.playV2, def.config.title, def.coupleOrHonoree, def.headline, playEnabled]);

  const playSession = usePlayV2LocalSession({
    slug: resolvedSlug,
    eventTitle: def.config.title || def.headline,
    honorees: def.coupleOrHonoree,
    eventDateLabel: def.dateLabel,
    config: playConfig,
    pausedPolling: !playEnabled,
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
        tables: true,
        gallery: true,
        guestbook: true,
        big_screen: true,
        games: playEnabled,
      },
      invitationConfig: def.config,
      socialConfig: createDefaultSocialConfig({ enabled: true }),
      heroImageUrl: def.coverPhotoUrl,
      signedFrameUrls: {},
    }),
    [def, playEnabled, resolvedSlug],
  );

  const refreshSocialMedia = useCallback(async () => {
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
  }, [resolvedSocialEvent]);

  useEffect(() => {
    void refreshSocialMedia();
    return subscribeToSocialLocalChanges(resolvedSlug, () => {
      void refreshSocialMedia();
    });
  }, [refreshSocialMedia, resolvedSlug]);

  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://aureviaeventos.netlify.app';
    const joinTarget = `${origin}${SLUG_TO_PORTAL_ROUTE[resolvedSlug]}`;
    void QRCode.toDataURL(joinTarget, {
      width: 360,
      margin: 2,
      color: {
        dark: palette.isLight ? '#3C3128' : palette.bg,
        light: '#FAF7F2',
      },
    }).then(setQrDataUrl);
  }, [palette.bg, palette.isLight, resolvedSlug]);

  const sceneOptions = useMemo<ReadonlyArray<{ id: UnifiedScreenScene; label: string }>>(() => {
    const base: Array<{ id: UnifiedScreenScene; label: string }> = [
      { id: 'welcome', label: 'Bienvenida' },
      { id: 'photo_spotlight', label: 'Fotografía destacada' },
      { id: 'live_mosaic', label: 'Mosaico fotográfico' },
      { id: 'dedications', label: 'Dedicatorias' },
    ];
    if (playEnabled) {
      base.push(
        { id: 'play_questions', label: 'Preguntas y resultados' },
        { id: 'play_tiebreak', label: 'Desempate' },
        { id: 'play_podium', label: 'Podio cinematográfico' },
      );
    }
    base.push({ id: 'farewell', label: 'Despedida' });
    return base;
  }, [playEnabled]);

  // Si se abre con ?plan=memories y la escena actual era de Play, volver a mosaico
  useEffect(() => {
    if (
      !playEnabled &&
      (scene === 'play_questions' || scene === 'play_tiebreak' || scene === 'play_podium')
    ) {
      setScene('live_mosaic');
    }
  }, [playEnabled, scene]);

  const openQuestionsScene = useCallback(
    (mode: 'open' | 'results' | 'dilemma') => {
      if (!playEnabled) return;
      setQuestionSubMode(mode);
      if (Object.keys(playSession.state.participants).length < 5) {
        playSession.simulateLabParticipants({ count: 10, tieMode: 'none' });
      }
      if (mode === 'dilemma') {
        playSession.resetSingleGameInLab('dilemma');
        window.setTimeout(() => {
          playSession.simulateResponsesForCurrentRound();
          playSession.setDilemmaStep(0, 'reveal');
        }, 40);
        return;
      }
      playSession.resetSingleGameInLab('trivia');
      if (mode === 'results') {
        window.setTimeout(() => {
          playSession.simulateResponsesForCurrentRound();
          playSession.setTriviaStep(0, 'reveal');
        }, 40);
      }
    },
    [playEnabled, playSession],
  );

  const handleSelectScene = useCallback(
    (next: UnifiedScreenScene) => {
      setScene(next);
      if (next === 'photo_spotlight' && photos.length > 0) {
        setSpotlightIndex((i) => (i + 1) % photos.length);
      } else if (next === 'play_questions') {
        openQuestionsScene('open');
      } else if (next === 'play_tiebreak') {
        playSession.seedTieScenarioDemo(def.coverPhotoUrl);
      } else if (next === 'play_podium') {
        playSession.seedTieScenarioDemo(def.coverPhotoUrl);
        window.setTimeout(() => {
          playSession.executeTiebreakDraw();
          playSession.setTvOverrideScene('podium');
        }, 50);
      }
    },
    [def.coverPhotoUrl, openQuestionsScene, photos.length, playSession],
  );

  const stepScene = useCallback(
    (delta: 1 | -1) => {
      const idx = sceneOptions.findIndex((o) => o.id === scene);
      const nextIdx = (idx + delta + sceneOptions.length) % sceneOptions.length;
      handleSelectScene(sceneOptions[nextIdx].id);
    },
    [handleSelectScene, scene, sceneOptions],
  );

  const handleResetDemoScreen = () => {
    setIsPlaying(false);
    playSession.resetPlayV2();
    setScene('live_mosaic');
    setQuestionSubMode('open');
  };

  const toggleFs = useCallback(async () => {
    try {
      if (!document.fullscreenElement && rootRef.current) {
        await rootRef.current.requestFullscreen();
        setIsFs(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFs(false);
      }
    } catch {
      // ignore fullscreen errors
    }
  }, []);

  // Reproducción automática entre escenas permitidas
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      stepScene(1);
    }, 9000);
    return () => window.clearInterval(id);
  }, [isPlaying, stepScene]);

  // Rotación sutil de fotografía en spotlight
  useEffect(() => {
    if (scene !== 'photo_spotlight' || photos.length <= 1) return;
    const id = window.setInterval(() => {
      setSpotlightIndex((i) => (i + 1) % photos.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [photos.length, scene]);

  // Ocultamiento automático de controles en reproducción / pantalla completa + reaparición por cursor/toque/teclado
  const wakeControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (isPlaying || isFs) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 4500);
    }
  }, [isFs, isPlaying]);

  useEffect(() => {
    wakeControls();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [wakeControls]);

  useEffect(() => {
    const onFsChange = () => setIsFs(Boolean(document.fullscreenElement));
    const onKeyDown = (e: KeyboardEvent) => {
      wakeControls();
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepScene(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepScene(-1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'f' || e.key === 'F') {
        void toggleFs();
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [stepScene, toggleFs, wakeControls]);

  const isPlayTvActive =
    playEnabled &&
    (scene === 'play_questions' || scene === 'play_tiebreak' || scene === 'play_podium');

  const activeSceneIndex = Math.max(
    1,
    sceneOptions.findIndex((o) => o.id === scene) + 1,
  );
  const spotlightPhoto = photos[spotlightIndex % Math.max(1, photos.length)];

  // Colores Luxury Light para controles (marfil translúcido, champagne y oro)
  const controlBarClass = palette.isLight
    ? 'border-[#D9C8B3] bg-[#FFFDFA]/94 text-[#68574A]'
    : 'border-[#B99A65]/45 bg-[#322922]/92 text-[#FFF8ED]';
  const controlMutedLinkClass = palette.isLight
    ? 'text-[#68574A]/85 hover:text-[#4B3D33]'
    : 'text-[#FFF8ED]/85 hover:text-[#FFF8ED]';
  const controlActiveChipClass = palette.isLight
    ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#4B3D33] shadow-sm'
    : 'border border-[#D5B575] bg-[#D5B575] text-[#2A221C] shadow-sm';
  const controlIdleChipClass = palette.isLight
    ? 'text-[#68574A] hover:bg-[#EDE2D2]/60 hover:text-[#4B3D33]'
    : 'text-[#FFF8ED]/85 hover:bg-white/10 hover:text-[#FFF8ED]';
  const controlIconBtnClass = palette.isLight
    ? 'text-[#68574A] hover:bg-[#EDE2D2]/70'
    : 'text-[#FFF8ED]/90 hover:bg-white/12';

  const cardSurfaceStyle = palette.isLight
    ? {
        backgroundColor: 'rgba(255, 252, 246, 0.86)',
        borderColor: `${palette.accent}55`,
        color: palette.text,
      }
    : {
        backgroundColor: 'rgba(18, 16, 15, 0.52)',
        borderColor: `${palette.accent}42`,
        color: palette.text,
      };

  return (
    <div
      ref={rootRef}
      onMouseMove={wakeControls}
      onTouchStart={wakeControls}
      onPointerDown={wakeControls}
      className="relative flex h-screen w-screen flex-col justify-between overflow-hidden select-none"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      {/* Sello discreto superior de demostración */}
      <div className="pointer-events-none fixed left-6 top-4 z-50 hidden sm:block">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] backdrop-blur-md"
          style={{
            backgroundColor: palette.isLight ? 'rgba(251,245,233,0.86)' : 'rgba(18,16,15,0.68)',
            borderColor: `${palette.accent}66`,
            color: palette.isLight ? '#6E5839' : palette.soft,
          }}
        >
          <Sparkles className="h-3 w-3" style={{ color: palette.accent }} />
          Demostración 16:9 · {palette.label}
        </span>
      </div>

      {/* ESCENAS DE AUREVIA PLAY TV 16:9 OFICIAL */}
      {isPlayTvActive ? (
        <div className="absolute inset-0">
          <PlayV2TvPage slugOverride={resolvedSlug} embeddedInDemo paletteOverride={palette} />
        </div>
      ) : (
        /* ESCENAS AUDIOVISUALES DE AUREVIA LIVE 16:9 */
        <div
          className="relative flex flex-1 flex-col justify-between p-6 pt-12 sm:p-12 sm:pt-14"
          style={{
            background: palette.isLight
              ? `radial-gradient(circle at 50% 0%, #FFFFFF 0%, ${palette.bg} 55%, ${palette.secondary}66 100%)`
              : `radial-gradient(circle at 50% 0%, ${palette.secondary}88 0%, ${palette.bg} 68%, #100E0D 100%)`,
          }}
        >
          {/* Marco arquitectónico metálico sutil + luz focalizada */}
          <div
            className="pointer-events-none absolute inset-4 rounded-[2rem] border sm:inset-5"
            style={{ borderColor: `${palette.accent}35` }}
          />
          <div
            className="pointer-events-none absolute left-1/2 top-0 h-[45vh] w-[55vw] -translate-x-1/2 rounded-full blur-3xl"
            style={{ background: `radial-gradient(circle, ${palette.accent}22 0%, transparent 70%)` }}
          />

          {/* Cabecera editorial 16:9 */}
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <p
                className="text-[11px] font-bold uppercase tracking-[0.3em]"
                style={{ color: palette.accent }}
              >
                Aurevia Live · Proyección 16:9
              </p>
              <p
                className="mt-0.5 text-2xl font-semibold sm:text-3xl"
                style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
              >
                {def.coupleOrHonoree}
              </p>
            </div>

            {qrDataUrl && (
              <div
                className="hidden items-center gap-3 rounded-2xl border p-2.5 backdrop-blur-md md:flex"
                style={cardSurfaceStyle}
              >
                <div className="px-2 text-right">
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.22em]"
                    style={{ color: palette.accent }}
                  >
                    Participa en vivo
                  </p>
                  <p className="text-xs opacity-80">Escanea con tu celular</p>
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
                    borderColor: `${palette.accent}66`,
                    color: palette.accent,
                    backgroundColor: `${palette.accent}12`,
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {def.config.title || def.categoryLabel}
                </span>
                <h1
                  className="text-5xl font-semibold leading-[1.05] sm:text-7xl"
                  style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
                >
                  {def.coupleOrHonoree}
                </h1>
                <p className="max-w-xl text-base opacity-80 sm:text-lg">
                  {def.config.subtitle ||
                    'Comparte tus fotografías, dedica unas palabras y vive cada momento de nuestra celebración.'}
                </p>
                <p
                  className="text-xs font-semibold uppercase tracking-[0.24em] opacity-70"
                  style={{ color: palette.isLight ? '#786248' : palette.soft }}
                >
                  {def.dateLabel} · {def.cityLabel}
                </p>
              </div>

              <div className="hidden lg:col-span-5 lg:flex lg:justify-end">
                <div
                  className="aspect-[4/5] w-80 overflow-hidden rounded-[2rem] border-2 shadow-2xl"
                  style={{ borderColor: `${palette.accent}88` }}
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

          {/* 2. PRESENTACIÓN DE FOTOGRAFÍAS (SPOTLIGHT EDITORIAL) */}
          {scene === 'photo_spotlight' && spotlightPhoto && (
            <div className="relative z-10 my-auto mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div
                  className="relative aspect-[16/10] overflow-hidden rounded-[2rem] border-2 shadow-2xl"
                  style={{ borderColor: `${palette.accent}70` }}
                >
                  <img
                    src={spotlightPhoto.thumbUrl || def.coverPhotoUrl}
                    alt={spotlightPhoto.participantName}
                    className="h-full w-full object-cover transition-transform duration-1000 motion-reduce:transition-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between text-white">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.24em] text-amber-200">
                        Capturado en vivo
                      </p>
                      <p
                        className="mt-0.5 text-2xl font-semibold sm:text-3xl"
                        style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
                      >
                        {spotlightPhoto.participantName}
                      </p>
                    </div>
                    {spotlightPhoto.tableLabel && (
                      <span className="rounded-full border border-white/25 bg-black/45 px-3 py-1 text-xs backdrop-blur-md">
                        {spotlightPhoto.tableLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-4 lg:col-span-4">
                <p
                  className="text-xs font-bold uppercase tracking-[0.26em]"
                  style={{ color: palette.accent }}
                >
                  Recuerdo en pantalla
                </p>
                <p
                  className="text-2xl italic leading-relaxed sm:text-3xl"
                  style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
                >
                  “{spotlightPhoto.caption || 'Un instante inolvidable compartido con quienes más queremos.'}”
                </p>
                <div className="flex items-center gap-2 pt-2 text-xs opacity-75">
                  <Heart className="h-4 w-4" style={{ color: palette.accent }} />
                  <span>{spotlightPhoto.reactionsCount} reacciones en el salón</span>
                </div>
              </div>
            </div>
          )}

          {/* 3. MOSAICO FOTOGRÁFICO EN VIVO */}
          {scene === 'live_mosaic' && (
            <div className="relative z-10 my-auto mx-auto grid w-full max-w-6xl grid-cols-2 gap-4 sm:grid-cols-3">
              {photos.slice(0, 6).map((p) => (
                <div
                  key={p.id}
                  className="relative aspect-[16/10] overflow-hidden rounded-2xl border shadow-xl"
                  style={{ borderColor: `${palette.accent}40` }}
                >
                  {p.thumbUrl && (
                    <img
                      src={p.thumbUrl}
                      alt={p.participantName}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = def.coverPhotoUrl;
                      }}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                  <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{p.participantName}</p>
                      {p.tableLabel && (
                        <p className="truncate text-[10px] text-white/75">{p.tableLabel}</p>
                      )}
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-rose-200">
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
                  className="rounded-3xl border p-7 shadow-xl backdrop-blur-md"
                  style={cardSurfaceStyle}
                >
                  <p
                    className="text-2xl italic leading-relaxed sm:text-3xl"
                    style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
                  >
                    “{d.messageText}”
                  </p>
                  <p
                    className="mt-4 text-xs font-bold uppercase tracking-[0.22em]"
                    style={{ color: palette.accent }}
                  >
                    {d.authorName}
                    {d.tableLabel ? ` · ${d.tableLabel}` : ''}
                  </p>
                </article>
              ))}
            </div>
          )}

          {/* 5. DESPEDIDA CEREMONIAL */}
          {scene === 'farewell' && (
            <div className="relative z-10 my-auto mx-auto flex max-w-4xl flex-col items-center text-center">
              <div
                className="mb-6 h-28 w-28 overflow-hidden rounded-full border-2 shadow-2xl sm:h-36 sm:w-36"
                style={{ borderColor: palette.accent }}
              >
                <img
                  src={def.coverPhotoUrl}
                  alt={def.coupleOrHonoree}
                  className="h-full w-full object-cover"
                />
              </div>
              <p
                className="text-xs font-bold uppercase tracking-[0.32em]"
                style={{ color: palette.accent }}
              >
                Gracias por celebrar juntos
              </p>
              <h2
                className="mt-2 text-4xl font-semibold sm:text-6xl"
                style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
              >
                {def.coupleOrHonoree}
              </h2>
              <p className="mt-4 max-w-xl text-base opacity-80 sm:text-lg">
                Todas las fotografías y dedicatorias de esta noche quedarán guardadas en nuestro álbum privado de Aurevia.
              </p>
            </div>
          )}

          <div className="h-14" />
        </div>
      )}

      {/* BARRA FLOTANTE ADAPTATIVA DE NAVEGACIÓN DE ESCENAS 16:9 */}
      <div
        className={`fixed inset-x-0 bottom-3 z-50 mx-auto flex max-w-7xl flex-col items-center gap-2 px-3 transition-all duration-300 lg:flex-row lg:justify-between ${
          controlsVisible
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        {(() => {
          const resolvedReturn = resolveContextualReturn(
            searchParams,
            HOME_SECTION_ROUTES.live,
          );
          return (
        <div
          className={`flex flex-wrap items-center gap-2 rounded-full border px-3.5 py-1.5 shadow-xl backdrop-blur-xl ${controlBarClass}`}
        >
          {resolvedReturn.requiresDocumentNavigation ? (
            <a
              href={resolvedReturn.href}
              className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-80"
            >
              <ArrowLeft className="h-3.5 w-3.5" style={{ color: palette.accent }} />
              <span>{resolvedReturn.label}</span>
            </a>
          ) : (
            <Link
              to={resolvedReturn.href}
              className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-80"
            >
              <ArrowLeft className="h-3.5 w-3.5" style={{ color: palette.accent }} />
              <span>{resolvedReturn.label}</span>
            </Link>
          )}
          <span className="opacity-30">|</span>
          <Link to={appendReturnTo(isSignatureDemo ? SIGNATURE_DEMO.invitation : SLUG_TO_PORTAL_ROUTE[resolvedSlug], resolvedReturn.href)} className={`text-xs font-medium ${controlMutedLinkClass}`}>
            Invitación
          </Link>
          <Link
            to={appendReturnTo(isSignatureDemo ? SIGNATURE_DEMO.social : `/social/${resolvedSlug}`, resolvedReturn.href)}
            className={`inline-flex items-center gap-1 text-xs font-medium ${controlMutedLinkClass}`}
          >
            <Camera className="h-3 w-3" style={{ color: palette.accent }} />
            <span>Fotos y recuerdos</span>
          </Link>
          {playEnabled && (
            <Link
              to={appendReturnTo(isSignatureDemo ? SIGNATURE_DEMO.play : `/play/${resolvedSlug}`, resolvedReturn.href)}
              className={`inline-flex items-center gap-1 text-xs font-medium ${controlMutedLinkClass}`}
            >
              <Gamepad2 className="h-3 w-3" style={{ color: palette.accent }} />
              <span>Jugar</span>
            </Link>
          )}
        </div>
          );
        })()}

        <div
          className={`play-no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border p-1.5 shadow-xl backdrop-blur-xl ${controlBarClass}`}
        >
          <span className="hidden px-2 text-[10px] font-bold uppercase tracking-[0.18em] opacity-65 sm:inline">
            {activeSceneIndex}/{sceneOptions.length}
          </span>

          <button
            type="button"
            onClick={() => stepScene(-1)}
            className={`rounded-full p-1.5 transition ${controlIconBtnClass}`}
            title="Escena anterior (←)"
            aria-label="Escena anterior"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
              isPlaying ? controlActiveChipClass : controlIdleChipClass
            }`}
            title="Reproducir o pausar rotación automática (Espacio)"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlaying ? 'Pausar' : 'Auto'}</span>
          </button>

          <button
            type="button"
            onClick={() => stepScene(1)}
            className={`rounded-full p-1.5 transition ${controlIconBtnClass}`}
            title="Siguiente escena (→)"
            aria-label="Siguiente escena"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <span className="opacity-25">|</span>

          {sceneOptions.map((opt) => {
            const active = scene === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  handleSelectScene(opt.id);
                }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                  active ? controlActiveChipClass : controlIdleChipClass
                }`}
              >
                {opt.label}
              </button>
            );
          })}

          {playEnabled && scene === 'play_questions' && (
            <>
              <span className="px-1 opacity-25">|</span>
              <button
                type="button"
                onClick={() => openQuestionsScene(questionSubMode === 'open' ? 'results' : 'open')}
                className="shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition"
                style={{
                  backgroundColor: palette.accent,
                  color: '#191614',
                }}
              >
                {questionSubMode === 'open' ? 'Revelar resultados' : 'Ver pregunta activa'}
              </button>
              <button
                type="button"
                onClick={() => openQuestionsScene('dilemma')}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                  questionSubMode === 'dilemma' ? controlActiveChipClass : controlIdleChipClass
                }`}
              >
                Dilema y %
              </button>
            </>
          )}

          {playEnabled && scene === 'play_tiebreak' && (
            <button
              type="button"
              onClick={() => {
                if (
                  !playSession.state.activeTiebreakDisplay ||
                  playSession.state.activeTiebreakDisplay.step === 'resolved'
                ) {
                  playSession.seedTieScenarioDemo(def.coverPhotoUrl);
                } else {
                  playSession.executeTiebreakDraw();
                }
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition"
              style={{
                backgroundColor: palette.accent,
                color: '#191614',
              }}
            >
              <Shuffle className="h-3 w-3" />
              <span>
                {playSession.state.activeTiebreakDisplay &&
                playSession.state.activeTiebreakDisplay.step !== 'resolved'
                  ? 'Selección aleatoria'
                  : 'Repetir empate'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAmbientMode((m) => (m === 'light' ? 'dim' : 'light'))}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition ${controlIdleChipClass}`}
            title="Adaptar luminosidad de proyección"
            aria-label="Adaptar luminosidad de proyección"
          >
            {ambientMode === 'light' ? (
              <Sun className="h-3.5 w-3.5" style={{ color: palette.accent }} />
            ) : (
              <Moon className="h-3.5 w-3.5" style={{ color: palette.accent }} />
            )}
            <span className="hidden xl:inline">
              {ambientMode === 'light' ? 'Clara' : 'Tenue'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleResetDemoScreen}
            className={`rounded-full p-1.5 transition ${controlIconBtnClass}`}
            title="Reiniciar pantalla de ejemplo"
            aria-label="Reiniciar pantalla de ejemplo"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => void toggleFs()}
            className={`rounded-full p-1.5 transition ${controlIconBtnClass}`}
            title="Pantalla completa (F)"
            aria-label="Pantalla completa"
          >
            {isFs ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

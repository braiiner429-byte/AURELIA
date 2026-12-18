/**
 * PlayV2GuestPortal — Aurevia Play V2 Signature Experience (Mobile-First Guest Hub)
 * Ruta demo: /demo/play
 * Exclusivamente local. No publicar en Netlify.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Crown,
  Layers,
  Lock,
  LogOut,
  MonitorPlay,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { StylePresetId } from '@/lib/stylePresets';
import { AureviaBrand, AureviaDiamond } from '@/components/brand';
import { appendReturnTo, HOME_SECTION_ROUTES, resolveContextualReturn } from '@/lib/demoReturnNavigation';
import {
  createDefaultPlayV2Config,
  PLAY_V2_DEMO_PROFILES,
  PLAY_V2_GAME_META,
  PLAY_V2_OFFICIAL_ORDER,
  type PlayV2Config,
  type PlayV2GameKey,
  type PlayV2MissionKey,
} from '../types';
import { getParticipantGameProgress } from '../playV2LocalEngine';
import { projectPublicPlayConfig } from '../localEventStore';
import { useResolvedPlayEvent } from '../eventResolver';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';
import { resolvePlayV2Theme } from '../themeAdapter';
import { playV2Sound } from '../soundEffects';
import {
  PlayV2TriviaGame,
  PlayV2DilemmaGame,
  PlayV2FourMomentsGame,
  PlayV2SecretMessageGame,
  PlayV2PodiumDisplay,
} from '../components/PlayV2GameViews';
import {
  SignatureAmbientField,
  SignatureEditorialDivider,
  SignatureMonogramCrest,
  SignaturePodiumMedallion,
} from '../components/SignaturePrimitives';

type GuestTab = 'inicio' | 'juegos' | 'ranking' | 'perfil';
type EntryPhase = 'cover' | 'register';
type DemoShowcaseKey = PlayV2GameKey | 'finale';

const DEMO_SAMPLE_MISSION_PHOTOS: Record<PlayV2MissionKey, string> = {
  protagonist: '/images/editorial/demo-wedding-cover.jpg',
  my_people: '/images/editorial/hero-celebration.jpg',
  new_connection: '/images/steps/step-4-disfruta.jpg',
  hora_loca: '/images/demo/xv-glam-closing.jpg',
};

const DEMO_CARDS_SPEC: ReadonlyArray<{
  key: DemoShowcaseKey;
  title: string;
  oneLineDescription: string;
  instructions: string;
  coverUrl: string;
  badge: string;
}> = [
  {
    key: 'trivia',
    title: '¿Cuánto me conoces?',
    oneLineDescription:
      'Responde tres preguntas de ejemplo sobre la historia de los protagonistas y suma puntos por racha.',
    instructions:
      'Instrucciones: elige una de las 4 opciones y pulsa «Confirmar respuesta» para ver al instante el resultado y pasar a la siguiente pregunta (3 en total).',
    coverUrl: '/images/editorial/demo-wedding-cover.jpg',
    badge: '3 preguntas de ejemplo',
  },
  {
    key: 'dilemma',
    title: 'El gran dilema',
    oneLineDescription:
      'Elige entre dos opciones enfrentadas, descubre los porcentajes del salón y conoce la respuesta oficial.',
    instructions:
      'Instrucciones: selecciona una opción y pulsa «Sellar mi predicción» para revelar de inmediato los porcentajes simulados del salón y el veredicto oficial (2 dilemas).',
    coverUrl: '/images/editorial/hero-celebration.jpg',
    badge: '2 dilemas + porcentajes',
  },
  {
    key: 'four_moments',
    title: 'Cuatro momentos',
    oneLineDescription:
      'Completa las cuatro misiones con fotografías de ejemplo o con tu cámara y descarga el collage oficial.',
    instructions:
      'Instrucciones: pulsa «Usar fotografía de ejemplo» en cada misión (o «Completar las 4 con fotos de ejemplo») para desbloquear y previsualizar el collage descargable.',
    coverUrl: '/images/steps/step-4-disfruta.jpg',
    badge: '4 misiones + collage',
  },
  {
    key: 'secret_message',
    title: 'El mensaje secreto',
    oneLineDescription:
      'Ordena las palabras de una frase de agradecimiento para abrir la carta sellada de los anfitriones.',
    instructions:
      'Instrucciones: toca cada palabra en orden (o usa «Ordenar ejemplo») y pulsa «Verificar dedicatoria» para desplegar la carta oficial.',
    coverUrl: '/images/steps/step-5-conserva.jpg',
    badge: 'Frase de gratitud',
  },
  {
    key: 'finale',
    title: 'Gran final',
    oneLineDescription:
      'Explora con participantes simulados cómo se detecta un empate, se ejecuta la selección aleatoria y se revela el podio.',
    instructions:
      'Instrucciones: utiliza los botones superiores para simular un empate en el 1° puesto, ejecutar el sorteo aleatorio transparente y abrir el podio cinematográfico.',
    coverUrl: '/images/demo/xv-glam-closing.jpg',
    badge: 'Empate · Sorteo · Podio',
  },
];

const DEMO_SCREEN_ROUTES: Record<string, string> = {
  'valeria-alejandro': '/boda/pantalla',
  'boda-valeria-alejandro': '/boda/pantalla',
  'xv-isabella': '/xv/pantalla',
  'cumpleanos-golden-night': '/cumpleanos/pantalla',
  'baby-shower-emma': '/demo/baby-shower-emma/screen',
  'graduacion-valentina': '/demo/graduacion/pantalla',
  'aurevia-business-summit-2027': '/demo/corporativo/pantalla',
};

function buildCommercialDemoPlayConfig(raw: PlayV2Config): PlayV2Config {
  const baseQuestions = raw.trivia.questions.slice(0, 3).map((q, idx) => ({
    ...q,
    prompt: q.prompt.replace(/^Pregunta Final \(×2\):\s*/i, ''),
    correctConfirmed: true,
    id: q.id || `demo-tr-${idx + 1}`,
  }));

  const fallbackPhotos: Array<[string, string]> = [
    ['/images/editorial/demo-wedding-cover.jpg', '/images/editorial/hero-celebration.jpg'],
    ['/images/steps/step-2-personalizamos.jpg', '/images/steps/step-4-disfruta.jpg'],
  ];

  const baseDilemmas = raw.dilemma.items.slice(0, 2).map((d, idx) => ({
    ...d,
    optionAPhotoUrl: d.optionAPhotoUrl || fallbackPhotos[idx]?.[0],
    optionBPhotoUrl: d.optionBPhotoUrl || fallbackPhotos[idx]?.[1],
    officialConfirmed: true,
    explanation:
      d.explanation ||
      'Los anfitriones dejaron sellada esta respuesta antes de comenzar la recepción.',
  }));

  return {
    ...raw,
    enabled: true,
    preparationStatus: 'ready',
    autoUnlockEnabled: false,
    trivia: {
      ...raw.trivia,
      questions: baseQuestions,
    },
    dilemma: {
      ...raw.dilemma,
      items: baseDilemmas,
    },
  };
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function PlayV2GuestPortal({
  slugOverride,
  embeddedInDemo = false,
}: {
  slugOverride?: string;
  embeddedInDemo?: boolean;
} = {}) {
  const { eventSlug: routeSlug } = useParams<{ eventSlug?: string }>();
  const eventSlug = slugOverride ?? routeSlug;
  const [searchParams] = useSearchParams();
  const urlPreset = searchParams.get('preset') as StylePresetId | null;
  const prefilledGuest = searchParams.get('guest');
  const prefilledTable = searchParams.get('table');

  const isRealEventRoute = Boolean(eventSlug);
  const resolvedEvent = useResolvedPlayEvent(eventSlug);
  const localEvent = resolvedEvent.event;
  const effectiveSlug = isRealEventRoute ? eventSlug! : 'xv-isabella';
  const coverSeenKey = `aurevia_play_v2_cover_seen_${effectiveSlug}`;
  const unlockCelebratedKey = `aurevia_play_v2_celebrated_${effectiveSlug}`;
  const requestedTab = searchParams.get('tab') as GuestTab | null;
  const forceRealRulesMode = searchParams.get('real') === '1';
  const requestedDemoGame = !isRealEventRoute && !forceRealRulesMode
    ? PLAY_V2_OFFICIAL_ORDER.find((game) => game === searchParams.get('juego'))
    : undefined;

  const isIsolatedDemoEvent =
    !forceRealRulesMode &&
    (!isRealEventRoute ||
      resolvedEvent.source === 'demo_catalog' ||
      localEvent?.id === 'local-valeria-alejandro');

  // Inicializar perfil base (usa el evento real cuando existe :eventSlug, o demo comercial recortada a 3 preguntas + 2 dilemas)
  const baseConfig = useMemo(() => {
    const raw = isRealEventRoute
      ? localEvent?.config.playV2 ??
        createDefaultPlayV2Config('Anfitriones', 'Celebración Aurevia', { enabled: false })
      : createDefaultPlayV2Config('Isabella Restrepo', 'Mis XV Años', { enabled: true });

    return isIsolatedDemoEvent ? buildCommercialDemoPlayConfig(raw) : raw;
  }, [isIsolatedDemoEvent, isRealEventRoute, localEvent?.config.playV2]);

  const realDateLabel = useMemo(() => {
    if (localEvent?.config.eventDate) {
      return new Date(localEvent.config.eventDate).toLocaleDateString('es-CO', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
    return 'Noche de Celebración';
  }, [localEvent?.config.eventDate]);

  const session = usePlayV2LocalSession({
    slug: effectiveSlug,
    eventTitle: isRealEventRoute
      ? localEvent?.config.title || localEvent?.title || 'Celebración Aurevia'
      : 'XV de Isabella',
    honorees: isRealEventRoute
      ? localEvent?.config.honorees || 'Anfitriones'
      : 'Isabella Restrepo',
    eventDateLabel: isRealEventRoute ? realDateLabel : 'Sábado · Noche de Gala',
    config: baseConfig,
    pausedPolling: isRealEventRoute && resolvedEvent.status !== 'ready',
  });

  const { state, myParticipant, myProgress, unlockStatus, leaderboard, podiumEvaluation } = session;

  // Sincronizar preset por URL únicamente en ruta demo (/demo/play)
  useEffect(() => {
    if (
      !isRealEventRoute &&
      urlPreset &&
      PLAY_V2_DEMO_PROFILES[urlPreset] &&
      state.demoPresetId !== urlPreset
    ) {
      session.setDemoPreset(urlPreset);
    }
  }, [isRealEventRoute, urlPreset, state.demoPresetId, session]);

  const activePresetId = (
    isRealEventRoute
      ? localEvent?.config.stylePresetId ?? 'romantic_ivory'
      : urlPreset && PLAY_V2_DEMO_PROFILES[urlPreset]
        ? urlPreset
        : state.demoPresetId ?? 'royal_emerald'
  ) as StylePresetId;

  const activeProfile = useMemo(() => {
    if (isRealEventRoute && localEvent) {
      const presetFallback =
        PLAY_V2_DEMO_PROFILES[activePresetId] ?? PLAY_V2_DEMO_PROFILES.romantic_ivory;
      return {
        presetId: activePresetId,
        label: localEvent.title,
        occasionTag: localEvent.config.playV2?.standaloneMode
          ? 'Experiencia Interactiva'
          : localEvent.config.title || 'Celebración Especial',
        eventTitle: localEvent.config.title || localEvent.title,
        honorees: localEvent.config.honorees || localEvent.title,
        monogram: localEvent.config.monogram || presetFallback.monogram,
        eventDateLabel: realDateLabel,
        heroImageUrl: presetFallback.heroImageUrl,
      };
    }
    return PLAY_V2_DEMO_PROFILES[activePresetId] ?? PLAY_V2_DEMO_PROFILES.royal_emerald;
  }, [activePresetId, isRealEventRoute, localEvent, realDateLabel]);

  // Configuración autoritativa vs Proyección pública con respuestas ocultas antes de revelar (Sección 28)
  const authoritativeConfig = useMemo(() => {
    const raw = isRealEventRoute
      ? localEvent?.config.playV2 ??
        createDefaultPlayV2Config(activeProfile.honorees, activeProfile.occasionTag, {
          enabled: false,
        })
      : createDefaultPlayV2Config(activeProfile.honorees, activeProfile.occasionTag, {
          enabled: true,
        });
    return isIsolatedDemoEvent ? buildCommercialDemoPlayConfig(raw) : raw;
  }, [
    activeProfile.honorees,
    activeProfile.occasionTag,
    isIsolatedDemoEvent,
    isRealEventRoute,
    localEvent?.config.playV2,
  ]);

  const config = useMemo(
    () => projectPublicPlayConfig(authoritativeConfig, state),
    [authoritativeConfig, state],
  );

  const theme = useMemo(() => {
    if (isRealEventRoute && localEvent) {
      const resolved = resolvePlayV2Theme(localEvent.config, config, activePresetId);
      return {
        ...resolved,
        heroImageUrl: activeProfile.heroImageUrl,
        occasionTag: activeProfile.occasionTag,
      };
    }
    const resolved = resolvePlayV2Theme(
      {
        title: activeProfile.eventTitle,
        honorees: activeProfile.honorees,
        monogram: activeProfile.monogram,
        stylePresetId: activePresetId,
      },
      config,
      activePresetId,
    );
    return {
      ...resolved,
      heroImageUrl: activeProfile.heroImageUrl,
      occasionTag: activeProfile.occasionTag,
    };
  }, [activeProfile, activePresetId, config, isRealEventRoute, localEvent]);

  // Estado de portada / intro omitible
  const [entryPhase, setEntryPhase] = useState<EntryPhase>(() => {
    try {
      return window.sessionStorage.getItem(coverSeenKey) === '1' ? 'register' : 'cover';
    } catch {
      return 'cover';
    }
  });
  const [introAnimating, setIntroAnimating] = useState<boolean>(() => entryPhase === 'cover');

  const [tab, setTab] = useState<GuestTab>(
    requestedTab && ['inicio', 'juegos', 'ranking', 'perfil'].includes(requestedTab)
      ? requestedTab
      : 'inicio',
  );
  const [selectedGameOverride, setSelectedGameOverride] = useState<PlayV2GameKey | null>(null);
  const [activeDemoCard, setActiveDemoCard] = useState<DemoShowcaseKey | null>(null);
  const launchedDemoGame = useRef<PlayV2GameKey>();
  const [soundMuted, setSoundMuted] = useState(false);

  // Registro sin fricción
  const [regName, setRegName] = useState(prefilledGuest ?? '');
  const [regTable, setRegTable] = useState(prefilledTable ?? '');
  const [regError, setRegError] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);

  // Revelación cinematográfica de desbloqueo (no repetitiva al recargar)
  const [unlockModalGame, setUnlockModalGame] = useState<PlayV2GameKey | null>(null);

  useEffect(() => {
    if (!introAnimating) return;
    const t = window.setTimeout(() => setIntroAnimating(false), 2100);
    return () => window.clearTimeout(t);
  }, [introAnimating]);

  // Si la invitación ya trae ?guest=... autorizado, no volver a pedir datos al pulsar entrar ni al llegar directo al registro
  useEffect(() => {
    if (
      resolvedEvent.status === 'ready' &&
      entryPhase === 'register' &&
      !myParticipant &&
      !editingProfile &&
      prefilledGuest &&
      prefilledGuest.trim().length >= 2
    ) {
      session.registerParticipant(prefilledGuest.trim(), prefilledTable?.trim() || undefined);
    }
  }, [
    editingProfile,
    entryPhase,
    myParticipant,
    prefilledGuest,
    prefilledTable,
    resolvedEvent.status,
    session,
  ]);

  // En demostraciones comerciales aisladas: acreditar invitado de prueba e iniciar sesión automáticamente sin esperas
  useEffect(() => {
    if (!isIsolatedDemoEvent) return;
    if (isRealEventRoute && resolvedEvent.status !== 'ready') return;

    if (!myParticipant && !editingProfile) {
      const demoName =
        prefilledGuest && prefilledGuest.trim().length >= 2
          ? prefilledGuest.trim()
          : 'Invitado de Prueba';
      const demoTable = prefilledTable?.trim() || 'Mesa 3 · Ejemplo';
      session.registerParticipant(demoName, demoTable);
    }

    if (state.status === 'idle') {
      session.startPlayV2();
      if (Object.keys(state.participants).length <= 1) {
        session.simulateLabParticipants({ count: 10, tieMode: 'none' });
      }
      session.setDemoAutoApprovePhotos(true);
    }
  }, [
    editingProfile,
    isIsolatedDemoEvent,
    isRealEventRoute,
    myParticipant,
    prefilledGuest,
    prefilledTable,
    resolvedEvent.status,
    session,
    state.participants,
    state.status,
  ]);

  const handleLaunchDemoCard = useCallback((cardKey: DemoShowcaseKey) => {
    setActiveDemoCard(cardKey);
    setTab('inicio');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (cardKey === 'finale') {
      session.seedTieScenarioDemo(theme.heroImageUrl || '/images/editorial/demo-wedding-cover.jpg');
      return;
    }

    // Si venía de Gran Final o el juego ya había cerrado, dejarlo abierto y listo para probar
    if (
      state.podiumRevealed ||
      state.activeTiebreakDisplay ||
      state.status === 'closed' ||
      (cardKey === 'trivia' && state.triviaCursor.phase === 'finished') ||
      (cardKey === 'dilemma' && state.dilemmaCursor.phase === 'finished') ||
      (cardKey === 'secret_message' && state.secretMessagePhase === 'revealed')
    ) {
      session.resetSingleGameInLab(cardKey);
    } else {
      session.unlockGameManually(cardKey);
      if (cardKey === 'trivia' && state.triviaCursor.phase !== 'open') {
        session.setTriviaStep(state.triviaCursor.questionIndex, 'open');
      }
      if (cardKey === 'dilemma' && state.dilemmaCursor.phase !== 'voting') {
        session.setDilemmaStep(state.dilemmaCursor.dilemmaIndex, 'voting');
      }
      if (cardKey === 'four_moments' && !state.horaLocaActive) {
        session.triggerHoraLoca();
      }
      if (cardKey === 'secret_message' && state.secretMessagePhase !== 'open') {
        session.setSecretMessagePhase('open');
      }
    }

    setSelectedGameOverride(cardKey);
  }, [session, state, theme.heroImageUrl]);

  useEffect(() => {
    if (!requestedDemoGame) {
      launchedDemoGame.current = undefined;
      return;
    }
    if (!myParticipant || state.status === 'idle' || launchedDemoGame.current === requestedDemoGame) return;

    launchedDemoGame.current = requestedDemoGame;
    handleLaunchDemoCard(requestedDemoGame);
  }, [handleLaunchDemoCard, myParticipant, requestedDemoGame, state.status]);

  const handleFullDemoReset = () => {
    const currentName = myParticipant?.displayName || 'Invitado de Prueba';
    const currentTable = myParticipant?.tableName || 'Mesa 3 · Ejemplo';
    session.resetPlayV2();
    setActiveDemoCard(null);
    setSelectedGameOverride(null);
    setTab('inicio');
    window.setTimeout(() => {
      session.registerParticipant(currentName, currentTable);
      session.startPlayV2();
      session.simulateLabParticipants({ count: 10, tieMode: 'none' });
      session.setDemoAutoApprovePhotos(true);
    }, 30);
  };

  const handleEnterFromCover = () => {
    try {
      window.sessionStorage.setItem(coverSeenKey, '1');
    } catch {
      // ignore
    }
    if (!myParticipant && prefilledGuest && prefilledGuest.trim().length >= 2) {
      session.registerParticipant(prefilledGuest.trim(), prefilledTable?.trim() || undefined);
      return;
    }
    setEntryPhase('register');
  };

  // Detectar nuevos juegos desbloqueados una única vez por sesión de navegador
  useEffect(() => {
    if (!myParticipant || state.status !== 'running') return;
    try {
      const raw = window.sessionStorage.getItem(unlockCelebratedKey);
      const seen: PlayV2GameKey[] = raw ? JSON.parse(raw) : [];
      const newlyUnlocked = unlockStatus.unlocked.filter((g) => !seen.includes(g));
      if (newlyUnlocked.length > 0) {
        const latest = newlyUnlocked[newlyUnlocked.length - 1];
        const updatedSeen = Array.from(new Set([...seen, ...unlockStatus.unlocked]));
        window.sessionStorage.setItem(unlockCelebratedKey, JSON.stringify(updatedSeen));
        // Mostrar transición breve solo si había visto antes el hub
        if (seen.length > 0) {
          setUnlockModalGame(latest);
          if (!soundMuted) {
            playV2Sound.playCue('unlock', config.soundEffectsEnabled);
          }
        }
      }
    } catch {
      // ignore
    }
  }, [
    unlockStatus.unlocked,
    myParticipant,
    state.status,
    soundMuted,
    config.soundEffectsEnabled,
    unlockCelebratedKey,
  ]);

  // Cuando el organizador cambia el juego en emisión, actualizar vista activa
  useEffect(() => {
    if (state.activeSpotlightGame) {
      setSelectedGameOverride(null);
    }
  }, [state.activeSpotlightGame]);

  const handleRegisterSubmit = () => {
    setRegError('');
    try {
      session.registerParticipant(regName, regTable || undefined);
      setEditingProfile(false);
    } catch (e: unknown) {
      setRegError(e instanceof Error ? e.message : 'Ingresa tu nombre para continuar.');
    }
  };

  if (isRealEventRoute && resolvedEvent.status === 'loading') {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0F1513] px-6 text-center text-[#FAF8F3]">
        <AureviaBrand variant="loader" tone="light" size="md" caption="Conectando con la celebración…" />
      </div>
    );
  }

  if (isRealEventRoute && resolvedEvent.status !== 'ready') {
    const errorTitle =
      resolvedEvent.status === 'not_published'
        ? 'Celebración en preparación'
        : resolvedEvent.status === 'play_disabled'
          ? 'Aurevia Play no habilitado'
          : resolvedEvent.status === 'connection_error'
            ? 'Error de conexión'
            : resolvedEvent.status === 'invalid_route'
              ? 'Ruta incorrecta'
              : 'Celebración no encontrada';

    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0F1513] px-6 text-center text-[#FAF8F3]">
        <Lock className="h-8 w-8 text-[#B99A61]" />
        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#B99A61]">
          Aurevia Play
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold">{errorTitle}</h1>
        <p className="mt-2 max-w-sm text-xs leading-relaxed text-white/75">
          {resolvedEvent.detailMessage ||
            'Verifica el código QR o el enlace compartido por los anfitriones del evento.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link
            to="/"
            className="rounded-full border border-[#B99A61]/50 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#B99A61]"
          >
            Volver a Aurevia
          </Link>
          {import.meta.env.DEV && (
            <Link
              to="/demo/play/lab"
              className="rounded-full bg-[#B99A61] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0F1513]"
            >
              Abrir Laboratorio Play
            </Link>
          )}
        </div>
      </div>
    );
  }

  /* ───────────────────────────────────────────────────────────────────────────
   * 1. PORTADA CINEMATOGRÁFICA (ENTRADA EXCLUSIVA CON INTRO BREVE OMITIBLE)
   * ─────────────────────────────────────────────────────────────────────────── */
  if (!myParticipant && entryPhase === 'cover') {
    return (
      <div
        className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden px-6 py-8"
        style={{
          backgroundColor: theme.stageBg,
          color: theme.stageText,
          fontFamily: `"${theme.fontBody}", sans-serif`,
        }}
      >
        {/* Imagen editorial de fondo con iluminación controlada */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={theme.heroImageUrl}
            alt=""
            className="anim-ken_burns h-full w-full object-cover opacity-35"
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, ${theme.stageBg}CC 0%, ${theme.stageBg}88 42%, ${theme.stageBg}F5 88%, ${theme.stageBg} 100%)`,
            }}
          />
          <div
            className="play-ambient-glow absolute left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
            style={{ backgroundColor: theme.stageSpotlight }}
          />
        </div>

        <SignatureAmbientField accentColor={theme.accentColor} />

        {/* Barra superior discreta */}
        <div className="relative z-10 flex items-center justify-between">
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.32em]"
            style={{ color: theme.accentColor }}
          >
            Aurevia Play
          </span>
          {introAnimating && (
            <button
              type="button"
              onClick={() => {
                setIntroAnimating(false);
                handleEnterFromCover();
              }}
              className="rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.18em] opacity-75 transition hover:opacity-100"
              style={{ border: `1px solid ${theme.stageBorder}` }}
            >
              Omitir intro
            </button>
          )}
        </div>

        {/* Punto focal dominante: Escudo + Homenajeado + Promesa comercial */}
        <div className="play-reveal relative z-10 mx-auto my-auto max-w-md text-center">
          <SignatureMonogramCrest
            monogram={theme.monogram}
            theme={theme}
            size="lg"
            onStage={true}
          />

          <p
            className="mt-6 text-[11px] font-semibold uppercase tracking-[0.28em]"
            style={{ color: theme.accentColor }}
          >
            {theme.occasionTag}
          </p>

          <h1
            className="mt-2 text-4xl font-semibold leading-[1.1] sm:text-5xl"
            style={{ fontFamily: theme.fontEditorial }}
          >
            {activeProfile.honorees}
          </h1>

          <p className="mt-2 text-xs uppercase tracking-[0.24em] opacity-70">
            {activeProfile.eventDateLabel}
          </p>

          <SignatureEditorialDivider accentColor={theme.accentColor} className="my-6" />

          <p
            className="mx-auto max-w-xs text-lg italic leading-relaxed sm:text-xl"
            style={{ fontFamily: theme.fontEditorial, color: 'rgba(250,248,243,0.92)' }}
          >
            Cuatro desafíos. Una celebración. Un campeón.
          </p>
        </div>

        {/* Acción principal de entrada */}
        <div className="play-reveal relative z-10 mx-auto w-full max-w-sm pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={handleEnterFromCover}
            className="group flex min-h-[54px] w-full items-center justify-center gap-3 rounded-full px-7 py-4 text-xs font-bold uppercase tracking-[0.22em] transition-all duration-200 active:scale-[0.99]"
            style={{
              backgroundColor: theme.accentColor,
              color: theme.accentButtonTextColor,
              boxShadow: `0 14px 36px rgba(0,0,0,0.45)`,
            }}
          >
            <span>Entrar a la experiencia</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    );
  }

  /* ───────────────────────────────────────────────────────────────────────────
   * 2. REGISTRO EDITORIAL SIN FRICCIÓN
   * ─────────────────────────────────────────────────────────────────────────── */
  if (!myParticipant) {
    return (
      <div
        className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden px-6 py-8"
        style={{
          backgroundColor: theme.backgroundColor,
          color: theme.textColor,
          fontFamily: `"${theme.fontBody}", sans-serif`,
        }}
      >
        <div
          className="pointer-events-none absolute -top-32 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full blur-3xl"
          style={{ backgroundColor: theme.ambientGlowColor }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setEntryPhase('cover')}
            className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-65 transition hover:opacity-100"
          >
            Portada
          </button>
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.26em]"
            style={{ color: theme.accentColor }}
          >
            Pase Personal
          </span>
        </div>

        <div className="play-reveal relative z-10 mx-auto my-auto w-full max-w-sm">
          <div className="text-center">
            <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="md" />
            <p
              className="mt-4 text-[10px] font-semibold uppercase tracking-[0.26em]"
              style={{ color: theme.accentColor }}
            >
              {activeProfile.eventTitle}
            </p>
            <h1
              className="mt-1.5 text-3xl font-semibold leading-tight sm:text-4xl"
              style={{ fontFamily: theme.fontEditorial }}
            >
              Tu acreditación para esta noche
            </h1>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: theme.mutedTextColor }}>
              Regístrate una sola vez para conservar tus puntos y recuerdos durante toda la velada.
            </p>
          </div>

          <div className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="guest-name-input"
                className="block text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: theme.accentColor }}
              >
                Tu nombre
              </label>
              <input
                id="guest-name-input"
                type="text"
                autoComplete="name"
                placeholder="Ej. Valeria Restrepo"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRegisterSubmit()}
                className="mt-1.5 w-full border-b bg-transparent px-1 py-3 text-lg font-medium outline-none transition-colors placeholder:opacity-35"
                style={{
                  fontFamily: theme.fontEditorial,
                  borderColor: regName.trim() ? theme.accentColor : theme.strongBorder,
                  color: theme.textColor,
                }}
              />
            </div>

            <div>
              <label
                htmlFor="guest-table-input"
                className="block text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: theme.mutedTextColor }}
              >
                Mesa o ubicación <span className="font-normal opacity-75">(opcional)</span>
              </label>
              <input
                id="guest-table-input"
                type="text"
                placeholder="Ej. Mesa 3 · Familia"
                value={regTable}
                onChange={(e) => setRegTable(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRegisterSubmit()}
                className="mt-1.5 w-full border-b bg-transparent px-1 py-2.5 text-base outline-none transition-colors placeholder:opacity-35"
                style={{
                  borderColor: theme.hairlineBorder,
                  color: theme.textColor,
                }}
              />
            </div>

            {regError && <p className="text-xs font-medium text-rose-500">{regError}</p>}

            <button
              type="button"
              onClick={handleRegisterSubmit}
              className="mt-3 flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full px-6 py-4 text-xs font-bold uppercase tracking-[0.22em] transition-all duration-200 active:scale-[0.99]"
              style={{
                backgroundColor: theme.primaryColor,
                color: theme.primaryButtonTextColor,
                boxShadow: theme.cardShadow,
              }}
            >
              <span>Comenzar experiencia</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative z-10 text-center text-[11px] opacity-55 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          Pase individual sincronizado en tiempo real
        </div>
      </div>
    );
  }

  /* ───────────────────────────────────────────────────────────────────────────
   * 3. PORTAL PRINCIPAL — SIGNATURE EXPERIENCE HUB
   * ─────────────────────────────────────────────────────────────────────────── */
  const participantId = myParticipant.id;
  const myRankIndex = leaderboard.findIndex((p) => p.id === participantId);
  const myRank = myRankIndex >= 0 ? myRankIndex + 1 : 0;
  const completedCount = myProgress?.completedCount ?? 0;

  // Juego activo: permite explorar otro capítulo ya desbloqueado o seguir la emisión principal
  const currentFeaturedGame: PlayV2GameKey | null =
    selectedGameOverride && unlockStatus.unlocked.includes(selectedGameOverride)
      ? selectedGameOverride
      : state.activeSpotlightGame && unlockStatus.unlocked.includes(state.activeSpotlightGame)
        ? state.activeSpotlightGame
        : unlockStatus.unlocked[unlockStatus.unlocked.length - 1] ?? null;

  // Regla estricta: mostrar cuenta regresiva SOLO si hay horario automático confirmado y corriendo
  const showConfirmedCountdown =
    config.autoUnlockEnabled &&
    state.status === 'running' &&
    Boolean(unlockStatus.nextLocked && unlockStatus.nextLocked.remainingMs > 0);

  return (
    <div
      className="relative min-h-[100dvh] pb-24"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        fontFamily: `"${theme.fontBody}", sans-serif`,
      }}
    >
      {/* Iluminación ambiental superior */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-64 opacity-70"
        style={{
          background: `radial-gradient(ellipse at top, ${theme.ambientGlowColor}, transparent 72%)`,
        }}
      />

      {/* Modal breve no bloqueante de Desbloqueo Cinematográfico */}
      {unlockModalGame && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-6"
          style={{ backgroundColor: 'rgba(8, 10, 10, 0.82)', backdropFilter: 'blur(8px)' }}
          onClick={() => setUnlockModalGame(null)}
        >
          <div
            className="play-reveal relative w-full max-w-sm overflow-hidden rounded-[30px] px-6 py-9 text-center"
            style={{
              background: `linear-gradient(160deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
              color: theme.stageText,
              border: `1.5px solid ${theme.accentColor}`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <SignatureAmbientField accentColor={theme.accentColor} />
            <div className="relative z-10">
              <p
                className="text-[10px] font-bold uppercase tracking-[0.28em]"
                style={{ color: theme.accentColor }}
              >
                {PLAY_V2_GAME_META[unlockModalGame].code} · Desbloqueado
              </p>
              <h3
                className="mt-2 text-3xl font-semibold"
                style={{ fontFamily: theme.fontEditorial }}
              >
                {PLAY_V2_GAME_META[unlockModalGame].title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed opacity-80">
                {PLAY_V2_GAME_META[unlockModalGame].subtitle}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedGameOverride(unlockModalGame);
                  setTab('inicio');
                  setUnlockModalGame(null);
                }}
                className="mt-6 w-full min-h-[48px] rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.2em]"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                }}
              >
                Participar ahora
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BARRA SUPERIOR DE DEMOSTRACIÓN COMERCIAL AISLADA (CON REGRESO Y REINICIO) */}
      {isIsolatedDemoEvent && (
        <div
          className="sticky top-0 z-40 border-b px-4 py-2.5 backdrop-blur-xl"
          style={{
            backgroundColor: theme.stageBg,
            color: theme.stageText,
            borderColor: theme.stageBorder,
          }}
        >
          <div className="mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {!embeddedInDemo && (() => {
                const resolvedReturn = resolveContextualReturn(searchParams, HOME_SECTION_ROUTES.play);
                return resolvedReturn.requiresDocumentNavigation ? (
                  <a
                    href={resolvedReturn.href}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white transition hover:border-[#B99A61] hover:bg-white/10"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
                    <span>{resolvedReturn.label}</span>
                  </a>
                ) : (
                  <Link
                    to={resolvedReturn.href}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white transition hover:border-[#B99A61] hover:bg-white/10"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
                    <span>{resolvedReturn.label}</span>
                  </Link>
                );
              })()}
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em]"
                style={{
                  backgroundColor: `${theme.accentColor}22`,
                  color: theme.accentColor,
                  border: `1px solid ${theme.accentColor}55`,
                }}
              >
                <Sparkles className="h-3 w-3" />
                Demostración · Datos simulados
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {!embeddedInDemo && (() => {
                const resolvedReturn = resolveContextualReturn(searchParams, HOME_SECTION_ROUTES.play);
                return (
                <>
                  <Link
                    to={appendReturnTo(`/social/${effectiveSlug === 'xv-isabella' ? 'xv-isabella' : effectiveSlug}`, resolvedReturn.href)}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/90 transition hover:bg-white/15"
                  >
                    <Camera className="h-3 w-3" style={{ color: theme.accentColor }} />
                    <span>Social</span>
                  </Link>
                  <Link
                    to={appendReturnTo(DEMO_SCREEN_ROUTES[effectiveSlug] ?? '/boda/pantalla', resolvedReturn.href)}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/90 transition hover:bg-white/15"
                  >
                    <MonitorPlay className="h-3 w-3" style={{ color: theme.accentColor }} />
                    <span>Pantalla 16:9</span>
                  </Link>
                </>
                );
              })()}
              <button
                type="button"
                onClick={handleFullDemoReset}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition hover:opacity-90"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                }}
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reiniciar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. CABECERA EDITORIAL (SIN CAJAS DE BACK-OFFICE) */}
      <header className="relative z-10 mx-auto max-w-xl px-5 pt-5 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="sm" />
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.24em]"
                style={{ color: theme.accentColor }}
              >
                {activeProfile.eventTitle}
              </p>
              <p className="text-xs opacity-75">
                {myParticipant.displayName}
                {myParticipant.tableName ? ` · ${myParticipant.tableName}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={soundMuted ? 'Activar sonido' : 'Silenciar sonido'}
              onClick={() => setSoundMuted((m) => !m)}
              className="flex h-9 w-9 items-center justify-center rounded-full transition"
              style={{
                backgroundColor: theme.elevatedSurfaceColor,
                border: `1px solid ${theme.hairlineBorder}`,
              }}
            >
              {soundMuted ? (
                <VolumeX className="h-4 w-4 opacity-60" />
              ) : (
                <Volume2 className="h-4 w-4" style={{ color: theme.accentColor }} />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-xl px-5 pt-2">
        {/* ═════════════════════════════════════════════════════════════════════
         * MODO DEMOSTRATIVO COMERCIAL OFICIAL (TARJETAS INDIVIDUALES SIN ESPERAS)
         * ═════════════════════════════════════════════════════════════════════ */}
        {isIsolatedDemoEvent && (tab === 'inicio' || tab === 'juegos') && (
          <div className="space-y-6">
            {activeDemoCard === null || tab === 'juegos' ? (
              <>
                <section className="pt-1">
                  <p
                    className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.26em]"
                    style={{ color: theme.accentColor }}
                  >
                    <AureviaDiamond behavior="glint" size={11} />
                    <span>Aurevia Play · Demostración Interactiva</span>
                  </p>
                  <h1
                    className="mt-1 text-3xl font-semibold leading-[1.15] sm:text-4xl"
                    style={{ fontFamily: theme.fontEditorial }}
                  >
                    Explora cada dinámica a tu ritmo
                  </h1>
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: theme.mutedTextColor }}>
                    Prueba individualmente cualquiera de los juegos oficiales y la Gran Final sin esperar tiempos de evento ni completar fases previas.
                  </p>
                  <SignatureEditorialDivider accentColor={theme.accentColor} className="mt-5" />
                </section>

                <div className="grid gap-4">
                  {DEMO_CARDS_SPEC.map((card) => {
                    const isDone =
                      card.key === 'trivia'
                        ? myProgress?.triviaDone
                        : card.key === 'dilemma'
                          ? myProgress?.dilemmaDone
                          : card.key === 'four_moments'
                            ? myProgress?.fourMomentsDone
                            : card.key === 'secret_message'
                              ? myProgress?.secretMessageDone
                              : state.podiumRevealed;

                    return (
                      <article
                        key={card.key}
                        className="group overflow-hidden rounded-[26px] transition-all duration-200"
                        style={{
                          backgroundColor: theme.elevatedSurfaceColor,
                          border: `1px solid ${isDone ? theme.accentColor : theme.strongBorder}`,
                          boxShadow: theme.cardShadow,
                        }}
                      >
                        <div className="relative aspect-[16/9] w-full overflow-hidden">
                          <img
                            src={card.coverUrl}
                            alt={card.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          <div
                            className="absolute inset-0"
                            style={{
                              background:
                                'linear-gradient(180deg, rgba(10,12,14,0.22) 0%, rgba(10,12,14,0.75) 100%)',
                            }}
                          />
                          <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
                            <span
                              className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] backdrop-blur-md"
                              style={{
                                backgroundColor: 'rgba(10,12,14,0.68)',
                                color: theme.accentColor,
                                border: `1px solid ${theme.accentColor}55`,
                              }}
                            >
                              {card.badge}
                            </span>
                            {isDone && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                <CheckCircle2 className="h-3 w-3" />
                                Probado
                              </span>
                            )}
                          </div>
                          <div className="absolute bottom-3.5 left-4 right-4 text-white">
                            <h2
                              className="text-2xl font-semibold leading-tight sm:text-3xl"
                              style={{ fontFamily: theme.fontEditorial }}
                            >
                              {card.title}
                            </h2>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                          <p className="text-xs leading-relaxed sm:text-sm" style={{ color: theme.mutedTextColor }}>
                            {card.oneLineDescription}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleLaunchDemoCard(card.key)}
                            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition hover:opacity-95 active:scale-[0.99]"
                            style={{
                              backgroundColor: theme.primaryColor,
                              color: theme.primaryButtonTextColor,
                            }}
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>Probar juego</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="space-y-4">
                {/* Navegación interna de la demostración individual */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveDemoCard(null)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
                    style={{
                      backgroundColor: theme.elevatedSurfaceColor,
                      border: `1px solid ${theme.strongBorder}`,
                    }}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
                    <span>Todos los juegos</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (activeDemoCard === 'finale') {
                        session.seedTieScenarioDemo(
                          theme.heroImageUrl || '/images/editorial/demo-wedding-cover.jpg',
                        );
                      } else {
                        session.resetSingleGameInLab(activeDemoCard);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
                    style={{
                      border: `1px solid ${theme.accentColor}66`,
                      color: theme.accentColor,
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reiniciar juego</span>
                  </button>
                </div>

                {/* Instrucciones breves antes de comenzar */}
                {(() => {
                  const spec = DEMO_CARDS_SPEC.find((c) => c.key === activeDemoCard);
                  if (!spec) return null;
                  return (
                    <div
                      className="rounded-2xl px-4 py-3 text-xs leading-relaxed"
                      style={{
                        backgroundColor: `${theme.accentColor}14`,
                        border: `1px solid ${theme.accentColor}45`,
                      }}
                    >
                      <strong style={{ color: theme.accentColor }}>{spec.title} · </strong>
                      <span>{spec.instructions}</span>
                    </div>
                  );
                })()}

                {/* Renderizado 100% sobre componentes oficiales */}
                {activeDemoCard === 'trivia' && (
                  <PlayV2TriviaGame
                    state={state}
                    config={config}
                    participant={myParticipant}
                    onSubmitAnswer={(qId, idx) =>
                      session.submitTriviaAnswer(participantId, qId, idx)
                    }
                    theme={theme}
                    demoControls={{
                      onAfterAnswer: () => {
                        session.simulateResponsesForCurrentRound();
                        session.setTriviaStep(state.triviaCursor.questionIndex, 'reveal');
                      },
                      hasNext:
                        state.triviaCursor.questionIndex < config.trivia.questions.length - 1,
                      onNextQuestion: () => {
                        const nextIdx = Math.min(
                          state.triviaCursor.questionIndex + 1,
                          config.trivia.questions.length - 1,
                        );
                        session.setTriviaStep(nextIdx, 'open');
                      },
                      onBackToHub: () => setActiveDemoCard(null),
                      onResetGame: () => session.resetSingleGameInLab('trivia'),
                    }}
                  />
                )}

                {activeDemoCard === 'dilemma' && (
                  <PlayV2DilemmaGame
                    state={state}
                    config={config}
                    participant={myParticipant}
                    onSubmitVote={(dId, idx) =>
                      session.submitDilemmaVote(participantId, dId, idx)
                    }
                    theme={theme}
                    demoControls={{
                      onAfterVote: () => {
                        session.simulateResponsesForCurrentRound();
                        session.setDilemmaStep(state.dilemmaCursor.dilemmaIndex, 'reveal');
                      },
                      hasNext: state.dilemmaCursor.dilemmaIndex < config.dilemma.items.length - 1,
                      onNextDilemma: () => {
                        const nextIdx = Math.min(
                          state.dilemmaCursor.dilemmaIndex + 1,
                          config.dilemma.items.length - 1,
                        );
                        session.setDilemmaStep(nextIdx, 'voting');
                      },
                      onBackToHub: () => setActiveDemoCard(null),
                      onResetGame: () => session.resetSingleGameInLab('dilemma'),
                    }}
                  />
                )}

                {activeDemoCard === 'four_moments' && (
                  <PlayV2FourMomentsGame
                    slug={effectiveSlug}
                    state={state}
                    config={config}
                    participant={myParticipant}
                    onUploadMissionPhoto={(mk, url, frame, auto) =>
                      session.submitMomentPhoto(
                        participantId,
                        mk,
                        url,
                        frame,
                        auto ?? state.demoAutoApprovePhotos ?? true,
                      )
                    }
                    demoSamplePhotos={DEMO_SAMPLE_MISSION_PHOTOS}
                    theme={theme}
                  />
                )}

                {activeDemoCard === 'secret_message' && (
                  <PlayV2SecretMessageGame
                    state={state}
                    config={config}
                    participant={myParticipant}
                    onSubmitAttempt={(words) =>
                      session.submitSecretMessageAttempt(participantId, words)
                    }
                    theme={theme}
                    demoControls={{
                      targetPhraseWords: authoritativeConfig.secretMessage.phrase
                        .trim()
                        .split(/\s+/),
                      onRevealEnvelope: () => session.setSecretMessagePhase('revealed'),
                      onBackToHub: () => setActiveDemoCard(null),
                      onResetGame: () => session.resetSingleGameInLab('secret_message'),
                    }}
                  />
                )}

                {activeDemoCard === 'finale' && (
                  <div className="space-y-4">
                    {/* Selector didáctico de fases de la Gran Final */}
                    <div
                      className="flex flex-wrap items-center gap-2 rounded-2xl p-3"
                      style={{
                        backgroundColor: theme.elevatedSurfaceColor,
                        border: `1px solid ${theme.hairlineBorder}`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          session.seedTieScenarioDemo(
                            theme.heroImageUrl || '/images/editorial/demo-wedding-cover.jpg',
                          )
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition"
                        style={{
                          backgroundColor:
                            state.activeTiebreakDisplay && !state.podiumRevealed
                              ? theme.primaryColor
                              : 'transparent',
                          color:
                            state.activeTiebreakDisplay && !state.podiumRevealed
                              ? theme.primaryButtonTextColor
                              : theme.textColor,
                          border: `1px solid ${theme.strongBorder}`,
                        }}
                      >
                        <span>1. Ver empate</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!state.activeTiebreakDisplay) {
                            session.seedTieScenarioDemo(
                              theme.heroImageUrl || '/images/editorial/demo-wedding-cover.jpg',
                            );
                            window.setTimeout(() => session.executeTiebreakDraw(), 60);
                          } else {
                            session.executeTiebreakDraw();
                          }
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition"
                        style={{
                          backgroundColor: theme.accentColor,
                          color: theme.accentButtonTextColor,
                        }}
                      >
                        <Shuffle className="h-3.5 w-3.5" />
                        <span>2. Selección aleatoria</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (Object.keys(state.participants).length < 3) {
                            session.simulateLabParticipants({ count: 10, tieMode: 'none' });
                          }
                          if (state.activeTiebreakDisplay && state.activeTiebreakDisplay.step !== 'resolved') {
                            session.executeTiebreakDraw();
                          } else {
                            session.evaluateAndPreparePodium();
                          }
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition"
                        style={{
                          backgroundColor: state.podiumRevealed ? theme.primaryColor : 'transparent',
                          color: state.podiumRevealed
                            ? theme.primaryButtonTextColor
                            : theme.textColor,
                          border: `1px solid ${theme.strongBorder}`,
                        }}
                      >
                        <Crown className="h-3.5 w-3.5" />
                        <span>3. Ver podio</span>
                      </button>
                    </div>

                    <PlayV2PodiumDisplay
                      state={state}
                      podium={podiumEvaluation.podium}
                      myParticipantId={participantId}
                      theme={theme}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * PESTAÑA 1: INICIO — EXPERIENCE HUB REAL DE EVENTOS EN VIVO
         * ═════════════════════════════════════════════════════════════════════ */}
        {!isIsolatedDemoEvent && tab === 'inicio' && (
          <div className="space-y-6">
            {/* 2. Bienvenida editorial */}
            <section className="pt-1">
              <h1
                className="text-3xl font-semibold leading-[1.15] sm:text-4xl"
                style={{ fontFamily: theme.fontEditorial }}
              >
                {state.podiumRevealed
                  ? 'La Gran Final ha llegado'
                  : state.status === 'paused'
                    ? 'Pausa momentánea en el salón'
                    : `Bienvenida a la velada, ${myParticipant.displayName.split(' ')[0]}`}
              </h1>
              {state.status === 'paused' && (
                <p className="mt-1.5 text-xs" style={{ color: theme.mutedTextColor }}>
                  Disfruta la recepción; la siguiente dinámica continuará enseguida sin alterar tus puntos.
                </p>
              )}
            </section>

            {/* 3. EXPERIENCIA ACTUALMENTE DISPONIBLE (PROTAGONISMO DOMINANTE) */}
            <section>
              {(state.podiumRevealed || state.activeTiebreakDisplay) && (
                <PlayV2PodiumDisplay
                  state={state}
                  podium={podiumEvaluation.podium}
                  myParticipantId={participantId}
                  theme={theme}
                />
              )}

              {!state.podiumRevealed && !state.activeTiebreakDisplay && state.status === 'idle' && (
                <div
                  className="play-reveal relative overflow-hidden rounded-[30px] px-6 py-10 text-center"
                  style={{
                    background: `linear-gradient(155deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
                    color: theme.stageText,
                    border: `1px solid ${theme.stageBorder}`,
                    boxShadow: theme.cardShadow,
                  }}
                >
                  <SignatureAmbientField accentColor={theme.accentColor} />
                  <div className="relative z-10">
                    <Sparkles className="mx-auto h-6 w-6" style={{ color: theme.accentColor }} />
                    <p
                      className="mt-3 text-[10px] font-bold uppercase tracking-[0.28em]"
                      style={{ color: theme.accentColor }}
                    >
                      Preludio de Apertura
                    </p>
                    <h2
                      className="mt-2 text-3xl font-semibold"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      Prepárate para una experiencia especial durante nuestra celebración.
                    </h2>
                    <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed opacity-80">
                      Tu pase ya está acreditado. Cuando el anfitrión dé inicio, el primer desafío se abrirá aquí automáticamente.
                    </p>
                    {config.scheduledStartIso && (
                      <p
                        className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em]"
                        style={{ color: theme.accentColor }}
                      >
                        Apertura estimada:{' '}
                        {new Date(config.scheduledStartIso).toLocaleTimeString('es-CO', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {!state.podiumRevealed &&
                !state.activeTiebreakDisplay &&
                state.status !== 'idle' &&
                currentFeaturedGame && (
                  <div className="space-y-3">
                    {/* Selector sutil sin barra de scroll nativa si hay más de 1 capítulo ya abierto */}
                    {unlockStatus.unlocked.length > 1 && (
                      <div className="play-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
                        {unlockStatus.unlocked.map((gk) => {
                          const isFocused = currentFeaturedGame === gk;
                          return (
                            <button
                              key={gk}
                              type="button"
                              onClick={() => setSelectedGameOverride(gk)}
                              className="shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-all"
                              style={{
                                backgroundColor: isFocused
                                  ? theme.primaryColor
                                  : theme.elevatedSurfaceColor,
                                color: isFocused ? theme.primaryButtonTextColor : theme.textColor,
                                border: `1px solid ${isFocused ? theme.primaryColor : theme.hairlineBorder}`,
                              }}
                            >
                              {PLAY_V2_GAME_META[gk].roman} · {PLAY_V2_GAME_META[gk].title}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {currentFeaturedGame === 'trivia' && (
                      <PlayV2TriviaGame
                        state={state}
                        config={config}
                        participant={myParticipant}
                        onSubmitAnswer={(qId, idx) =>
                          session.submitTriviaAnswer(participantId, qId, idx)
                        }
                        theme={theme}
                      />
                    )}
                    {currentFeaturedGame === 'dilemma' && (
                      <PlayV2DilemmaGame
                        state={state}
                        config={config}
                        participant={myParticipant}
                        onSubmitVote={(dId, idx) =>
                          session.submitDilemmaVote(participantId, dId, idx)
                        }
                        theme={theme}
                      />
                    )}
                    {currentFeaturedGame === 'four_moments' && (
                      <PlayV2FourMomentsGame
                        slug={effectiveSlug}
                        state={state}
                        config={config}
                        participant={myParticipant}
                        onUploadMissionPhoto={(mk, url, frame, auto) =>
                          session.submitMomentPhoto(
                            participantId,
                            mk,
                            url,
                            frame,
                            auto ?? state.demoAutoApprovePhotos ?? true,
                          )
                        }
                        theme={theme}
                      />
                    )}
                    {currentFeaturedGame === 'secret_message' && (
                      <PlayV2SecretMessageGame
                        state={state}
                        config={config}
                        participant={myParticipant}
                        onSubmitAttempt={(words) =>
                          session.submitSecretMessageAttempt(participantId, words)
                        }
                        theme={theme}
                      />
                    )}
                  </div>
                )}
            </section>

            {/* 4, 5 y 6. PROGRESO GENERAL · PUNTUACIÓN ACUMULADA · POSICIÓN EN RANKING */}
            <section
              className="rounded-3xl p-5"
              style={{
                backgroundColor: theme.elevatedSurfaceColor,
                border: `1px solid ${theme.hairlineBorder}`,
                boxShadow: theme.cardShadow,
              }}
            >
              <div className="grid grid-cols-3">
                <div className="pr-2">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60">
                    Puntuación
                  </p>
                  <p
                    className="play-tabular mt-1 text-2xl font-semibold sm:text-3xl"
                    style={{ fontFamily: theme.fontEditorial, color: theme.accentColor }}
                  >
                    {myParticipant.totalPoints.toLocaleString('es-CO')}
                  </p>
                </div>

                <div
                  className="px-2 text-center"
                  style={{
                    borderLeft: `1px solid ${theme.hairlineBorder}`,
                    borderRight: `1px solid ${theme.hairlineBorder}`,
                  }}
                >
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60">
                    Posición
                  </p>
                  <p
                    className="play-tabular mt-1 text-2xl font-semibold sm:text-3xl"
                    style={{ fontFamily: theme.fontEditorial }}
                  >
                    {myParticipant.totalPoints > 0 && myRank > 0 ? `#${myRank}` : '—'}
                  </p>
                </div>

                <div className="pl-2 text-right">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] opacity-60">
                    Capítulos
                  </p>
                  <p
                    className="play-tabular mt-1 text-2xl font-semibold sm:text-3xl"
                    style={{ fontFamily: theme.fontEditorial }}
                  >
                    {completedCount}/4
                  </p>
                </div>
              </div>

              {/* Barra editorial de elegibilidad al podio */}
              <div className="mt-4 pt-3.5" style={{ borderTop: `1px solid ${theme.hairlineBorder}` }}>
                <div className="flex items-center justify-between text-[11px]">
                  <span style={{ color: theme.mutedTextColor }}>
                    {myProgress?.eligibleForPodium
                      ? 'Elegible para la Gran Final (4 de 4 desafíos completados)'
                      : 'Completa los 4 capítulos para habilitar elegibilidad al podio'}
                  </span>
                  {myProgress?.eligibleForPodium && (
                    <Crown className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} />
                  )}
                </div>
                <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { key: 'trivia', done: myProgress?.triviaDone },
                      { key: 'dilemma', done: myProgress?.dilemmaDone },
                      { key: 'four_moments', done: myProgress?.fourMomentsDone },
                      { key: 'secret_message', done: myProgress?.secretMessageDone },
                    ] as const
                  ).map((step) => (
                    <div
                      key={step.key}
                      className="h-1.5 rounded-full transition-all duration-500"
                      style={{
                        backgroundColor: step.done
                          ? theme.accentColor
                          : unlockStatus.unlocked.includes(step.key)
                            ? `${theme.accentColor}40`
                            : theme.isDarkSurface
                              ? 'rgba(255,255,255,0.08)'
                              : 'rgba(16,20,18,0.08)',
                      }}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* SIMULADOR DE DEMOSTRACIÓN ACELERADA (ESTRICTAMENTE AISLADO A EVENTOS DEMO) */}
            {isIsolatedDemoEvent && (
              <section
                className="rounded-3xl border px-4 py-3.5"
                style={{
                  backgroundColor: theme.surfaceColor,
                  borderColor: `${theme.accentColor}55`,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.22em]"
                    style={{ color: theme.accentColor }}
                  >
                    Modo Demostración Acelerada · Acceso Inmediato
                  </p>
                  <span className="text-[10px] opacity-70">Sin esperar 45 min reales</span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {PLAY_V2_OFFICIAL_ORDER.map((gKey) => (
                    <button
                      key={gKey}
                      type="button"
                      onClick={() => {
                        session.unlockGameManually(gKey);
                        if (gKey === 'trivia' && state.triviaCursor.phase === 'idle') {
                          session.setTriviaStep(0, 'open');
                        }
                        if (gKey === 'dilemma' && state.dilemmaCursor.phase === 'idle') {
                          session.setDilemmaStep(0, 'voting');
                        }
                        if (gKey === 'secret_message' && state.secretMessagePhase === 'idle') {
                          session.setSecretMessagePhase('open');
                        }
                        setSelectedGameOverride(gKey);
                        setTab('juegos');
                      }}
                      className="rounded-full border px-3 py-1.5 text-[11px] font-semibold transition hover:opacity-90"
                      style={{
                        borderColor: `${theme.accentColor}66`,
                        backgroundColor:
                          selectedGameOverride === gKey ? theme.accentColor : 'transparent',
                        color:
                          selectedGameOverride === gKey
                            ? theme.accentButtonTextColor
                            : theme.textColor,
                      }}
                    >
                      {PLAY_V2_GAME_META[gKey].roman} · {PLAY_V2_GAME_META[gKey].title}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => session.triggerHoraLoca()}
                    className="rounded-full border px-3 py-1.5 text-[11px] font-semibold transition"
                    style={{
                      borderColor: `${theme.accentColor}66`,
                      backgroundColor: state.horaLocaActive ? theme.accentColor : 'transparent',
                      color: state.horaLocaActive ? theme.accentButtonTextColor : theme.textColor,
                    }}
                  >
                    Hora loca
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      PLAY_V2_OFFICIAL_ORDER.forEach((g) => session.unlockGameManually(g));
                      session.evaluateAndPreparePodium();
                      setTab('ranking');
                    }}
                    className="rounded-full border px-3 py-1.5 text-[11px] font-semibold transition"
                    style={{
                      borderColor: `${theme.accentColor}66`,
                      backgroundColor: state.podiumRevealed ? theme.accentColor : 'transparent',
                      color: state.podiumRevealed ? theme.accentButtonTextColor : theme.textColor,
                    }}
                  >
                    Gran final y podio
                  </button>
                </div>
              </section>
            )}

            {/* 7. PRÓXIMA EXPERIENCIA MISTERIOSA (OCULTA EL FUTURO HASTA SU DESBLOQUEO) */}
            {unlockStatus.nextLocked && !state.podiumRevealed && (
              <section
                className="relative overflow-hidden rounded-3xl px-5 py-4"
                style={{
                  backgroundColor: theme.stageBg,
                  color: theme.stageText,
                  border: `1px solid ${theme.stageBorder}`,
                }}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.05)',
                        border: `1px solid ${theme.accentColor}55`,
                      }}
                    >
                      <Lock className="h-4 w-4" style={{ color: theme.accentColor }} />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.24em]"
                        style={{ color: theme.accentColor }}
                      >
                        Próximo Capítulo Misterioso
                      </p>
                      <p
                        className="mt-0.5 text-base font-medium leading-snug"
                        style={{ fontFamily: theme.fontEditorial }}
                      >
                        Capítulo {PLAY_V2_GAME_META[unlockStatus.nextLocked.game].roman} · Reservado
                      </p>
                    </div>
                  </div>

                  {showConfirmedCountdown && unlockStatus.nextLocked ? (
                    <div className="shrink-0 text-right">
                      <p className="text-[9px] uppercase tracking-[0.18em] opacity-65">Apertura en</p>
                      <p
                        className="play-tabular text-base font-bold"
                        style={{ color: theme.accentColor }}
                      >
                        {formatCountdown(unlockStatus.nextLocked.remainingMs)}
                      </p>
                    </div>
                  ) : (
                    <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.16em] opacity-80">
                      Próximo acto
                    </span>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * PESTAÑA 2: JUEGOS — GALERÍA INTERACTIVA DE CAPÍTULOS (EVENTOS REALES)
         * ═════════════════════════════════════════════════════════════════════ */}
        {!isIsolatedDemoEvent && tab === 'juegos' && (
          <div className="play-reveal space-y-4">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.24em]"
                style={{ color: theme.accentColor }}
              >
                Programa de Experiencias
              </p>
              <h2
                className="mt-1 text-3xl font-semibold"
                style={{ fontFamily: theme.fontEditorial }}
              >
                Los cuatro actos de la celebración
              </h2>
            </div>

            <div className="space-y-3.5">
              {PLAY_V2_OFFICIAL_ORDER.map((gameKey) => {
                const meta = PLAY_V2_GAME_META[gameKey];
                const isUnlocked = unlockStatus.unlocked.includes(gameKey);
                const isDone =
                  gameKey === 'trivia'
                    ? myProgress?.triviaDone
                    : gameKey === 'dilemma'
                      ? myProgress?.dilemmaDone
                      : gameKey === 'four_moments'
                        ? myProgress?.fourMomentsDone
                        : myProgress?.secretMessageDone;

                // Los capítulos futuros permanecen velados como experiencias misteriosas
                if (!isUnlocked) {
                  const isImmediateNext = unlockStatus.nextLocked?.game === gameKey;
                  return (
                    <div
                      key={gameKey}
                      className="rounded-3xl p-5"
                      style={{
                        backgroundColor: theme.stageBg,
                        color: theme.stageText,
                        border: `1px solid ${theme.stageBorder}`,
                        opacity: isImmediateNext ? 0.95 : 0.65,
                      }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <span
                            className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold"
                            style={{
                              fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                              border: `1px solid ${theme.accentColor}45`,
                              color: theme.accentColor,
                            }}
                          >
                            {meta.roman}
                          </span>
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.22em] opacity-65">
                              {meta.code} · Experiencia Reservada
                            </p>
                            <p
                              className="mt-0.5 text-xl italic opacity-90"
                              style={{ fontFamily: theme.fontEditorial }}
                            >
                              Se revelará durante la celebración
                            </p>
                          </div>
                        </div>
                        {isImmediateNext && showConfirmedCountdown && unlockStatus.nextLocked ? (
                          <span
                            className="play-tabular inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold"
                            style={{ color: theme.accentColor }}
                          >
                            <Clock className="h-3.5 w-3.5" />
                            {formatCountdown(unlockStatus.nextLocked.remainingMs)}
                          </span>
                        ) : (
                          <Lock className="h-4 w-4 shrink-0 opacity-60" />
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <button
                    key={gameKey}
                    type="button"
                    onClick={() => {
                      setSelectedGameOverride(gameKey);
                      setTab('inicio');
                    }}
                    className="group block w-full rounded-3xl p-5 text-left transition-all duration-200 active:scale-[0.99]"
                    style={{
                      backgroundColor: theme.elevatedSurfaceColor,
                      border: `1px solid ${isDone ? theme.accentColor : theme.strongBorder}`,
                      boxShadow: theme.cardShadow,
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <span
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-base font-bold"
                          style={{
                            fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                            backgroundColor: theme.primaryColor,
                            color: theme.primaryButtonTextColor,
                          }}
                        >
                          {meta.roman}
                        </span>
                        <div>
                          <p
                            className="text-[10px] font-bold uppercase tracking-[0.22em]"
                            style={{ color: theme.accentColor }}
                          >
                            {meta.code} · {meta.genreLabel}
                          </p>
                          <h3
                            className="mt-0.5 text-2xl font-semibold leading-tight"
                            style={{ fontFamily: theme.fontEditorial }}
                          >
                            {meta.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.mutedTextColor }}>
                            {meta.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 pt-1">
                        {isDone ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Completado
                          </span>
                        ) : (
                          <span
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5"
                            style={{ backgroundColor: `${theme.accentColor}1A`, color: theme.accentColor }}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * PESTAÑA 3: RANKING PREMIUM (ELEGIBILIDAD + MICROANIMACIONES)
         * ═════════════════════════════════════════════════════════════════════ */}
        {tab === 'ranking' && (
          <div className="play-reveal space-y-5">
            {/* Tarjeta personal destacada */}
            <div
              className="relative overflow-hidden rounded-[28px] p-6"
              style={{
                background: `linear-gradient(150deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
                color: theme.stageText,
                border: `1px solid ${theme.accentColor}80`,
                boxShadow: theme.cardShadow,
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.24em]"
                    style={{ color: theme.accentColor }}
                  >
                    Tu Posición Actual
                  </p>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span
                      className="play-tabular text-4xl font-semibold"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      {myParticipant.totalPoints > 0 && myRank > 0 ? `#${myRank}` : '—'}
                    </span>
                    <span className="play-tabular text-lg font-medium" style={{ color: theme.accentColor }}>
                      {myParticipant.totalPoints.toLocaleString('es-CO')} pts
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em]"
                    style={{
                      backgroundColor: myProgress?.eligibleForPodium
                        ? 'rgba(16,185,129,0.22)'
                        : 'rgba(255,255,255,0.08)',
                      color: myProgress?.eligibleForPodium ? '#6EE7B7' : theme.stageMutedText,
                      border: `1px solid ${
                        myProgress?.eligibleForPodium ? 'rgba(16,185,129,0.45)' : 'rgba(255,255,255,0.12)'
                      }`,
                    }}
                  >
                    {myProgress?.eligibleForPodium ? (
                      <>
                        <Crown className="h-3.5 w-3.5" />
                        Elegible al Podio
                      </>
                    ) : (
                      <span>{completedCount}/4 capítulos</span>
                    )}
                  </span>
                  <p className="mt-1.5 text-[11px] opacity-65">
                    Obligatorio completar los 4 desafíos para el podio
                  </p>
                </div>
              </div>
            </div>

            {/* Lista competitiva sin tablas administrativas */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2
                  className="text-xl font-semibold"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  Clasificación de la Celebración
                </h2>
                <span className="text-[11px]" style={{ color: theme.mutedTextColor }}>
                  {leaderboard.length} acreditados
                </span>
              </div>

              {leaderboard.map((p, idx) => {
                const rank = idx + 1;
                const isMe = p.id === participantId;
                const prog = getParticipantGameProgress(p, config);
                const doneChapters = prog.completedCount;

                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition-all duration-300"
                    style={{
                      backgroundColor: isMe ? `${theme.accentColor}16` : theme.elevatedSurfaceColor,
                      border: `1px solid ${isMe ? theme.accentColor : theme.hairlineBorder}`,
                    }}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {rank <= 3 && p.totalPoints > 0 ? (
                        <SignaturePodiumMedallion rank={rank as 1 | 2 | 3} size="sm" />
                      ) : (
                        <span
                          className="play-tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: theme.backgroundColor,
                            border: `1px solid ${theme.hairlineBorder}`,
                          }}
                        >
                          {rank}
                        </span>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold">{p.displayName}</p>
                          {isMe && (
                            <span
                              className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                              style={{
                                backgroundColor: theme.accentColor,
                                color: theme.accentButtonTextColor,
                              }}
                            >
                              Tú
                            </span>
                          )}
                          {isIsolatedDemoEvent && !isMe && p.id.startsWith('sim-') && (
                            <span
                              className="rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider opacity-70"
                              style={{ border: `1px solid ${theme.hairlineBorder}` }}
                            >
                              Simulado
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]" style={{ color: theme.mutedTextColor }}>
                          <span>{p.tableName ?? 'Invitado'}</span>
                          <span>·</span>
                          <span
                            className="font-medium"
                            style={{
                              color: prog.eligibleForPodium ? '#10B981' : theme.mutedTextColor,
                            }}
                          >
                            {prog.eligibleForPodium
                              ? 'Elegible al podio (4/4)'
                              : `Puntuación acumulada (${doneChapters}/4)`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className="play-tabular text-base font-bold"
                        style={{ color: theme.accentColor }}
                      >
                        {p.totalPoints.toLocaleString('es-CO')}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider opacity-55">pts</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * PESTAÑA 4: PERFIL — PASE DIGITAL DEL INVITADO
         * ═════════════════════════════════════════════════════════════════════ */}
        {tab === 'perfil' && (
          <div className="play-reveal space-y-5">
            <div
              className="relative overflow-hidden rounded-[28px] p-6 text-center"
              style={{
                background: `linear-gradient(155deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
                color: theme.stageText,
                border: `1px solid ${theme.accentColor}75`,
                boxShadow: theme.cardShadow,
              }}
            >
              <SignatureMonogramCrest
                monogram={myParticipant.displayName.slice(0, 2).toUpperCase()}
                theme={theme}
                size="md"
                onStage={true}
              />
              <h2
                className="mt-4 text-3xl font-semibold"
                style={{ fontFamily: theme.fontEditorial }}
              >
                {myParticipant.displayName}
              </h2>
              <p className="mt-1 text-xs opacity-75">{myParticipant.tableName ?? 'Mesa General'}</p>

              {/* Identificador discreto de participación */}
              <p
                className="mt-3 inline-block rounded-full px-3.5 py-1 font-mono text-[11px]"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  color: theme.accentColor,
                  border: `1px solid ${theme.stageBorder}`,
                }}
              >
                Pase acreditado · {myParticipant.deviceCode}
              </p>

              {editingProfile ? (
                <div className="mt-5 space-y-3 text-left">
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full rounded-xl bg-white/10 px-4 py-2.5 text-sm text-white outline-none"
                  />
                  <input
                    type="text"
                    value={regTable}
                    onChange={(e) => setRegTable(e.target.value)}
                    placeholder="Mesa"
                    className="w-full rounded-xl bg-white/10 px-4 py-2.5 text-sm text-white outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleRegisterSubmit}
                      className="flex-1 rounded-full py-2.5 text-xs font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: theme.accentColor,
                        color: theme.accentButtonTextColor,
                      }}
                    >
                      Guardar
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="rounded-full bg-white/10 px-4 py-2.5 text-xs font-semibold"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setRegName(myParticipant.displayName);
                      setRegTable(myParticipant.tableName ?? '');
                      setEditingProfile(true);
                    }}
                    className="text-[11px] font-semibold uppercase tracking-[0.18em] underline opacity-75 hover:opacity-100"
                  >
                    Editar nombre o mesa
                  </button>
                </div>
              )}
            </div>

            {/* Desglose editorial por experiencia */}
            <div
              className="rounded-3xl p-5"
              style={{
                backgroundColor: theme.elevatedSurfaceColor,
                border: `1px solid ${theme.hairlineBorder}`,
              }}
            >
              <p
                className="text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: theme.accentColor }}
              >
                Bitácora de Puntuación
              </p>

              <div className="mt-4">
                {[
                  {
                    roman: 'I',
                    label: '¿Cuánto me conoces?',
                    done: myProgress?.triviaDone,
                    pts: myParticipant.triviaAnswers.reduce((s, a) => s + a.pointsAwarded, 0),
                  },
                  {
                    roman: 'II',
                    label: 'El gran dilema',
                    done: myProgress?.dilemmaDone,
                    pts: myParticipant.dilemmaVotes.reduce((s, v) => s + v.pointsAwarded, 0),
                  },
                  {
                    roman: 'III',
                    label: 'Cuatro momentos',
                    done: myProgress?.fourMomentsDone,
                    pts: (() => {
                      const valid = Object.values(myParticipant.moments).filter(
                        (m) => m?.validationStatus === 'approved',
                      ).length;
                      return valid * 250 + (valid === 4 ? 500 : 0);
                    })(),
                  },
                  {
                    roman: 'IV',
                    label: 'El mensaje secreto',
                    done: myProgress?.secretMessageDone,
                    pts: myParticipant.secretMessageAttempt?.pointsAwarded ?? 0,
                  },
                ].map((row, rowIdx) => (
                  <div
                    key={row.roman}
                    className="flex items-center justify-between py-3"
                    style={{
                      borderTop: rowIdx > 0 ? `1px solid ${theme.hairlineBorder}` : 'none',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold"
                        style={{
                          fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                          backgroundColor: row.done ? `${theme.accentColor}22` : theme.backgroundColor,
                          color: theme.accentColor,
                        }}
                      >
                        {row.roman}
                      </span>
                      <span className="text-sm font-medium">{row.label}</span>
                    </div>
                    <span
                      className="play-tabular text-sm font-bold"
                      style={{ color: theme.accentColor }}
                    >
                      +{row.pts.toLocaleString('es-CO')}
                    </span>
                  </div>
                ))}
              </div>

              <div
                className="mt-2 flex items-center justify-between pt-4"
                style={{ borderTop: `1px solid ${theme.strongBorder}` }}
              >
                <span className="text-sm font-semibold">Puntuación Total</span>
                <span
                  className="play-tabular text-xl font-bold"
                  style={{ color: theme.accentColor }}
                >
                  {myParticipant.totalPoints.toLocaleString('es-CO')} pts
                </span>
              </div>
            </div>

            {/* Estado honesto de elegibilidad (nunca muestra "#1 en el podio" con 0 pts) */}
            <div
              className="rounded-2xl px-4 py-3.5 text-xs"
              style={{
                backgroundColor: theme.elevatedSurfaceColor,
                border: `1px solid ${theme.hairlineBorder}`,
                color: theme.mutedTextColor,
              }}
            >
              {myProgress?.eligibleForPodium ? (
                <span className="font-semibold text-emerald-600">
                  Has completado los cuatro capítulos y eres elegible para la ceremonia del podio.
                </span>
              ) : (
                <span>
                  Llevas <strong>{completedCount} de 4</strong> capítulos completados. Completa los cuatro para clasificar a la Gran Final.
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                session.logoutParticipant();
                setEntryPhase('cover');
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-semibold opacity-65 transition hover:opacity-100"
              style={{ border: `1px solid ${theme.hairlineBorder}` }}
            >
              <LogOut className="h-3.5 w-3.5" />
              Cambiar de invitado en este dispositivo
            </button>
          </div>
        )}
      </main>

      {/* 8. NAVEGACIÓN INFERIOR VECTORIAL CON SAFE-AREA DE IPHONE / ANDROID */}
      <nav
        aria-label="Navegación principal de Aurevia Play"
        className="fixed inset-x-0 bottom-0 z-40 backdrop-blur-md"
        style={{
          backgroundColor: theme.isDarkSurface
            ? `${theme.surfaceColor}EB`
            : 'rgba(255, 255, 255, 0.92)',
          borderTop: `1px solid ${theme.hairlineBorder}`,
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <div className="mx-auto grid max-w-xl grid-cols-4 px-2">
          {(
            [
              { key: 'inicio', label: 'Inicio', Icon: Compass },
              { key: 'juegos', label: 'Juegos', Icon: Layers },
              { key: 'ranking', label: 'Ranking', Icon: Award },
              { key: 'perfil', label: 'Perfil', Icon: User },
            ] as const
          ).map(({ key, label, Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (isIsolatedDemoEvent && key === 'juegos') {
                    setActiveDemoCard(null);
                  }
                  setTab(key);
                }}
                className="relative flex min-h-[58px] flex-col items-center justify-center gap-1 py-2 transition-colors"
                style={{
                  color: active ? theme.accentColor : theme.mutedTextColor,
                }}
              >
                {active && (
                  <span
                    className="absolute top-0 h-0.5 w-8 rounded-full"
                    style={{ backgroundColor: theme.accentColor }}
                  />
                )}
                <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.7} />
                <span className="text-[10px] font-semibold tracking-wider">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

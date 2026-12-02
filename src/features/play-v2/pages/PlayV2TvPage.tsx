/**
 * PlayV2TvPage — Aurevia Play V2 Broadcast Experience (16:9 Big Screen)
 * Ruta demo: /demo/play/tv
 * Diseñada específicamente para proyección 16:9 en salón (1920×1080) con un único
 * punto focal dominante por escena, QR escaneable real y márgenes de seguridad.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, Crown, Lock, Sparkles, Trophy } from 'lucide-react';
import type { StylePresetId } from '@/lib/stylePresets';
import { useAuth } from '@/features/auth/AuthContext';
import { getAuthorizedPlayOperatorConfig } from '../clientPortalApi';
import {
  createDefaultPlayV2Config,
  PLAY_V2_DEMO_PROFILES,
  PLAY_V2_GAME_META,
  PLAY_V2_OFFICIAL_ORDER,
  type PlayV2GameKey,
} from '../types';
import { projectPublicPlayConfig } from '../localEventStore';
import { useResolvedPlayEvent } from '../eventResolver';
import {
  getParticipantGameProgress,
  TIEBREAK_ANNOUNCEMENT_TEXT,
} from '../playV2LocalEngine';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';
import { resolvePlayV2Theme } from '../themeAdapter';
import { playV2Sound } from '../soundEffects';
import {
  SignatureAmbientField,
  SignatureEditorialDivider,
  SignatureMonogramCrest,
  SignaturePodiumMedallion,
  SignatureQrCode,
} from '../components/SignaturePrimitives';

type BroadcastScene =
  | 'welcome'
  | 'game_unlock'
  | 'trivia'
  | 'dilemma'
  | 'four_moments'
  | 'secret_message'
  | 'leaderboard'
  | 'tiebreak'
  | 'podium';

export interface PlayV2TvPaletteOverride {
  bg: string;
  secondary: string;
  accent: string;
  soft: string;
  text: string;
  isLight: boolean;
}

export function PlayV2TvPage({
  slugOverride,
  embeddedInDemo = false,
  paletteOverride,
}: {
  slugOverride?: string;
  embeddedInDemo?: boolean;
  paletteOverride?: PlayV2TvPaletteOverride;
} = {}) {
  const { eventSlug: routeSlug } = useParams<{ eventSlug?: string }>();
  const eventSlug = slugOverride ?? routeSlug;
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdminAuthorized } = useAuth();
  const urlPreset = searchParams.get('preset') as StylePresetId | null;
  const tvTokenParam = searchParams.get('tv') ?? '';
  const [tvKeyInput, setTvKeyInput] = useState('');

  const isRealEventRoute = Boolean(eventSlug);
  const resolvedEvent = useResolvedPlayEvent(eventSlug);
  const localEvent = resolvedEvent.event;
  const effectiveSlug = isRealEventRoute ? eventSlug! : 'xv-isabella';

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

  const baseConfig = useMemo(() => {
    if (isRealEventRoute) {
      return (
        localEvent?.config.playV2 ??
        createDefaultPlayV2Config('Anfitriones', 'Celebración Aurevia', { enabled: false })
      );
    }
    return createDefaultPlayV2Config('Isabella Restrepo', 'Mis XV Años', { enabled: true });
  }, [isRealEventRoute, localEvent?.config.playV2]);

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

  const { state, leaderboard, podiumEvaluation } = session;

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
        occasionTag: localEvent.config.title || 'Celebración',
        eventTitle: localEvent.config.title || localEvent.title,
        honorees: localEvent.config.honorees || localEvent.title,
        monogram: localEvent.config.monogram || presetFallback.monogram,
        eventDateLabel: realDateLabel,
        heroImageUrl: presetFallback.heroImageUrl,
      };
    }
    return PLAY_V2_DEMO_PROFILES[activePresetId] ?? PLAY_V2_DEMO_PROFILES.royal_emerald;
  }, [activePresetId, isRealEventRoute, localEvent, realDateLabel]);

  const authoritativeConfig = useMemo(() => {
    if (isRealEventRoute) {
      return (
        localEvent?.config.playV2 ??
        createDefaultPlayV2Config(activeProfile.honorees, activeProfile.occasionTag, {
          enabled: false,
        })
      );
    }
    return createDefaultPlayV2Config(activeProfile.honorees, activeProfile.occasionTag, {
      enabled: true,
    });
  }, [activeProfile.honorees, activeProfile.occasionTag, isRealEventRoute, localEvent?.config.playV2]);

  // Proyección segura en pantalla gigante: nunca expone respuestas futuras ni frase secreta no revelada
  const config = useMemo(
    () => projectPublicPlayConfig(authoritativeConfig, state),
    [authoritativeConfig, state],
  );

  const theme = useMemo(() => {
    const base =
      isRealEventRoute && localEvent
        ? resolvePlayV2Theme(localEvent.config, config, activePresetId)
        : resolvePlayV2Theme(
            {
              title: activeProfile.eventTitle,
              honorees: activeProfile.honorees,
              monogram: activeProfile.monogram,
              stylePresetId: activePresetId,
            },
            config,
            activePresetId,
          );

    if (paletteOverride) {
      return {
        ...base,
        heroImageUrl: activeProfile.heroImageUrl,
        occasionTag: activeProfile.occasionTag,
        primaryColor: paletteOverride.bg,
        secondaryColor: paletteOverride.secondary,
        accentColor: paletteOverride.accent,
        isDarkSurface: !paletteOverride.isLight,
        stageBg: paletteOverride.bg,
        stageSecondaryBg: paletteOverride.secondary,
        stageSurface: paletteOverride.isLight ? 'rgba(255,252,246,0.88)' : 'rgba(18,16,15,0.68)',
        stageText: paletteOverride.text,
        stageMutedText: paletteOverride.isLight ? 'rgba(60,49,40,0.72)' : 'rgba(255,248,237,0.74)',
        stageBorder: `${paletteOverride.accent}52`,
        stageSpotlight: `${paletteOverride.accent}33`,
        ambientGlowColor: `${paletteOverride.accent}24`,
      };
    }

    return {
      ...base,
      heroImageUrl: activeProfile.heroImageUrl,
      occasionTag: activeProfile.occasionTag,
    };
  }, [activeProfile, activePresetId, config, isRealEventRoute, localEvent, paletteOverride]);

  const prevGameRef = useRef<PlayV2GameKey | null>(state.activeSpotlightGame);
  const prevHoraLocaRef = useRef<boolean>(state.horaLocaActive);
  const prevPodiumRef = useRef<boolean>(state.podiumRevealed);

  const [unlockBumperGame, setUnlockBumperGame] = useState<PlayV2GameKey | null>(null);
  const [triviaSecsLeft, setTriviaSecsLeft] = useState(0);
  const [dilemmaSecsLeft, setDilemmaSecsLeft] = useState(0);
  const [tiebreakCursor, setTiebreakCursor] = useState(0);
  const [podiumRevealStep, setPodiumRevealStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [horaLocaBannerVisible, setHoraLocaBannerVisible] = useState(false);

  // Bumper cinematográfico al desbloquear un juego nuevo (omitido en demo embebida para cambio instantáneo de escenas)
  useEffect(() => {
    if (embeddedInDemo) {
      prevGameRef.current = state.activeSpotlightGame;
      return;
    }
    if (
      state.status === 'running' &&
      state.activeSpotlightGame &&
      state.activeSpotlightGame !== prevGameRef.current
    ) {
      setUnlockBumperGame(state.activeSpotlightGame);
      playV2Sound.playCue('unlock', config.soundEffectsEnabled);
      const t = window.setTimeout(() => setUnlockBumperGame(null), 2800);
      prevGameRef.current = state.activeSpotlightGame;
      return () => window.clearTimeout(t);
    }
    prevGameRef.current = state.activeSpotlightGame;
  }, [state.activeSpotlightGame, state.status, config.soundEffectsEnabled]);

  // Activación elegante de Hora Loca (sin destellos estroboscópicos)
  useEffect(() => {
    if (state.horaLocaActive && !prevHoraLocaRef.current) {
      playV2Sound.playCue('hora_loca', config.soundEffectsEnabled);
      setHoraLocaBannerVisible(true);
      const t = window.setTimeout(() => setHoraLocaBannerVisible(false), 6000);
      prevHoraLocaRef.current = state.horaLocaActive;
      return () => window.clearTimeout(t);
    }
    prevHoraLocaRef.current = state.horaLocaActive;
  }, [state.horaLocaActive, config.soundEffectsEnabled]);

  // Revelación progresiva ceremonial: Intro -> 3° -> 2° -> Suspenso -> 1° y Podio Final
  useEffect(() => {
    if (!state.podiumRevealed) {
      setPodiumRevealStep(0);
      prevPodiumRef.current = false;
      return;
    }
    if (!prevPodiumRef.current) {
      playV2Sound.playCue('podium', config.soundEffectsEnabled);
      prevPodiumRef.current = true;
    }
    setPodiumRevealStep(0);
    const t1 = window.setTimeout(() => setPodiumRevealStep(1), 450);
    const t2 = window.setTimeout(() => setPodiumRevealStep(2), 1350);
    const t3 = window.setTimeout(() => {
      setPodiumRevealStep(3);
      playV2Sound.playCue('suspense', config.soundEffectsEnabled);
    }, 2250);
    const t4 = window.setTimeout(() => {
      setPodiumRevealStep(4);
      playV2Sound.playCue('reveal', config.soundEffectsEnabled);
    }, 3350);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [state.podiumRevealed, config.soundEffectsEnabled]);

  // Temporizadores sincronizados en pantalla gigante
  useEffect(() => {
    const tick = () => {
      // Trivia
      const qIdx = Math.min(
        state.triviaCursor.questionIndex,
        Math.max(0, config.trivia.questions.length - 1),
      );
      const isFinalQ = qIdx === config.trivia.questions.length - 1;
      const qDur = isFinalQ
        ? config.trivia.finalQuestionSeconds
        : config.trivia.questionSeconds;
      if (state.triviaCursor.phase === 'open' && state.triviaCursor.openedAtMs) {
        const el = Math.floor((Date.now() - state.triviaCursor.openedAtMs) / 1000);
        setTriviaSecsLeft(Math.max(0, qDur - el));
      } else {
        setTriviaSecsLeft(0);
      }

      // Dilema
      if (state.dilemmaCursor.phase === 'voting' && state.dilemmaCursor.openedAtMs) {
        const el = Math.floor((Date.now() - state.dilemmaCursor.openedAtMs) / 1000);
        setDilemmaSecsLeft(Math.max(0, config.dilemma.roundSeconds - el));
      } else {
        setDilemmaSecsLeft(0);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [
    state.triviaCursor,
    state.dilemmaCursor,
    config.trivia.questions.length,
    config.trivia.finalQuestionSeconds,
    config.trivia.questionSeconds,
    config.dilemma.roundSeconds,
  ]);

  // Suspenso visual de candidatos empatados
  useEffect(() => {
    if (!state.activeTiebreakDisplay || state.activeTiebreakDisplay.step === 'resolved') return;
    const id = window.setInterval(() => {
      setTiebreakCursor(
        (c) => (c + 1) % Math.max(1, state.activeTiebreakDisplay?.candidateIds.length ?? 1),
      );
    }, 320);
    return () => window.clearInterval(id);
  }, [state.activeTiebreakDisplay]);

  // Resolución de escena activa (respeta override de emisión del director o flujo automático)
  const scene: BroadcastScene = useMemo(() => {
    if (state.tvOverrideScene && state.tvOverrideScene !== 'auto') {
      return state.tvOverrideScene;
    }
    if (unlockBumperGame) return 'game_unlock';
    if (state.podiumRevealed) return 'podium';
    if (state.activeTiebreakDisplay) return 'tiebreak';
    if (state.podiumFrozenAtMs) return 'leaderboard';
    if (!state.activeSpotlightGame || state.status === 'idle') return 'welcome';
    return state.activeSpotlightGame;
  }, [
    state.tvOverrideScene,
    unlockBumperGame,
    state.podiumRevealed,
    state.activeTiebreakDisplay,
    state.podiumFrozenAtMs,
    state.activeSpotlightGame,
    state.status,
  ]);

  const joinUrl =
    typeof window !== 'undefined'
      ? isRealEventRoute
        ? `${window.location.origin}/play/${effectiveSlug}`
        : `${window.location.origin}/demo/play${urlPreset ? `?preset=${urlPreset}` : ''}`
      : 'http://localhost:5173/demo/play';

  const expectedTvToken = localEvent?.config.playV2?.accessControl?.tvToken;
  const isRemoteSupabaseTv =
    resolvedEvent.source === 'supabase_public' ||
    resolvedEvent.source === 'supabase_owner_draft';
  const [remoteTvVerified, setRemoteTvVerified] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isRealEventRoute || !isRemoteSupabaseTv || embeddedInDemo) {
      setRemoteTvVerified(false);
      return;
    }
    if (isAdminAuthorized) {
      setRemoteTvVerified(true);
      return;
    }
    if (!tvTokenParam) {
      setRemoteTvVerified(false);
      return;
    }
    getAuthorizedPlayOperatorConfig({
      slug: effectiveSlug,
      role: 'tv',
      token: tvTokenParam,
    })
      .then(() => {
        if (active) setRemoteTvVerified(true);
      })
      .catch(() => {
        if (active) setRemoteTvVerified(false);
      });
    return () => {
      active = false;
    };
  }, [effectiveSlug, embeddedInDemo, isAdminAuthorized, isRealEventRoute, isRemoteSupabaseTv, tvTokenParam]);

  const isTvAuthorized =
    !isRealEventRoute ||
    embeddedInDemo ||
    resolvedEvent.source === 'demo_catalog' ||
    isAdminAuthorized ||
    (isRemoteSupabaseTv
      ? remoteTvVerified
      : Boolean(tvTokenParam && expectedTvToken && tvTokenParam === expectedTvToken));

  if (isRealEventRoute && resolvedEvent.status === 'loading') {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0B0E0D] text-[#FAF8F3]">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#B99A61] border-t-transparent" />
        <p className="mt-4 text-xs uppercase tracking-[0.3em] text-[#B99A61]">
          Conectando Play TV 16:9…
        </p>
      </div>
    );
  }

  if (isRealEventRoute && resolvedEvent.status !== 'ready') {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0B0E0D] px-8 text-center text-[#FAF8F3]">
        <p className="font-serif text-3xl">
          {resolvedEvent.status === 'not_published'
            ? 'Celebración en borrador (no publicada)'
            : resolvedEvent.status === 'play_disabled'
              ? 'Aurevia Play deshabilitado en este evento'
              : 'Celebración no encontrada para proyección 16:9'}
        </p>
        {resolvedEvent.detailMessage && (
          <p className="mt-2 max-w-md text-xs text-white/70">{resolvedEvent.detailMessage}</p>
        )}
      </div>
    );
  }

  if (!isTvAuthorized) {
    return (
      <div
        className="flex h-screen w-screen items-center justify-center px-8"
        style={{ backgroundColor: theme.stageBg, color: theme.stageText }}
      >
        <div
          className="w-full max-w-md rounded-3xl p-8 text-center"
          style={{
            backgroundColor: 'rgba(255,255,255,0.04)',
            border: `1px solid ${theme.stageBorder}`,
          }}
        >
          <Lock className="mx-auto h-8 w-8" style={{ color: theme.accentColor }} />
          <p
            className="mt-3 text-xs font-bold uppercase tracking-[0.3em]"
            style={{ color: theme.accentColor }}
          >
            Play TV 16:9 · Acceso Vinculado
          </p>
          <h1 className="mt-2 text-3xl font-semibold" style={{ fontFamily: theme.fontEditorial }}>
            Vincula esta pantalla al evento
          </h1>
          <input
            type="password"
            value={tvKeyInput}
            onChange={(e) => setTvKeyInput(e.target.value)}
            placeholder="Token de pantalla (tv_...)"
            className="mt-5 w-full rounded-2xl border border-white/20 bg-black/30 px-4 py-3 text-sm text-white outline-none"
          />
          <button
            type="button"
            onClick={() => {
              if (tvKeyInput.trim()) setSearchParams({ tv: tvKeyInput.trim() });
            }}
            className="mt-3 w-full rounded-full py-3 text-xs font-bold uppercase tracking-widest"
            style={{
              backgroundColor: theme.accentColor,
              color: theme.accentButtonTextColor,
            }}
          >
            Conectar Pantalla Gigante
          </button>
        </div>
      </div>
    );
  }

  // Etiqueta fiel al estado real (corrige bug donde quedaba "Espera" en el Podio)
  const liveBadge = state.podiumRevealed
    ? { label: 'CEREMONIA FINAL', dot: theme.accentColor }
    : state.activeTiebreakDisplay
      ? { label: 'SORTEO DE DESEMPATE', dot: '#F59E0B' }
      : state.status === 'running'
        ? { label: 'EN EMISIÓN', dot: '#10B981' }
        : state.status === 'paused'
          ? { label: 'INTERMEDIO', dot: '#F59E0B' }
          : state.status === 'closed'
            ? { label: 'CLASIFICACIÓN OFICIAL', dot: theme.accentColor }
            : { label: 'BIENVENIDA', dot: theme.accentColor };

  const podiumFirst = podiumEvaluation.podium.find((p) => p.rank === 1);
  const podiumSecond = podiumEvaluation.podium.find((p) => p.rank === 2);
  const podiumThird = podiumEvaluation.podium.find((p) => p.rank === 3);

  return (
    <div
      className="relative flex h-screen w-screen flex-col justify-between overflow-hidden select-none px-[4.5vw] py-[3.6vh]"
      style={{
        background: `radial-gradient(ellipse at 50% 0%, ${theme.stageSecondaryBg} 0%, ${theme.stageBg} 72%)`,
        color: theme.stageText,
        fontFamily: `"${theme.fontBody}", sans-serif`,
      }}
    >
      {/* Luz cenital teatral y partículas sutiles */}
      <div
        className="play-ambient-glow pointer-events-none absolute -top-32 left-1/2 h-[42vh] w-[55vw] -translate-x-1/2 rounded-full blur-3xl"
        style={{ backgroundColor: theme.stageSpotlight }}
      />
      <SignatureAmbientField accentColor={theme.accentColor} />

      {/* Marco arquitectónico perimetral */}
      <div
        className="pointer-events-none absolute inset-[2.2vh_2.2vw] rounded-[28px]"
        style={{ border: `1px solid ${theme.stageBorder}` }}
      />

      {/* Overlay especial temporal cuando inicia la Hora Loca */}
      {horaLocaBannerVisible && (
        <div
          className="play-reveal pointer-events-none absolute inset-x-[12vw] top-[12vh] z-40 rounded-3xl px-10 py-6 text-center shadow-2xl"
          style={{
            background: `linear-gradient(135deg, ${theme.stageBg}F5, ${theme.primaryColor}F0)`,
            border: `2px solid ${theme.accentColor}`,
          }}
        >
          <p
            className="text-sm font-bold uppercase tracking-[0.36em]"
            style={{ color: theme.accentColor }}
          >
            Activación Especial en Pista
          </p>
          <h2
            className="mt-1 text-5xl font-semibold"
            style={{ fontFamily: theme.fontEditorial }}
          >
            ¡La Hora Loca ha comenzado! · Cuarta misión fotográfica abierta
          </h2>
        </div>
      )}

      {/* CABECERA BROADCAST MINIMALISTA */}
      <header className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <SignatureMonogramCrest
            monogram={theme.monogram}
            theme={theme}
            size="sm"
            onStage={true}
          />
          <div>
            <p
              className="text-xs font-bold uppercase tracking-[0.34em]"
              style={{ color: theme.accentColor }}
            >
              Aurevia Play
            </p>
            <p
              className="text-2xl font-semibold tracking-wide"
              style={{ fontFamily: theme.fontEditorial }}
            >
              {activeProfile.eventTitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {state.horaLocaActive && (
            <span
              className="rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.24em]"
              style={{
                backgroundColor: `${theme.accentColor}26`,
                color: theme.accentColor,
                border: `1px solid ${theme.accentColor}`,
              }}
            >
              Hora Loca Activa
            </span>
          )}

          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.22em] opacity-65">Invitados en juego</p>
            <p
              className="play-tabular text-3xl font-semibold leading-none"
              style={{ fontFamily: theme.fontEditorial, color: theme.accentColor }}
            >
              {leaderboard.length}
            </p>
          </div>

          <div
            className="inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.22em]"
            style={{
              backgroundColor: 'rgba(255,255,255,0.06)',
              border: `1px solid ${theme.stageBorder}`,
            }}
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: liveBadge.dot, boxShadow: `0 0 10px ${liveBadge.dot}` }}
            />
            {liveBadge.label}
          </div>
        </div>
      </header>

      {/* ESCENARIO PRINCIPAL 16:9 (UN ÚNICO PUNTO FOCAL DOMINANTE POR ESCENA) */}
      <main className="relative z-10 my-auto flex flex-1 items-center justify-center py-[2vh]">
        {/* ── 1. BIENVENIDA + QR ESCANEABLE REAL ── */}
        {scene === 'welcome' && (
          <div className="play-reveal grid w-full max-w-[82vw] grid-cols-12 items-center gap-12">
            <div className="col-span-7 space-y-6">
              <p
                className="text-sm font-bold uppercase tracking-[0.34em]"
                style={{ color: theme.accentColor }}
              >
                {activeProfile.occasionTag} · Experiencia Interactiva
              </p>
              <h1
                className="text-[clamp(3.2rem,5.4vw,5.6rem)] font-semibold leading-[1.04]"
                style={{ fontFamily: theme.fontEditorial }}
              >
                {activeProfile.honorees}
              </h1>
              <p
                className="max-w-2xl text-[clamp(1.35rem,2vw,2rem)] italic opacity-90"
                style={{ fontFamily: theme.fontEditorial, color: theme.accentColor }}
              >
                “Cuatro desafíos. Una celebración. Un campeón.”
              </p>

              <div className="grid max-w-2xl grid-cols-4 gap-3 pt-4">
                {PLAY_V2_OFFICIAL_ORDER.map((gk) => (
                  <div
                    key={gk}
                    className="rounded-2xl px-4 py-3.5"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.04)',
                      border: `1px solid ${theme.stageBorder}`,
                    }}
                  >
                    <p
                      className="text-xs font-bold tracking-[0.22em]"
                      style={{
                        fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                        color: theme.accentColor,
                      }}
                    >
                      ACTO {PLAY_V2_GAME_META[gk].roman}
                    </p>
                    <p
                      className="mt-1 text-lg font-medium leading-tight"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      {PLAY_V2_GAME_META[gk].title}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-5 flex flex-col items-center text-center">
              <SignatureQrCode url={joinUrl} size={250} accentColor={theme.accentColor} />
              <p
                className="mt-6 text-2xl font-semibold"
                style={{ fontFamily: theme.fontEditorial }}
              >
                Escanea con tu cámara para acreditarte
              </p>
              <p className="mt-1 text-sm opacity-70">
                Conserva tu pase durante toda la noche para competir por el podio oficial
              </p>
            </div>
          </div>
        )}

        {/* ── 2. BUMPER DE DESBLOQUEO CINEMATOGRÁFICO ── */}
        {scene === 'game_unlock' && unlockBumperGame && (
          <div className="play-reveal max-w-4xl text-center">
            <SignatureMonogramCrest
              monogram={PLAY_V2_GAME_META[unlockBumperGame].roman}
              theme={theme}
              size="xl"
              onStage={true}
            />
            <p
              className="mt-8 text-base font-bold uppercase tracking-[0.38em]"
              style={{ color: theme.accentColor }}
            >
              {PLAY_V2_GAME_META[unlockBumperGame].code} · Nuevo Desafío Abierto
            </p>
            <h2
              className="mt-3 text-[clamp(3.4rem,6vw,6rem)] font-semibold leading-none"
              style={{ fontFamily: theme.fontEditorial }}
            >
              {PLAY_V2_GAME_META[unlockBumperGame].title}
            </h2>
            <SignatureEditorialDivider accentColor={theme.accentColor} className="my-7" />
            <p className="mx-auto max-w-2xl text-2xl opacity-85">
              {PLAY_V2_GAME_META[unlockBumperGame].subtitle}
            </p>
          </div>
        )}

        {/* ── 3. TRIVIA BROADCAST 16:9 ── */}
        {scene === 'trivia' &&
          (() => {
            const qIdx = Math.min(
              state.triviaCursor.questionIndex,
              Math.max(0, config.trivia.questions.length - 1),
            );
            const q = config.trivia.questions[qIdx];
            if (!q) return null;
            const isFinal = qIdx === config.trivia.questions.length - 1;
            const showAnswer =
              state.triviaCursor.phase === 'reveal' || state.triviaCursor.phase === 'finished';

            const answers = leaderboard
              .map((p) => p.triviaAnswers.find((a) => a.questionId === q.id))
              .filter((a): a is NonNullable<typeof a> => Boolean(a));

            return (
              <div className="play-reveal flex w-full max-w-[84vw] flex-col gap-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span
                      className="play-tabular rounded-full px-5 py-2 text-sm font-bold uppercase tracking-[0.24em]"
                      style={{
                        backgroundColor: `${theme.accentColor}24`,
                        color: theme.accentColor,
                        border: `1px solid ${theme.accentColor}66`,
                      }}
                    >
                      ¿Cuánto me conoces? · Pregunta {qIdx + 1} / {config.trivia.questions.length}
                    </span>
                    {isFinal && (
                      <span
                        className="rounded-full px-5 py-2 text-sm font-bold uppercase tracking-[0.22em]"
                        style={{
                          backgroundColor: theme.accentColor,
                          color: theme.accentButtonTextColor,
                        }}
                      >
                        Pregunta Final · Puntuación Doble ×2
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-6">
                    <span className="play-tabular text-lg opacity-80">
                      {answers.length} de {leaderboard.length} respuestas selladas
                    </span>
                    <span
                      className={`play-tabular inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-2xl font-bold ${
                        state.triviaCursor.phase === 'open' && triviaSecsLeft <= 5 && triviaSecsLeft > 0
                          ? 'play-urgent text-rose-400'
                          : ''
                      }`}
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        border: `1px solid ${theme.stageBorder}`,
                      }}
                    >
                      <Clock className="h-6 w-6" style={{ color: theme.accentColor }} />
                      {state.triviaCursor.phase === 'open'
                        ? `${triviaSecsLeft}s`
                        : showAnswer
                          ? 'Respuesta Oficial'
                          : 'Preparados'}
                    </span>
                  </div>
                </div>

                <h2
                  className="text-center text-[clamp(2.5rem,4.1vw,4.4rem)] font-semibold leading-[1.14]"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  {q.prompt}
                </h2>

                <div className="grid grid-cols-2 gap-5 pt-2">
                  {q.options.map((opt, idx) => {
                    const isCorrect = idx === q.correctIndex;
                    const count = answers.filter((a) => a.selectedIndex === idx).length;
                    const pct = answers.length > 0 ? Math.round((count / answers.length) * 100) : 0;

                    return (
                      <div
                        key={idx}
                        className="relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl px-7 py-6 transition-all duration-500"
                        style={{
                          backgroundColor:
                            showAnswer && isCorrect
                              ? 'rgba(16, 185, 129, 0.22)'
                              : 'rgba(255, 255, 255, 0.05)',
                          border:
                            showAnswer && isCorrect
                              ? '2px solid #10B981'
                              : `1.5px solid ${theme.stageBorder}`,
                          opacity: showAnswer && !isCorrect ? 0.45 : 1,
                        }}
                      >
                        <div className="flex items-center gap-5 min-w-0">
                          <span
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-bold"
                            style={{
                              fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                              backgroundColor:
                                showAnswer && isCorrect ? '#10B981' : `${theme.accentColor}26`,
                              color: showAnswer && isCorrect ? '#FFFFFF' : theme.accentColor,
                              border: `1px solid ${
                                showAnswer && isCorrect ? '#10B981' : theme.accentColor
                              }`,
                            }}
                          >
                            {['A', 'B', 'C', 'D'][idx]}
                          </span>
                          <span className="text-[clamp(1.3rem,2vw,2rem)] font-medium leading-snug">
                            {opt}
                          </span>
                        </div>

                        {showAnswer && (
                          <div className="shrink-0 text-right">
                            <span className="play-tabular text-2xl font-bold">{pct}%</span>
                            {isCorrect && (
                              <div className="mt-1 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-emerald-400">
                                <CheckCircle2 className="h-4 w-4" />
                                Correcta
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

        {/* ── 4. EL GRAN DILEMA BROADCAST 16:9 ── */}
        {scene === 'dilemma' &&
          (() => {
            const idx = Math.min(
              state.dilemmaCursor.dilemmaIndex,
              Math.max(0, config.dilemma.items.length - 1),
            );
            const item = config.dilemma.items[idx];
            if (!item) return null;

            const votes = leaderboard
              .map((p) => p.dilemmaVotes.find((v) => v.dilemmaId === item.id))
              .filter((v): v is NonNullable<typeof v> => Boolean(v));
            const countA = votes.filter((v) => v.selectedIndex === 0).length;
            const pctA = votes.length > 0 ? Math.round((countA / votes.length) * 100) : 50;
            const pctB = votes.length > 0 ? 100 - pctA : 50;

            const showPct =
              state.dilemmaCursor.phase === 'percentages' ||
              state.dilemmaCursor.phase === 'reveal' ||
              state.dilemmaCursor.phase === 'finished' ||
              (state.dilemmaCursor.phase === 'voting' && dilemmaSecsLeft === 0);
            const showVerdict =
              state.dilemmaCursor.phase === 'reveal' || state.dilemmaCursor.phase === 'finished';

            return (
              <div className="play-reveal flex w-full max-w-[84vw] flex-col gap-6">
                <div className="flex items-center justify-between">
                  <span
                    className="play-tabular rounded-full px-5 py-2 text-sm font-bold uppercase tracking-[0.24em]"
                    style={{
                      backgroundColor: `${theme.accentColor}24`,
                      color: theme.accentColor,
                      border: `1px solid ${theme.accentColor}66`,
                    }}
                  >
                    El Gran Dilema · Duelo {idx + 1} de {config.dilemma.items.length}
                  </span>
                  <span className="play-tabular text-2xl font-semibold">
                    {state.dilemmaCursor.phase === 'voting' && dilemmaSecsLeft > 0
                      ? `${dilemmaSecsLeft}s · ${votes.length} votos recibidos`
                      : showVerdict
                        ? 'Veredicto Oficial Revelado'
                        : `${votes.length} predicciones cerradas`}
                  </span>
                </div>

                <h2
                  className="text-center text-[clamp(2.2rem,3.6vw,3.8rem)] font-semibold leading-tight"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  {item.prompt}
                </h2>

                <div className="relative grid h-[48vh] grid-cols-2 gap-8">
                  <div
                    className="pointer-events-none absolute left-1/2 top-1/2 z-20 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-xl font-bold tracking-widest shadow-2xl"
                    style={{
                      backgroundColor: theme.stageBg,
                      color: theme.accentColor,
                      border: `2px solid ${theme.accentColor}`,
                      fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                    }}
                  >
                    VS
                  </div>

                  {(
                    [
                      { i: 0, roman: 'I', label: item.optionALabel, photo: item.optionAPhotoUrl, pct: pctA },
                      { i: 1, roman: 'II', label: item.optionBLabel, photo: item.optionBPhotoUrl, pct: pctB },
                    ] as const
                  ).map((side) => {
                    const isOfficial = showVerdict && item.officialIndex === side.i;
                    return (
                      <div
                        key={side.i}
                        className="relative flex flex-col justify-between overflow-hidden rounded-[28px] p-8 transition-all duration-700"
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.05)',
                          border: isOfficial
                            ? '3px solid #10B981'
                            : `1.5px solid ${theme.stageBorder}`,
                          opacity: showVerdict && !isOfficial ? 0.52 : 1,
                        }}
                      >
                        {side.photo && (
                          <>
                            <img
                              src={side.photo}
                              alt={side.label}
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(8,10,12,0.3) 0%, rgba(8,10,12,0.86) 100%)',
                              }}
                            />
                          </>
                        )}

                        <div className="relative z-10 flex items-center justify-between">
                          <span
                            className="rounded-full px-4 py-1 text-xs font-bold uppercase tracking-[0.24em]"
                            style={{
                              backgroundColor: 'rgba(10,12,14,0.7)',
                              color: theme.accentColor,
                              border: `1px solid ${theme.accentColor}66`,
                            }}
                          >
                            Opción {side.roman}
                          </span>
                          {isOfficial && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white">
                              <CheckCircle2 className="h-4 w-4" />
                              Respuesta Oficial
                            </span>
                          )}
                        </div>

                        <div className="relative z-10">
                          <h3
                            className="text-[clamp(2rem,3vw,3.2rem)] font-semibold leading-tight"
                            style={{ fontFamily: theme.fontEditorial }}
                          >
                            {side.label}
                          </h3>

                          {showPct && (
                            <div className="mt-4">
                              <div className="flex items-baseline justify-between">
                                <span className="text-sm uppercase tracking-widest opacity-75">
                                  Votación del salón
                                </span>
                                <span
                                  className="play-tabular text-5xl font-bold"
                                  style={{ color: isOfficial ? '#34D399' : theme.accentColor }}
                                >
                                  {side.pct}%
                                </span>
                              </div>
                              <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-white/15">
                                <div
                                  className="h-full rounded-full transition-all duration-1000"
                                  style={{
                                    width: `${side.pct}%`,
                                    backgroundColor: isOfficial ? '#10B981' : theme.accentColor,
                                  }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {showVerdict && item.explanation && (
                  <p
                    className="text-center text-2xl italic opacity-90"
                    style={{ fontFamily: theme.fontEditorial, color: theme.accentColor }}
                  >
                    “{item.explanation}”
                  </p>
                )}
              </div>
            );
          })()}

        {/* ── 5. CUATRO MOMENTOS BROADCAST MOSAIC ── */}
        {scene === 'four_moments' &&
          (() => {
            const approvedPhotos = leaderboard.flatMap((p) =>
              config.fourMoments.missions
                .map((m) => {
                  const sub = p.moments[m.key];
                  if (!sub || sub.validationStatus !== 'approved') return null;
                  return {
                    url: sub.previewDataUrl,
                    missionTitle: m.title,
                    guestName: p.displayName,
                  };
                })
                .filter((x): x is NonNullable<typeof x> => Boolean(x)),
            );

            return (
              <div className="play-reveal flex w-full max-w-[84vw] flex-col gap-6">
                <div className="text-center">
                  <p
                    className="text-xs font-bold uppercase tracking-[0.34em]"
                    style={{ color: theme.accentColor }}
                  >
                    Capítulo III · Colección Fotográfica en Vivo
                  </p>
                  <h2
                    className="mt-1 text-5xl font-semibold"
                    style={{ fontFamily: theme.fontEditorial }}
                  >
                    Cuatro Momentos de la Celebración
                  </h2>
                </div>

                {approvedPhotos.length === 0 ? (
                  <div className="mx-auto my-8 grid max-w-4xl grid-cols-4 gap-5">
                    {config.fourMoments.missions.map((m, idx) => {
                      const locked = m.lockedUntilHoraLoca && !state.horaLocaActive;
                      return (
                        <div
                          key={m.key}
                          className="flex aspect-[3/4] flex-col justify-between rounded-3xl p-6"
                          style={{
                            backgroundColor: 'rgba(255,255,255,0.04)',
                            border: `1px solid ${locked ? 'rgba(255,255,255,0.12)' : theme.stageBorder}`,
                          }}
                        >
                          <span
                            className="text-sm font-bold tracking-widest"
                            style={{
                              fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                              color: theme.accentColor,
                            }}
                          >
                            {['I', 'II', 'III', 'IV'][idx]}
                          </span>
                          <div>
                            {locked && <Lock className="mb-2 h-5 w-5 opacity-60" />}
                            <h3
                              className="text-2xl font-semibold leading-tight"
                              style={{ fontFamily: theme.fontEditorial }}
                            >
                              {m.title}
                            </h3>
                            <p className="mt-2 text-xs opacity-70">{m.description}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid h-[54vh] grid-cols-4 gap-5">
                    {approvedPhotos.slice(-8).map((ph, idx) => (
                      <div
                        key={idx}
                        className="relative overflow-hidden rounded-3xl p-2.5"
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.06)',
                          border: `1px solid ${theme.stageBorder}`,
                        }}
                      >
                        <img
                          src={ph.url}
                          alt={ph.missionTitle}
                          className="h-full w-full rounded-2xl object-cover"
                        />
                        <div
                          className="absolute inset-x-2.5 bottom-2.5 rounded-b-2xl px-4 py-3"
                          style={{
                            background:
                              'linear-gradient(180deg, transparent, rgba(8,10,12,0.88))',
                          }}
                        >
                          <p
                            className="text-lg font-semibold leading-tight"
                            style={{ fontFamily: theme.fontEditorial }}
                          >
                            {ph.guestName}
                          </p>
                          <p className="text-xs opacity-75" style={{ color: theme.accentColor }}>
                            {ph.missionTitle}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

        {/* ── 6. EL MENSAJE SECRETO BROADCAST ── */}
        {scene === 'secret_message' && (
          <div className="play-reveal max-w-4xl text-center">
            {state.secretMessagePhase === 'revealed' ? (
              <div className="play-letter-unfold">
                <SignatureMonogramCrest
                  monogram={theme.monogram}
                  theme={theme}
                  size="lg"
                  onStage={true}
                />
                <p
                  className="mt-6 text-xs font-bold uppercase tracking-[0.36em]"
                  style={{ color: theme.accentColor }}
                >
                  Dedicatoria Oficial de los Anfitriones
                </p>
                <SignatureEditorialDivider accentColor={theme.accentColor} className="my-7" />
                <blockquote
                  className="text-[clamp(2.8rem,4.8vw,5rem)] italic leading-[1.2]"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  “{config.secretMessage.phrase}”
                </blockquote>
                <SignatureEditorialDivider accentColor={theme.accentColor} className="my-7" />
                <p
                  className="text-xl font-semibold tracking-[0.22em]"
                  style={{
                    fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                    color: theme.accentColor,
                  }}
                >
                  {config.secretMessage.signature}
                </p>
              </div>
            ) : (
              <div>
                <Sparkles className="mx-auto h-12 w-12" style={{ color: theme.accentColor }} />
                <p
                  className="mt-5 text-sm font-bold uppercase tracking-[0.34em]"
                  style={{ color: theme.accentColor }}
                >
                  Capítulo IV · El Mensaje Secreto
                </p>
                <h2
                  className="mt-3 text-[clamp(2.8rem,4.5vw,4.5rem)] font-semibold"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  Descifra la carta dedicada desde tu teléfono
                </h2>
                <div className="mt-10 flex flex-wrap justify-center gap-3">
                  {Array.from({
                    length: Math.max(
                      2,
                      config.secretMessage.scrambledTokens?.length ??
                        config.secretMessage.phrase.split(/\s+/).filter(Boolean).length,
                    ),
                  }).map((_, i) => (
                    <span
                      key={i}
                      className="rounded-2xl px-6 py-4 text-2xl tracking-[0.3em]"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.06)',
                        border: `1px solid ${theme.stageBorder}`,
                        color: theme.accentColor,
                      }}
                    >
                      •••••
                    </span>
                  ))}
                </div>
                <p className="mt-8 text-lg opacity-75">
                  {leaderboard.filter((p) => p.secretMessageAttempt?.isSolved).length} invitado(s) ya han descifrado la dedicatoria
                </p>
              </div>
            )}
          </div>
        )}

        {/* ── 7. CLASIFICACIÓN COMPETITIVA BROADCAST ── */}
        {scene === 'leaderboard' && (
          <div className="play-reveal w-full max-w-[78vw]">
            <div className="mb-8 text-center">
              <p
                className="text-xs font-bold uppercase tracking-[0.34em]"
                style={{ color: theme.accentColor }}
              >
                Tabla de Honor en Tiempo Real
              </p>
              <h2
                className="mt-1 text-5xl font-semibold"
                style={{ fontFamily: theme.fontEditorial }}
              >
                Clasificación General de la Velada
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {leaderboard.slice(0, 8).map((p, idx) => {
                const rank = idx + 1;
                const prog = getParticipantGameProgress(p, config);
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-4 rounded-3xl px-6 py-4"
                    style={{
                      backgroundColor:
                        rank <= 3 ? `${theme.accentColor}1A` : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${rank <= 3 ? theme.accentColor : theme.stageBorder}`,
                    }}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {rank <= 3 && p.totalPoints > 0 ? (
                        <SignaturePodiumMedallion rank={rank as 1 | 2 | 3} size="sm" />
                      ) : (
                        <span className="play-tabular flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm font-bold">
                          {rank}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p
                            className="truncate text-2xl font-semibold"
                            style={{ fontFamily: theme.fontEditorial }}
                          >
                            {p.displayName}
                          </p>
                          {prog.eligibleForPodium && (
                            <Crown className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} />
                          )}
                        </div>
                        <p className="text-xs opacity-65">
                          {p.tableName} · <span className="font-mono">{p.deviceCode}</span>
                        </p>
                      </div>
                    </div>

                    <span
                      className="play-tabular text-3xl font-bold"
                      style={{ color: theme.accentColor }}
                    >
                      {p.totalPoints.toLocaleString('es-CO')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── 8. CEREMONIA DE DESEMPATE BROADCAST ── */}
        {scene === 'tiebreak' &&
          state.activeTiebreakDisplay &&
          (() => {
            const tb = state.activeTiebreakDisplay;
            return (
              <div className="play-reveal max-w-5xl text-center">
                <p
                  className="text-sm font-bold uppercase tracking-[0.36em]"
                  style={{ color: theme.accentColor }}
                >
                  Desempate Oficial · {tb.rank}° Puesto ·{' '}
                  <span className="play-tabular">{tb.tiedPoints.toLocaleString('es-CO')} pts</span>
                </p>

                <p
                  className="mx-auto mt-5 max-w-4xl text-[clamp(1.5rem,2.4vw,2.4rem)] leading-relaxed"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  {TIEBREAK_ANNOUNCEMENT_TEXT}
                </p>

                <SignatureEditorialDivider accentColor={theme.accentColor} className="my-7" />

                <div className="mt-6 flex flex-wrap justify-center gap-6">
                  {tb.candidateIds.map((cid, idx) => {
                    const cand = state.participants[cid];
                    if (!cand) return null;
                    const isWinner = tb.step === 'resolved' && tb.winnerId === cid;
                    const isLit = tb.step !== 'resolved' && tiebreakCursor === idx;

                    return (
                      <div
                        key={cid}
                        className="min-w-[260px] rounded-3xl px-8 py-6 transition-all duration-200"
                        style={{
                          backgroundColor: isWinner
                            ? 'rgba(16,185,129,0.24)'
                            : isLit
                              ? `${theme.accentColor}30`
                              : 'rgba(255,255,255,0.05)',
                          border: isWinner
                            ? '2.5px solid #10B981'
                            : isLit
                              ? `2px solid ${theme.accentColor}`
                              : `1px solid ${theme.stageBorder}`,
                          transform: isWinner ? 'scale(1.08)' : isLit ? 'scale(1.03)' : 'scale(1)',
                        }}
                      >
                        <p
                          className="text-3xl font-semibold"
                          style={{ fontFamily: theme.fontEditorial }}
                        >
                          {cand.displayName}
                        </p>
                        <p className="mt-1 font-mono text-sm opacity-80">{cand.deviceCode}</p>
                        <p className="mt-1 text-xs opacity-60">{cand.tableName}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

        {/* ── 9. GRAN FINAL — PODIO CINEMATOGRÁFICO SINCRONIZADO (Intro -> 3° -> 2° -> Suspenso -> 1°) ── */}
        {scene === 'podium' && (
          <div className="play-reveal relative flex w-full max-w-[84vw] flex-col items-center">
            {/* Haz de luz focalizada sobre el campeón */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-[42vh] w-[34vw] -translate-x-1/2 rounded-full blur-3xl transition-opacity duration-1000"
              style={{
                background: `radial-gradient(ellipse at center, ${theme.accentColor}44 0%, transparent 72%)`,
                opacity: podiumRevealStep >= 3 ? 1 : 0.25,
              }}
            />

            <p
              className="relative z-10 text-sm font-bold uppercase tracking-[0.38em]"
              style={{ color: theme.accentColor }}
            >
              Gran Ceremonia de Premiación
            </p>
            <h2
              className="relative z-10 mt-1 text-[clamp(2.5rem,4.2vw,4.2rem)] font-semibold"
              style={{ fontFamily: theme.fontEditorial }}
            >
              Podio Oficial · {activeProfile.eventTitle}
            </h2>

            {podiumRevealStep === 3 && (
              <div
                className="relative z-10 mt-3 inline-flex items-center gap-2 rounded-full border px-5 py-1.5 text-xs font-bold uppercase tracking-[0.28em] animate-pulse"
                style={{
                  borderColor: `${theme.accentColor}88`,
                  backgroundColor: `${theme.accentColor}22`,
                  color: theme.accentColor,
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Revelando al Primer Puesto…
              </div>
            )}

            {podiumEvaluation.podium.length === 0 ? (
              <p className="mt-12 text-2xl opacity-75">
                Aún no se registran participantes elegibles con los cuatro desafíos completados.
              </p>
            ) : (
              <div className="relative z-10 mt-8 grid w-full grid-cols-3 items-end gap-6 sm:gap-8">
                {/* 2° PUESTO — PLATA (Izquierda) */}
                <div
                  className="flex flex-col items-center text-center transition-all duration-700"
                  style={{
                    opacity: podiumSecond ? (podiumRevealStep >= 2 ? 1 : 0.08) : 0,
                    transform: podiumRevealStep >= 2 ? 'translateY(0)' : 'translateY(26px)',
                  }}
                >
                  {podiumSecond && (
                    <>
                      <SignaturePodiumMedallion rank={2} size="md" />
                      <h3
                        className="mt-3 text-2xl font-semibold sm:text-3xl"
                        style={{ fontFamily: theme.fontEditorial }}
                      >
                        {podiumSecond.participant.displayName}
                      </h3>
                      <p className="text-xs font-medium tracking-wide opacity-75">
                        {podiumSecond.participant.tableName}
                      </p>
                      <p
                        className="play-tabular mt-2 text-2xl font-bold"
                        style={{ color: theme.isDarkSurface ? '#E2E8F0' : '#475569' }}
                      >
                        {podiumSecond.participant.totalPoints.toLocaleString('es-CO')} pts
                      </p>
                      {podiumSecond.prizeTitle && (
                        <p className="mt-1 text-sm opacity-80">{podiumSecond.prizeTitle}</p>
                      )}
                      <div
                        className="relative mt-5 flex h-[16vh] w-full flex-col items-center justify-center overflow-hidden rounded-t-3xl shadow-2xl"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(226,232,240,0.30) 0%, rgba(148,163,184,0.12) 60%, rgba(15,23,42,0.08) 100%)',
                          borderTop: '3px solid #E2E8F0',
                          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), 0 -10px 28px rgba(226,232,240,0.14)',
                        }}
                      >
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-white/25 to-transparent" />
                        <span
                          className="text-3xl font-semibold tracking-widest"
                          style={{
                            fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                            color: theme.isDarkSurface ? '#F1F5F9' : '#334155',
                          }}
                        >
                          II
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.26em] opacity-70">
                          Plata
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* 1° CAMPEÓN — ORO (Centro Elevado Protagonista) */}
                <div
                  className="flex flex-col items-center text-center transition-all duration-1000"
                  style={{
                    opacity: podiumFirst ? (podiumRevealStep >= 4 ? 1 : podiumRevealStep === 3 ? 0.22 : 0.08) : 0,
                    transform:
                      podiumRevealStep >= 4 ? 'translateY(0) scale(1)' : 'translateY(32px) scale(0.95)',
                  }}
                >
                  {podiumFirst && (
                    <>
                      <div className="relative flex items-center justify-center">
                        <SignaturePodiumMedallion rank={1} size="lg" />
                        <span
                          className="absolute -right-4 -top-2 flex h-9 w-9 items-center justify-center rounded-full border shadow-lg"
                          style={{
                            backgroundColor: theme.stageBg,
                            borderColor: theme.accentColor,
                            color: theme.accentColor,
                          }}
                        >
                          <Trophy className="h-4 w-4" />
                        </span>
                      </div>
                      <p
                        className="mt-3 text-xs font-bold uppercase tracking-[0.3em]"
                        style={{ color: theme.accentColor }}
                      >
                        Primer Puesto
                      </p>
                      <h3
                        className="mt-1 text-4xl font-semibold leading-tight sm:text-5xl"
                        style={{ fontFamily: theme.fontEditorial }}
                      >
                        {podiumFirst.participant.displayName}
                      </h3>
                      <p className="mt-1 text-sm font-medium tracking-wide opacity-80">
                        {podiumFirst.participant.tableName}
                      </p>
                      <p
                        className="play-tabular mt-2 text-3xl font-bold"
                        style={{ color: theme.accentColor }}
                      >
                        {podiumFirst.participant.totalPoints.toLocaleString('es-CO')} pts
                      </p>
                      {podiumFirst.prizeTitle && (
                        <p
                          className="mt-1.5 rounded-full px-4 py-1 text-sm font-semibold"
                          style={{
                            backgroundColor: `${theme.accentColor}26`,
                            color: theme.accentColor,
                          }}
                        >
                          {podiumFirst.prizeTitle}
                        </p>
                      )}
                      {podiumFirst.wonByTiebreak && (
                        <p className="mt-1 text-xs opacity-80" style={{ color: theme.accentColor }}>
                          Ganador por sorteo oficial de desempate
                        </p>
                      )}
                      <div
                        className="relative mt-5 flex h-[24vh] w-full flex-col items-center justify-center overflow-hidden rounded-t-3xl shadow-2xl"
                        style={{
                          background: `linear-gradient(180deg, ${theme.accentColor}52 0%, ${theme.accentColor}1C 58%, ${theme.accentColor}08 100%)`,
                          borderTop: `4px solid ${theme.accentColor}`,
                          boxShadow: `inset 0 1px 0 rgba(255,248,237,0.5), 0 -16px 48px ${theme.stageSpotlight}`,
                        }}
                      >
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-white/25 to-transparent" />
                        <span
                          className="text-5xl font-semibold tracking-widest"
                          style={{
                            fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                            color: theme.accentColor,
                          }}
                        >
                          I
                        </span>
                        <span
                          className="text-[10px] font-bold uppercase tracking-[0.28em]"
                          style={{ color: theme.accentColor }}
                        >
                          Oro
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* 3° PUESTO — BRONCE (Derecha) */}
                <div
                  className="flex flex-col items-center text-center transition-all duration-700"
                  style={{
                    opacity: podiumThird ? (podiumRevealStep >= 1 ? 1 : 0.08) : 0,
                    transform: podiumRevealStep >= 1 ? 'translateY(0)' : 'translateY(26px)',
                  }}
                >
                  {podiumThird && (
                    <>
                      <SignaturePodiumMedallion rank={3} size="md" />
                      <h3
                        className="mt-3 text-2xl font-semibold sm:text-3xl"
                        style={{ fontFamily: theme.fontEditorial }}
                      >
                        {podiumThird.participant.displayName}
                      </h3>
                      <p className="text-xs font-medium tracking-wide opacity-75">
                        {podiumThird.participant.tableName}
                      </p>
                      <p
                        className="play-tabular mt-2 text-2xl font-bold"
                        style={{ color: theme.isDarkSurface ? '#E6B48A' : '#8C5832' }}
                      >
                        {podiumThird.participant.totalPoints.toLocaleString('es-CO')} pts
                      </p>
                      {podiumThird.prizeTitle && (
                        <p className="mt-1 text-sm opacity-80">{podiumThird.prizeTitle}</p>
                      )}
                      <div
                        className="relative mt-5 flex h-[11.5vh] w-full flex-col items-center justify-center overflow-hidden rounded-t-3xl shadow-xl"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(217,167,130,0.30) 0%, rgba(166,110,68,0.12) 65%, rgba(0,0,0,0.06) 100%)',
                          borderTop: '3px solid #D9A782',
                          boxShadow: 'inset 0 1px 0 rgba(255,240,225,0.35), 0 -8px 24px rgba(217,167,130,0.14)',
                        }}
                      >
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-white/20 to-transparent" />
                        <span
                          className="text-3xl font-semibold tracking-widest"
                          style={{
                            fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                            color: theme.isDarkSurface ? '#F2CAA7' : '#7C4D2B',
                          }}
                        >
                          III
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.26em] opacity-70">
                          Bronce
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* PIE DE EMISIÓN DISCRETO */}
      <footer className="relative z-10 flex items-center justify-between text-xs uppercase tracking-[0.26em] opacity-55">
        <span>{activeProfile.eventDateLabel}</span>
        <span>Aurevia Signature Entertainment</span>
        <span className="play-tabular">
          {new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </footer>
    </div>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  MonitorPlay,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SIGNATURE_DEMO } from '@/features/demo/signatureDemo';
import {
  PlayV2DilemmaGame,
  PlayV2FourMomentsGame,
  PlayV2SecretMessageGame,
  PlayV2TriviaGame,
} from '@/features/play-v2/components/PlayV2GameViews';
import { resolvePlayV2Theme } from '@/features/play-v2/themeAdapter';
import { PLAY_V2_GAME_META, type PlayV2GameKey, type PlayV2MissionKey } from '@/features/play-v2/types';
import { usePlayV2LocalSession } from '@/features/play-v2/usePlayV2LocalSession';
import { appendReturnTo } from '@/lib/demoReturnNavigation';
import { MOTION_EASING, navigateToCinematicScene } from './motionDesignSystem';
import { COMMERCIAL_DEMO_CONFIG, PLAY_SAMPLE_PHOTOS } from './usePlayMiniDemo';

export type SequentialPlayStep = PlayV2GameKey | 'results';

export const SEQUENTIAL_STEPS: readonly PlayV2GameKey[] = [
  'trivia',
  'dilemma',
  'four_moments',
  'secret_message',
] as const;

const STEP_LABELS: Record<PlayV2GameKey, string> = {
  trivia: 'Trivia',
  dilemma: 'El Gran Dilema',
  four_moments: 'Cuatro Momentos',
  secret_message: 'El Mensaje Secreto',
};

const STEP_NEXT_CTA: Record<PlayV2GameKey, string> = {
  trivia: 'Continuar a El Gran Dilema',
  dilemma: 'Continuar a Cuatro Momentos',
  four_moments: 'Continuar a Experiencia Final',
  secret_message: 'Ver resultados finales',
};

const { event } = SIGNATURE_DEMO;

interface SequentialPlayStageProps {
  step: SequentialPlayStep;
  roundKey: number;
  soundEnabled: boolean;
  reducedMotion: boolean;
  onToggleSound: () => void;
  onStepChange: (nextStep: SequentialPlayStep) => void;
  onResetCurrent: () => void;
  onRestartAll: () => void;
  onExit: () => void;
}

export default function SequentialPlayStage({
  step,
  roundKey,
  soundEnabled,
  reducedMotion,
  onToggleSound,
  onStepChange,
  onResetCurrent,
  onRestartAll,
  onExit,
}: SequentialPlayStageProps) {
  const stagePanelRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);
  const lastUnlockedStepRef = useRef<string>('');

  const liveConfig = useMemo(
    () => ({
      ...COMMERCIAL_DEMO_CONFIG,
      soundEffectsEnabled: soundEnabled,
      secretMessage: {
        ...COMMERCIAL_DEMO_CONFIG.secretMessage,
        soundEnabled,
      },
    }),
    [soundEnabled],
  );

  const theme = useMemo(
    () => ({
      ...resolvePlayV2Theme(event.config, liveConfig, 'romantic_ivory'),
      heroImageUrl: event.coverPhotoUrl,
    }),
    [liveConfig],
  );

  // Estado temporal 100% en memoria: nunca escribe en Supabase ni afecta eventos reales
  const session = usePlayV2LocalSession({
    slug: 'signature-home-demo',
    eventTitle: event.headline,
    honorees: event.coupleOrHonoree,
    eventDateLabel: event.dateLabel,
    config: liveConfig,
    inMemory: true,
    pausedPolling: true,
  });

  const {
    myParticipant,
    registerParticipant,
    resetSingleGameInLab,
    setTriviaStep,
    setDilemmaStep,
    setSecretMessagePhase,
  } = session;

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    registerParticipant('Invitado de demostración');
  }, [registerParticipant]);

  // Asegura que el juego activo inicie abierto sin alterar el progreso de otros pasos ya completados
  useEffect(() => {
    if (!myParticipant || step === 'results') return;
    const key = `${step}-${roundKey}`;
    if (lastUnlockedStepRef.current === key) return;
    lastUnlockedStepRef.current = key;

    const alreadyDone =
      (step === 'trivia' && myParticipant.triviaAnswers.length > 0) ||
      (step === 'dilemma' && myParticipant.dilemmaVotes.length > 0) ||
      (step === 'four_moments' &&
        liveConfig.fourMoments.missions.every(
          (m) => myParticipant.moments[m.key]?.validationStatus === 'approved',
        )) ||
      (step === 'secret_message' && Boolean(myParticipant.secretMessageAttempt?.isSolved));

    // Solo reiniciamos si aún no estaba completado o si el usuario pulsó explícitamente Repetir
    if (!alreadyDone || roundKey > 0) {
      resetSingleGameInLab(step);
    }
  }, [liveConfig.fourMoments.missions, myParticipant, resetSingleGameInLab, roundKey, step]);

  // Transición cinematográfica GSAP entre escenas del recorrido
  useGSAP(
    () => {
      if (reducedMotion || !stagePanelRef.current) return;
      gsap.fromTo(
        stagePanelRef.current,
        { opacity: 0.25, y: 16, scale: 0.99 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.42,
          ease: MOTION_EASING.editorialReveal,
          clearProps: 'transform,opacity',
        },
      );
    },
    { dependencies: [step, roundKey, reducedMotion] },
  );

  if (!myParticipant) return null;

  const participantId = myParticipant.id;
  const completedMap: Record<PlayV2GameKey, boolean> = {
    trivia:
      session.state.triviaCursor.phase === 'reveal' ||
      session.state.triviaCursor.phase === 'finished' ||
      myParticipant.triviaAnswers.length > 0,
    dilemma:
      session.state.dilemmaCursor.phase === 'reveal' ||
      session.state.dilemmaCursor.phase === 'finished' ||
      myParticipant.dilemmaVotes.length > 0,
    four_moments: liveConfig.fourMoments.missions.every(
      (m) => myParticipant.moments[m.key]?.validationStatus === 'approved',
    ),
    secret_message:
      session.state.secretMessagePhase === 'revealed' ||
      Boolean(myParticipant.secretMessageAttempt?.isSolved),
  };

  const completedCount = SEQUENTIAL_STEPS.filter((k) => completedMap[k]).length;
  const currentStepIdx = step === 'results' ? SEQUENTIAL_STEPS.length : SEQUENTIAL_STEPS.indexOf(step);
  const progressPercent =
    step === 'results'
      ? 100
      : Math.round(((currentStepIdx + (completedMap[step] ? 1 : 0.35)) / SEQUENTIAL_STEPS.length) * 100);

  const shared = {
    config: liveConfig,
    state: session.state,
    participant: myParticipant,
    theme,
  };

  const goPrev = () => {
    if (step === 'results') {
      onStepChange('secret_message');
      return;
    }
    const idx = SEQUENTIAL_STEPS.indexOf(step);
    if (idx > 0) onStepChange(SEQUENTIAL_STEPS[idx - 1]);
  };

  const goNext = () => {
    if (step === 'results') return;
    const idx = SEQUENTIAL_STEPS.indexOf(step);
    if (idx + 1 < SEQUENTIAL_STEPS.length) {
      onStepChange(SEQUENTIAL_STEPS[idx + 1]);
    } else {
      onStepChange('results');
    }
  };

  const handleGoToPlanCelebra = () => {
    onExit();
    window.requestAnimationFrame(() => {
      const target = document.getElementById('plan-experience') ?? document.getElementById('planes');
      if (target) {
        target.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
      }
    });
  };

  const handleGoToLive = () => {
    onExit();
    window.requestAnimationFrame(() => navigateToCinematicScene('live'));
  };

  return (
    <div className="space-y-5">
      {/* Barra superior integrada de progreso y navegación secuencial */}
      <div className="border border-[#B99A65]/35 bg-[#141210]/95 p-4 text-[#FAF7F2] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D7BD91]">
              {step === 'results'
                ? 'Recorrido completado · Gran Final'
                : `Experiencia 0${currentStepIdx + 1} de 04 · ${STEP_LABELS[step]}`}
            </p>
            <h3 className="mt-0.5 font-serif text-xl font-light text-[#FAF7F2] sm:text-2xl">
              {step === 'results' ? 'Tu resumen de celebración' : PLAY_V2_GAME_META[step].title}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Silenciar efectos de sonido' : 'Activar efectos de sonido'}
              className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#EDE2D2]/20 bg-[#080808]/60 px-3 text-[11px] font-medium text-[#EDE2D2] transition hover:border-[#B99A65]"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[#D7BD91]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[#EDE2D2]/60" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Sonido activo' : 'Sin sonido'}</span>
            </button>

            {step !== 'results' && (
              <button
                type="button"
                onClick={onResetCurrent}
                aria-label="Repetir experiencia actual"
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#EDE2D2]/20 bg-[#080808]/60 px-3 text-[11px] font-medium text-[#EDE2D2] transition hover:border-[#B99A65]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#D7BD91]" aria-hidden="true" />
                <span className="hidden sm:inline">Repetir</span>
              </button>
            )}

            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#B99A65]/50 bg-[#211C18] px-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#DFC69C] transition hover:bg-[#342D27]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </div>

        {/* Barra de progreso continuo + saltos directos */}
        <div className="mt-4 h-[2px] w-full bg-[#EDE2D2]/15">
          <div
            className="h-full bg-[#D7BD91] transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <nav
          aria-label="Pasos de la demostración"
          className="mt-3 flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {SEQUENTIAL_STEPS.map((k, idx) => {
            const isCurrent = step === k;
            const isDone = completedMap[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => onStepChange(k)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 border px-3 text-[11px] font-medium tracking-[0.06em] transition ${
                  isCurrent
                    ? 'border-[#D7BD91] bg-[#D7BD91] text-[#080808]'
                    : isDone
                      ? 'border-[#B99A65]/55 bg-[#211C18] text-[#DFC69C]'
                      : 'border-[#EDE2D2]/15 bg-transparent text-[#EDE2D2]/70 hover:border-[#B99A65]/45'
                }`}
              >
                {isDone && !isCurrent && <CheckCircle2 className="h-3 w-3 text-[#D7BD91]" aria-hidden="true" />}
                <span>0{idx + 1} · {STEP_LABELS[k]}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Escenario activo de la secuencia */}
      <div
        ref={stagePanelRef}
        className="mx-auto max-w-3xl"
      >
        {step === 'trivia' && (
          <PlayV2TriviaGame
            {...shared}
            onSubmitAnswer={(q, a) => session.submitTriviaAnswer(participantId, q, a)}
            demoControls={{
              onBackToHub: onExit,
              onResetGame: onResetCurrent,
              hasNext: false,
              onNextQuestion: goNext,
              onAfterAnswer: () => setTriviaStep(0, 'reveal'),
              commercialQuickDemo: true,
              visibleOptionsCount: 3,
              instantSubmitOnSelect: true,
              hideFooterControls: true,
              reducedMotion,
            }}
          />
        )}

        {step === 'dilemma' && (
          <PlayV2DilemmaGame
            {...shared}
            onSubmitVote={(q, o) => session.submitDilemmaVote(participantId, q, o)}
            demoControls={{
              onBackToHub: onExit,
              onResetGame: onResetCurrent,
              hasNext: false,
              onNextDilemma: goNext,
              simulatedResults: true,
              commercialQuickDemo: true,
              instantVoteOnSelect: true,
              hideFooterControls: true,
              demoSeedVotes: [7, 4],
              onAfterVote: () => setDilemmaStep(0, 'reveal'),
            }}
          />
        )}

        {step === 'four_moments' && (
          <PlayV2FourMomentsGame
            {...shared}
            slug="signature-home-demo"
            demoSamplePhotos={PLAY_SAMPLE_PHOTOS}
            sampleOnly={true}
            commercialQuickDemo={true}
            onUploadMissionPhoto={(mission: PlayV2MissionKey, url: string, frame: string) =>
              session.submitMomentPhoto(participantId, mission, url, frame, true)
            }
          />
        )}

        {step === 'secret_message' && (
          <PlayV2SecretMessageGame
            {...shared}
            onSubmitAttempt={(words) => session.submitSecretMessageAttempt(participantId, words)}
            demoControls={{
              onBackToHub: onExit,
              onResetGame: onResetCurrent,
              targetPhraseWords: liveConfig.secretMessage.phrase.split(' '),
              onRevealEnvelope: () => setSecretMessagePhase('revealed'),
              commercialQuickDemo: true,
              autoVerifyOnComplete: true,
              hideFooterControls: true,
            }}
          />
        )}

        {/* Controles continuos debajo de cada juego para avanzar, retroceder o saltar sin volver al menú */}
        {step !== 'results' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border border-[#EDE2D2]/15 bg-[#141210] px-4 py-3 text-[#FAF7F2]">
            <div className="flex items-center gap-2">
              {currentStepIdx > 0 && (
                <button
                  type="button"
                  onClick={goPrev}
                  className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#EDE2D2]/25 px-4 text-xs font-medium text-[#EDE2D2] transition hover:border-[#D7BD91]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Anterior</span>
                </button>
              )}

              {!completedMap[step] && (
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#EDE2D2]/20 px-4 text-xs font-medium text-[#EDE2D2]/80 transition hover:border-[#D7BD91] hover:text-[#FAF7F2]"
                >
                  <span>Saltar</span>
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={goNext}
              className={`inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 border px-6 text-xs font-semibold uppercase tracking-[0.16em] transition sm:flex-initial ${
                completedMap[step]
                  ? 'border-[#DFC69C] bg-[#DFC69C] text-[#080808] shadow-[0_12px_30px_rgba(215,189,145,0.28)] hover:bg-[#EDE2D2]'
                  : 'border-[#B99A65]/55 bg-[#211C18] text-[#DFC69C] hover:border-[#DFC69C]'
              }`}
            >
              <span>{STEP_NEXT_CTA[step]}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* 5. GRAN FINAL COMERCIAL */}
        {step === 'results' && (
          <div className="play-reveal relative overflow-hidden border border-[#B99A65]/65 bg-gradient-to-b from-[#1A1613] via-[#211C18] to-[#080808] p-6 text-center text-[#FAF7F2] shadow-[0_32px_80px_rgba(0,0,0,0.65)] sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full bg-[#B99A65]/20 blur-3xl"
            />

            <div className="relative z-10 mx-auto max-w-2xl">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#D7BD91]/60 bg-[#B99A65]/20 text-[#DFC69C]">
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </div>

              <p className="mt-4 text-[10.5px] font-semibold uppercase tracking-[0.28em] text-[#D7BD91]">
                Gran Final · Demostración completada
              </p>

              <h3 className="mt-3 font-serif text-[clamp(1.85rem,4.4vw,3.15rem)] font-light leading-[1.06] tracking-[-0.02em] text-[#FAF7F2]">
                Ahora imagina a todos tus invitados viviendo esta{' '}
                <span className="italic text-[#DFC69C]">experiencia.</span>
              </h3>

              <p className="mt-3 text-base leading-relaxed text-[#EDE2D2]/85">
                Una celebración donde todos participan y nadie es simplemente un espectador.
              </p>

              {/* Resumen real de progreso y puntuación de la sesión temporal */}
              <div className="mt-6 grid grid-cols-2 gap-3 border-y border-[#EDE2D2]/15 py-5">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7BD91]">
                    Progreso completado
                  </p>
                  <p className="mt-1 font-serif text-2xl text-[#FAF7F2] sm:text-3xl">
                    {completedCount} / 4
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7BD91]">
                    Puntuación demo
                  </p>
                  <p className="mt-1 font-serif text-2xl text-[#DFC69C] sm:text-3xl">
                    {myParticipant.totalPoints.toLocaleString('es-CO')} pts
                  </p>
                </div>
              </div>

              {/* Transición hacia Aurevia Live (plus opcional) y Plan Celebra */}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={handleGoToPlanCelebra}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 border border-[#B99A65] bg-[#B99A65] px-7 text-xs font-bold uppercase tracking-[0.18em] text-[#080808] transition hover:bg-[#D7BD91]"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Conocer Plan Celebra · $130.000 COP</span>
                </button>

                <button
                  type="button"
                  onClick={handleGoToLive}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 border border-[#EDE2D2]/30 bg-[#141210] px-6 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition hover:border-[#D7BD91] hover:text-[#D7BD91]"
                >
                  <MonitorPlay className="h-4 w-4 text-[#B99A65]" aria-hidden="true" />
                  <span>Ver plus en Aurevia Live</span>
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-[#EDE2D2]/80">
                <button
                  type="button"
                  onClick={() => {
                    initializedRef.current = false;
                    onRestartAll();
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 underline decoration-[#B99A65]/60 underline-offset-4 transition hover:text-[#FAF7F2]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Volver a iniciar recorrido</span>
                </button>

                <Link
                  to={appendReturnTo(SIGNATURE_DEMO.play, '/#play')}
                  className="inline-flex min-h-[40px] items-center gap-1 underline decoration-[#B99A65]/60 underline-offset-4 transition hover:text-[#FAF7F2]"
                >
                  <span>Abrir portal completo</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

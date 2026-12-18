import { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Clock, Flame, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { getGeneralLeaderboard } from '../playV2LocalEngine';
import { playV2Sound } from '../soundEffects';
import type { PlayV2ResolvedTheme } from '../themeAdapter';
import type { PlayV2Config, PlayV2EngineState, PlayV2Participant } from '../types';

/* ─────────────────────────────────────────────────────────────────────────────
 * JUEGO 01 — ¿CUÁNTO ME CONOCES? (CONCURSO TELEVISIVO PREMIUM)
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2TriviaGame({
  config,
  state,
  participant,
  theme,
  onSubmitAnswer,
  demoControls,
}: {
  config: PlayV2Config;
  state: PlayV2EngineState;
  participant: PlayV2Participant;
  theme: PlayV2ResolvedTheme;
  onSubmitAnswer: (questionId: string, optionIdx: 0 | 1 | 2 | 3) => void;
  demoControls?: {
    onAfterAnswer?: () => void;
    onNextQuestion: () => void;
    hasNext: boolean;
    onBackToHub: () => void;
    onResetGame: () => void;
    commercialQuickDemo?: boolean;
    visibleOptionsCount?: 3 | 4;
    instantSubmitOnSelect?: boolean;
    hideFooterControls?: boolean;
    reducedMotion?: boolean;
  };
}) {
  const questions = config.trivia.questions;
  const cursor = state.triviaCursor;
  const currentIndex = Math.min(cursor.questionIndex, Math.max(0, questions.length - 1));
  const question = questions[currentIndex];
  const isQuickDemo = Boolean(demoControls?.commercialQuickDemo);
  const isFinal = !isQuickDemo && currentIndex === questions.length - 1;
  const durationSec = isFinal ? config.trivia.finalQuestionSeconds : config.trivia.questionSeconds;

  const [secondsLeft, setSecondsLeft] = useState(durationSec);
  const [selectedDraft, setSelectedDraft] = useState<0 | 1 | 2 | 3 | null>(null);
  const [animatedScore, setAnimatedScore] = useState(0);
  const autoSubmittedRef = useRef<string | null>(null);

  // Reiniciar selección borrador al cambiar de pregunta
  useEffect(() => {
    setSelectedDraft(null);
  }, [question?.id]);

  useEffect(() => {
    const compute = () => {
      if (cursor.phase !== 'open' || !cursor.openedAtMs) {
        setSecondsLeft(cursor.phase === 'idle' ? durationSec : 0);
        return;
      }
      const elapsed = Math.floor((Date.now() - cursor.openedAtMs) / 1000);
      setSecondsLeft(Math.max(0, durationSec - elapsed));
    };
    compute();
    const id = window.setInterval(compute, 250);
    return () => window.clearInterval(id);
  }, [cursor.phase, cursor.openedAtMs, durationSec]);

  const myAnswer = question
    ? participant.triviaAnswers.find((a) => a.questionId === question.id)
    : undefined;

  // Si el invitado marcó una opción pero el reloj llega a 0 antes de confirmar, enviarla automáticamente
  useEffect(() => {
    if (
      question &&
      cursor.phase === 'open' &&
      secondsLeft === 0 &&
      selectedDraft !== null &&
      !myAnswer &&
      autoSubmittedRef.current !== question.id
    ) {
      autoSubmittedRef.current = question.id;
      onSubmitAnswer(question.id, selectedDraft);
    }
  }, [question, cursor.phase, secondsLeft, selectedDraft, myAnswer, onSubmitAnswer]);

  const isRevealedPhase = cursor.phase === 'reveal' || cursor.phase === 'finished';

  // Animación progresiva de puntuación para demostración comercial
  useEffect(() => {
    if (!isQuickDemo || !myAnswer || !isRevealedPhase) {
      setAnimatedScore(0);
      return;
    }
    const targetScore = myAnswer.isCorrect ? 1000 : 250;
    if (demoControls?.reducedMotion) {
      setAnimatedScore(targetScore);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 560;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(targetScore * eased));
      if (progress < 1) {
        raf = window.requestAnimationFrame(step);
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [demoControls?.reducedMotion, isQuickDemo, isRevealedPhase, myAnswer]);

  if (!question) return null;

  const canAnswer =
    cursor.phase === 'open' && (secondsLeft > 0 || Boolean(demoControls)) && !myAnswer;
  const isUrgent = !demoControls && canAnswer && secondsLeft <= 5;
  const showOfficialAnswer = isRevealedPhase;
  const visibleOptions = question.options.slice(0, demoControls?.visibleOptionsCount ?? 4);

  const nextBasePoints =
    participant.triviaStreak === 0
      ? 1000
      : participant.triviaStreak === 1
        ? 1100
        : participant.triviaStreak === 2
          ? 1200
          : 1300;
  const potentialPts = isFinal ? nextBasePoints * 2 : nextBasePoints;
  const progressPct = durationSec > 0 ? Math.max(0, Math.min(100, (secondsLeft / durationSec) * 100)) : 0;

  const ranking = getGeneralLeaderboard(state);
  const myProvisionalRank = ranking.findIndex((p) => p.id === participant.id) + 1;

  const handleConfirm = () => {
    if (!canAnswer || selectedDraft === null) return;
    playV2Sound.playCue('suspense', config.soundEffectsEnabled);
    onSubmitAnswer(question.id, selectedDraft);
    demoControls?.onAfterAnswer?.();
  };

  return (
    <div
      className="play-reveal relative overflow-hidden rounded-[28px] p-5 sm:p-7 transition-all"
      style={{
        background: isFinal
          ? `linear-gradient(155deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`
          : theme.elevatedSurfaceColor,
        color: isFinal ? theme.stageText : theme.textColor,
        border: `1px solid ${isFinal ? theme.accentColor : theme.hairlineBorder}`,
        boxShadow: theme.cardShadow,
      }}
    >
      {/* Halo teatral sutil */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full blur-3xl"
        style={{ backgroundColor: isFinal ? `${theme.accentColor}30` : theme.ambientGlowColor }}
      />

      {/* Cabecera de ronda */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="play-tabular rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em]"
            style={{
              backgroundColor: isFinal ? `${theme.accentColor}26` : `${theme.accentColor}16`,
              color: theme.accentColor,
              border: `1px solid ${theme.accentColor}45`,
            }}
          >
            {isQuickDemo
              ? 'Demostración interactiva · 1.000 pts'
              : `Pregunta ${currentIndex + 1} de ${questions.length}`}
          </span>

          {isFinal && (
            <span
              className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em]"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentButtonTextColor,
              }}
            >
              Gran Cierre · ×2 Puntos
            </span>
          )}
        </div>

        {!isQuickDemo && (
          <div className="flex items-center gap-2">
            {participant.triviaStreak > 0 && (
              <span
                className="play-tabular inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: `${theme.accentColor}22`,
                  color: theme.accentColor,
                }}
              >
                <Flame className="h-3.5 w-3.5" />
                Racha ×{participant.triviaStreak}
              </span>
            )}

            <span
              className={`play-tabular inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                isUrgent ? 'play-urgent' : ''
              }`}
              style={{
                backgroundColor: isUrgent
                  ? 'rgba(185, 28, 28, 0.16)'
                  : isFinal || theme.isDarkSurface
                    ? 'rgba(255,255,255,0.08)'
                    : 'rgba(16,20,18,0.05)',
                color: isUrgent ? '#EF4444' : isFinal ? theme.stageText : theme.textColor,
                border: isUrgent ? '1px solid rgba(239,68,68,0.45)' : '1px solid transparent',
              }}
            >
              <Clock className="h-3.5 w-3.5" />
              {cursor.phase === 'open'
                ? `${secondsLeft}s`
                : isRevealedPhase
                  ? 'Cerrada'
                  : 'En preparación'}
            </span>
          </div>
        )}
      </div>

      {/* Barra de tiempo sincronizada */}
      {!isQuickDemo && (
        <div
          className="relative z-10 mt-3.5 h-1 w-full overflow-hidden rounded-full"
          style={{
            backgroundColor: isFinal || theme.isDarkSurface ? 'rgba(255,255,255,0.1)' : 'rgba(16,20,18,0.07)',
          }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: cursor.phase === 'open' ? `${progressPct}%` : '0%',
              backgroundColor: isUrgent ? '#EF4444' : theme.accentColor,
            }}
          />
        </div>
      )}

      {/* Valor en juego / Instrucción breve */}
      <p
        className="play-tabular relative z-10 mt-3.5 text-xs leading-relaxed"
        style={{ color: isFinal ? theme.stageMutedText : theme.mutedTextColor }}
      >
        {isQuickDemo ? (
          'Toca una de las tres opciones para responder sobre Valeria y Alejandro.'
        ) : (
          <>
            Valor de esta pregunta:{' '}
            <strong style={{ color: theme.accentColor }}>
              {potentialPts.toLocaleString('es-CO')} pts
            </strong>{' '}
            · Precisión sin penalización por tiempo
          </>
        )}
      </p>

      {/* LA PREGUNTA COMO PROTAGONISTA */}
      <h3
        className="relative z-10 mt-3 text-[26px] font-semibold leading-[1.22] sm:text-3xl"
        style={{ fontFamily: theme.fontEditorial }}
      >
        {question.prompt}
      </h3>

      {/* Aviso claro cuando la ronda está esperando apertura */}
      {!demoControls && cursor.phase === 'open' && secondsLeft === 0 && !myAnswer && (
        <div
          className="relative z-10 mt-4 rounded-2xl px-4 py-3 text-xs"
          style={{
            backgroundColor: isFinal || theme.isDarkSurface ? 'rgba(255,255,255,0.06)' : `${theme.accentColor}12`,
            border: `1px solid ${theme.hairlineBorder}`,
          }}
        >
          Tiempo finalizado para esta pregunta. Atento a la revelación del anfitrión.
        </div>
      )}

      {cursor.phase === 'idle' && (
        <div
          className="relative z-10 mt-4 rounded-2xl px-4 py-3 text-xs"
          style={{
            backgroundColor: isFinal || theme.isDarkSurface ? 'rgba(255,255,255,0.06)' : `${theme.accentColor}12`,
            border: `1px solid ${theme.hairlineBorder}`,
          }}
        >
          El presentador abrirá esta pregunta en instantes.
        </div>
      )}

      {/* Opciones de respuesta */}
      <div className="relative z-10 mt-5 grid gap-2.5">
        {visibleOptions.map((optText, idx) => {
          const optIdx = idx as 0 | 1 | 2 | 3;
          const letter = ['A', 'B', 'C', 'D'][idx];
          const isCommitted = myAnswer?.selectedIndex === optIdx;
          const isDraftSelected = !myAnswer && selectedDraft === optIdx;
          const isCorrectOption = question.correctIndex === optIdx;

          // Estado visual: no depende únicamente del color (incluye icono y etiqueta explícita)
          let borderCol = isFinal ? 'rgba(250,248,243,0.16)' : theme.hairlineBorder;
          let bgCol = isFinal
            ? 'rgba(255,255,255,0.04)'
            : theme.isDarkSurface
              ? 'rgba(255,255,255,0.03)'
              : theme.backgroundColor;

          if (showOfficialAnswer) {
            if (isCorrectOption) {
              borderCol = '#10B981';
              bgCol = 'rgba(16, 185, 129, 0.14)';
            } else if (isCommitted) {
              borderCol = '#EF4444';
              bgCol = 'rgba(239, 68, 68, 0.12)';
            }
          } else if (isCommitted || isDraftSelected) {
            borderCol = theme.accentColor;
            bgCol = `${theme.accentColor}1E`;
          }

          return (
            <button
              key={optIdx}
              type="button"
              disabled={!canAnswer}
              onClick={() => {
                if (demoControls?.instantSubmitOnSelect) {
                  if (!canAnswer) return;
                  playV2Sound.playCue('suspense', config.soundEffectsEnabled);
                  onSubmitAnswer(question.id, optIdx);
                  demoControls.onAfterAnswer?.();
                } else {
                  setSelectedDraft(optIdx);
                }
              }}
              className="group flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left transition-all duration-150 active:scale-[0.99] disabled:cursor-default"
              style={{
                backgroundColor: bgCol,
                border: `1.5px solid ${borderCol}`,
              }}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tracking-wider transition-colors"
                  style={{
                    fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                    backgroundColor:
                      showOfficialAnswer && isCorrectOption
                        ? '#10B981'
                        : isCommitted || isDraftSelected
                          ? theme.accentColor
                          : 'transparent',
                    color:
                      showOfficialAnswer && isCorrectOption
                        ? '#FFFFFF'
                        : isCommitted || isDraftSelected
                          ? theme.accentButtonTextColor
                          : theme.accentColor,
                    border: `1px solid ${
                      showOfficialAnswer && isCorrectOption ? '#10B981' : `${theme.accentColor}66`
                    }`,
                  }}
                >
                  {letter}
                </span>
                <span className="text-sm font-medium leading-snug sm:text-base">{optText}</span>
              </div>

              <div className="shrink-0 flex items-center gap-1.5">
                {showOfficialAnswer && isCorrectOption && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Correcta
                  </span>
                )}
                {showOfficialAnswer && isCommitted && !isCorrectOption && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-500">
                    <XCircle className="h-3.5 w-3.5" />
                    Tu elección
                  </span>
                )}
                {!showOfficialAnswer && isCommitted && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                    style={{ backgroundColor: `${theme.accentColor}26`, color: theme.accentColor }}
                  >
                    <Check className="h-3 w-3" />
                    Sellada
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Botón de confirmación deliberada */}
      {canAnswer && !demoControls?.instantSubmitOnSelect && (
        <div className="relative z-10 mt-5">
          <button
            type="button"
            disabled={selectedDraft === null}
            onClick={handleConfirm}
            className="w-full min-h-[50px] rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] transition-all duration-200 active:scale-[0.99] disabled:opacity-40"
            style={{
              backgroundColor: isFinal ? theme.accentColor : theme.primaryColor,
              color: isFinal ? theme.accentButtonTextColor : theme.primaryButtonTextColor,
              boxShadow: selectedDraft !== null ? `0 10px 26px ${theme.ambientGlowColor}` : 'none',
            }}
          >
            {selectedDraft === null ? 'Selecciona una respuesta' : 'Confirmar respuesta'}
          </button>
        </div>
      )}

      {/* Estado tras responder / revelación + clasificación provisional */}
      {myAnswer && (
        <div
          className="play-reveal-fast relative z-10 mt-5 rounded-2xl p-4"
          style={{
            backgroundColor: showOfficialAnswer
              ? myAnswer.isCorrect
                ? 'rgba(16, 185, 129, 0.12)'
                : 'rgba(239, 68, 68, 0.09)'
              : `${theme.accentColor}14`,
            border: `1px solid ${
              showOfficialAnswer
                ? myAnswer.isCorrect
                  ? 'rgba(16, 185, 129, 0.4)'
                  : 'rgba(239, 68, 68, 0.32)'
                : theme.hairlineBorder
            }`,
          }}
        >
          {showOfficialAnswer ? (
            isQuickDemo ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-sm font-semibold">
                  {myAnswer.isCorrect ? (
                    <>
                      <span
                        className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600"
                        aria-hidden="true"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p>¡Respuesta correcta! Conoces su historia.</p>
                        <p className="mt-0.5 text-xs font-normal opacity-80">
                          Respuesta oficial: <strong>{question.options[question.correctIndex]}</strong>
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                      <div>
                        <p>¡Buen intento! Ya conoces un detalle más de su historia.</p>
                        <p className="mt-0.5 text-xs font-normal opacity-85">
                          Respuesta correcta: <strong>{question.options[question.correctIndex]}</strong>
                        </p>
                      </div>
                    </>
                  )}
                </div>

                <div
                  className="play-tabular inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold"
                  style={{
                    backgroundColor: `${theme.accentColor}22`,
                    color: theme.accentColor,
                    border: `1px solid ${theme.accentColor}55`,
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>+{animatedScore.toLocaleString('es-CO')} pts</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {myAnswer.isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      <span>
                        ¡Acierto confirmado!{' '}
                        <strong className="play-tabular" style={{ color: theme.accentColor }}>
                          +{myAnswer.pointsAwarded.toLocaleString('es-CO')} pts
                        </strong>
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-rose-500" />
                      <span>Respuesta incorrecta · Racha reiniciada</span>
                    </>
                  )}
                </div>
                <span className="play-tabular text-xs opacity-75">
                  Clasificación provisional: #{myProvisionalRank || '—'} ·{' '}
                  {participant.totalPoints.toLocaleString('es-CO')} pts
                </span>
              </div>
            )
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">
                Respuesta registrada. Esperando la revelación oficial en pantalla…
              </span>
              <span className="play-tabular opacity-75">
                Posición actual: #{myProvisionalRank || '—'}
              </span>
            </div>
          )}

          {demoControls && !demoControls.hideFooterControls && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3" style={{ borderTop: `1px solid ${theme.hairlineBorder}` }}>
              {demoControls.hasNext ? (
                <button
                  type="button"
                  onClick={demoControls.onNextQuestion}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition hover:opacity-95"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.accentButtonTextColor,
                  }}
                >
                  <span>
                    Siguiente pregunta ({currentIndex + 2} de {questions.length})
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={demoControls.onBackToHub}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition hover:opacity-95"
                    style={{
                      backgroundColor: theme.accentColor,
                      color: theme.accentButtonTextColor,
                    }}
                  >
                    <span>Explorar otro juego</span>
                  </button>
                  <button
                    type="button"
                    onClick={demoControls.onResetGame}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold transition hover:opacity-90"
                    style={{
                      border: `1px solid ${theme.strongBorder}`,
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Repetir</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

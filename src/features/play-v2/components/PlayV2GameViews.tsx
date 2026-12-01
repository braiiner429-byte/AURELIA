import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  Lock,
  MailOpen,
  RotateCcw,
  Share2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { PhotoBoothExperience } from '@/features/photo-live/components/PhotoBoothExperience';
import { generateFourMomentsCollage, type CollageFormat } from '../collageGenerator';
import {
  createDeterministicScramble,
  getGeneralLeaderboard,
  TIEBREAK_ANNOUNCEMENT_TEXT,
} from '../playV2LocalEngine';
import { playV2Sound } from '../soundEffects';
import type { PlayV2ResolvedTheme } from '../themeAdapter';
import type {
  PlayV2Config,
  PlayV2EngineState,
  PlayV2MissionKey,
  PlayV2Participant,
  PlayV2PodiumEntry,
} from '../types';
import {
  SignatureAmbientField,
  SignatureEditorialDivider,
  SignatureMonogramCrest,
  SignaturePodiumMedallion,
} from './SignaturePrimitives';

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
  };
}) {
  const questions = config.trivia.questions;
  const cursor = state.triviaCursor;
  const currentIndex = Math.min(cursor.questionIndex, Math.max(0, questions.length - 1));
  const question = questions[currentIndex];
  const isFinal = currentIndex === questions.length - 1;
  const durationSec = isFinal ? config.trivia.finalQuestionSeconds : config.trivia.questionSeconds;

  const [secondsLeft, setSecondsLeft] = useState(durationSec);
  const [selectedDraft, setSelectedDraft] = useState<0 | 1 | 2 | 3 | null>(null);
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

  if (!question) return null;

  const canAnswer =
    cursor.phase === 'open' && (secondsLeft > 0 || Boolean(demoControls)) && !myAnswer;
  const isUrgent = !demoControls && canAnswer && secondsLeft <= 5;
  const isRevealedPhase = cursor.phase === 'reveal' || cursor.phase === 'finished';
  const showOfficialAnswer = isRevealedPhase;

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
            Pregunta {currentIndex + 1} de {questions.length}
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
      </div>

      {/* Barra de tiempo sincronizada */}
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

      {/* Valor en juego */}
      <p
        className="play-tabular relative z-10 mt-4 text-[11px] uppercase tracking-[0.18em]"
        style={{ color: isFinal ? theme.stageMutedText : theme.mutedTextColor }}
      >
        Valor de esta pregunta:{' '}
        <strong style={{ color: theme.accentColor }}>
          {potentialPts.toLocaleString('es-CO')} pts
        </strong>{' '}
        · Precisión sin penalización por tiempo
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

      {/* Cuatro opciones de respuesta */}
      <div className="relative z-10 mt-6 grid gap-2.5">
        {question.options.map((optText, idx) => {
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
              onClick={() => setSelectedDraft(optIdx)}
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
      {canAnswer && (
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

          {demoControls && (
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

/* ─────────────────────────────────────────────────────────────────────────────
 * JUEGO 02 — EL GRAN DILEMA (DUELO CINEMATOGRÁFICO)
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2DilemmaGame({
  config,
  state,
  participant,
  theme,
  onSubmitVote,
  demoControls,
}: {
  config: PlayV2Config;
  state: PlayV2EngineState;
  participant: PlayV2Participant;
  theme: PlayV2ResolvedTheme;
  onSubmitVote: (dilemmaId: string, optionIdx: 0 | 1) => void;
  demoControls?: {
    onAfterVote?: () => void;
    onNextDilemma: () => void;
    hasNext: boolean;
    onBackToHub: () => void;
    onResetGame: () => void;
  };
}) {
  const items = config.dilemma.items;
  const cursor = state.dilemmaCursor;
  const idx = Math.min(cursor.dilemmaIndex, Math.max(0, items.length - 1));
  const item = items[idx];
  const durationSec = config.dilemma.roundSeconds;

  const [secondsLeft, setSecondsLeft] = useState(durationSec);
  const [draftChoice, setDraftChoice] = useState<0 | 1 | null>(null);
  const autoVotedRef = useRef<string | null>(null);

  useEffect(() => {
    setDraftChoice(null);
  }, [item?.id]);

  useEffect(() => {
    const compute = () => {
      if (cursor.phase !== 'voting' || !cursor.openedAtMs) {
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

  const myVote = item ? participant.dilemmaVotes.find((v) => v.dilemmaId === item.id) : undefined;

  useEffect(() => {
    if (
      item &&
      cursor.phase === 'voting' &&
      secondsLeft === 0 &&
      draftChoice !== null &&
      !myVote &&
      autoVotedRef.current !== item.id
    ) {
      autoVotedRef.current = item.id;
      onSubmitVote(item.id, draftChoice);
    }
  }, [item, cursor.phase, secondsLeft, draftChoice, myVote, onSubmitVote]);

  if (!item) return null;

  const canVote =
    cursor.phase === 'voting' && (secondsLeft > 0 || Boolean(demoControls)) && !myVote;
  // Regla estricta: mostrar porcentajes ÚNICAMENTE cuando cierre la votación
  const votingClosed =
    cursor.phase === 'percentages' ||
    cursor.phase === 'reveal' ||
    cursor.phase === 'finished' ||
    (!demoControls && cursor.phase === 'voting' && secondsLeft === 0);
  const showOfficialAnswer = cursor.phase === 'reveal' || cursor.phase === 'finished';

  const allVotes = Object.values(state.participants)
    .map((p) => p.dilemmaVotes.find((v) => v.dilemmaId === item.id))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));
  const totalVotes = allVotes.length;
  const countA = allVotes.filter((v) => v.selectedIndex === 0).length;
  const pctA = totalVotes > 0 ? Math.round((countA / totalVotes) * 100) : 50;
  const pctB = totalVotes > 0 ? 100 - pctA : 50;

  const handleConfirmVote = () => {
    if (!canVote || draftChoice === null) return;
    playV2Sound.playCue('suspense', config.soundEffectsEnabled);
    onSubmitVote(item.id, draftChoice);
    demoControls?.onAfterVote?.();
  };

  return (
    <div
      className="play-reveal rounded-[28px] p-5 sm:p-7"
      style={{
        backgroundColor: theme.elevatedSurfaceColor,
        border: `1px solid ${theme.hairlineBorder}`,
        boxShadow: theme.cardShadow,
        color: theme.textColor,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="play-tabular rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em]"
          style={{
            backgroundColor: `${theme.accentColor}18`,
            color: theme.accentColor,
            border: `1px solid ${theme.accentColor}40`,
          }}
        >
          Duelo {idx + 1} de {items.length} · 500 pts
        </span>

        <span
          className={`play-tabular inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            canVote && secondsLeft <= 4 ? 'play-urgent text-rose-500' : ''
          }`}
          style={{
            backgroundColor: theme.isDarkSurface ? 'rgba(255,255,255,0.06)' : 'rgba(16,20,18,0.05)',
          }}
        >
          <Clock className="h-3.5 w-3.5" />
          {cursor.phase === 'voting' && secondsLeft > 0
            ? `${secondsLeft}s`
            : cursor.phase === 'percentages'
              ? 'Votación cerrada'
              : showOfficialAnswer
                ? 'Veredicto oficial'
                : 'Próximo duelo'}
        </span>
      </div>

      <h3
        className="mt-4 text-center text-[26px] font-semibold leading-[1.22] sm:text-3xl"
        style={{ fontFamily: theme.fontEditorial }}
      >
        {item.prompt}
      </h3>
      <p className="mt-1.5 text-center text-xs" style={{ color: theme.mutedTextColor }}>
        Predice el veredicto sellado por los anfitriones. La mayoría puede equivocarse.
      </p>

      {/* Duelo enfrentado con emblema central VS */}
      <div className="relative mt-6 grid gap-3.5 sm:grid-cols-2">
        <div
          className="pointer-events-none hidden sm:flex absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full text-[11px] font-bold tracking-widest shadow-lg"
          style={{
            backgroundColor: theme.stageBg,
            color: theme.accentColor,
            border: `1.5px solid ${theme.accentColor}`,
            fontFamily: `"${theme.fontHeading}", Georgia, serif`,
          }}
        >
          VS
        </div>

        {(
          [
            {
              index: 0 as const,
              roman: 'I',
              label: item.optionALabel,
              photo: item.optionAPhotoUrl,
              pct: pctA,
            },
            {
              index: 1 as const,
              roman: 'II',
              label: item.optionBLabel,
              photo: item.optionBPhotoUrl,
              pct: pctB,
            },
          ] as const
        ).map((opt) => {
          const isCommitted = myVote?.selectedIndex === opt.index;
          const isDraft = !myVote && draftChoice === opt.index;
          const isOfficial = showOfficialAnswer && item.officialIndex === opt.index;

          return (
            <button
              key={opt.index}
              type="button"
              disabled={!canVote}
              onClick={() => setDraftChoice(opt.index)}
              className="group relative flex min-h-[168px] flex-col justify-end overflow-hidden rounded-2xl p-5 text-left transition-all duration-200 active:scale-[0.99] disabled:cursor-default"
              style={{
                backgroundColor: opt.photo ? theme.stageBg : theme.backgroundColor,
                border: isOfficial
                  ? '2px solid #10B981'
                  : isCommitted || isDraft
                    ? `2px solid ${theme.accentColor}`
                    : `1px solid ${theme.hairlineBorder}`,
                boxShadow:
                  isCommitted || isDraft
                    ? `0 14px 32px ${theme.ambientGlowColor}`
                    : 'none',
              }}
            >
              {opt.photo ? (
                <>
                  <img
                    src={opt.photo}
                    alt={opt.label}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(10,12,14,0.18) 0%, rgba(10,12,14,0.82) 100%)',
                    }}
                  />
                </>
              ) : (
                <div
                  className="pointer-events-none absolute inset-0 opacity-40"
                  style={{
                    background: `radial-gradient(circle at top right, ${theme.ambientGlowColor}, transparent 70%)`,
                  }}
                />
              )}

              {/* Etiqueta superior de esquina */}
              <div className="relative z-10 mb-auto flex w-full items-center justify-between">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em]"
                  style={{
                    backgroundColor: opt.photo ? 'rgba(10,12,14,0.62)' : `${theme.accentColor}1A`,
                    color: theme.accentColor,
                    border: `1px solid ${theme.accentColor}55`,
                  }}
                >
                  Opción {opt.roman}
                </span>

                {isOfficial && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    <CheckCircle2 className="h-3 w-3" />
                    Oficial
                  </span>
                )}
                {!isOfficial && (isCommitted || isDraft) && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    style={{
                      backgroundColor: theme.accentColor,
                      color: theme.accentButtonTextColor,
                    }}
                  >
                    <Check className="h-3 w-3" />
                    {isCommitted ? 'Tu voto' : 'Elegida'}
                  </span>
                )}
              </div>

              <div className="relative z-10 mt-8">
                <p
                  className="text-xl font-semibold leading-tight sm:text-2xl"
                  style={{
                    fontFamily: theme.fontEditorial,
                    color: opt.photo ? '#FAF8F3' : theme.textColor,
                  }}
                >
                  {opt.label}
                </p>

                {/* Barra de porcentajes animada únicamente al cerrar la votación */}
                {votingClosed && (
                  <div className="mt-3">
                    <div className="flex items-baseline justify-between text-xs">
                      <span
                        style={{ color: opt.photo ? 'rgba(250,248,243,0.75)' : theme.mutedTextColor }}
                      >
                        Predicción del salón
                      </span>
                      <span
                        className="play-tabular text-lg font-bold"
                        style={{ color: opt.photo ? '#FAF8F3' : theme.accentColor }}
                      >
                        {opt.pct}%
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                      style={{
                        backgroundColor: opt.photo ? 'rgba(255,255,255,0.2)' : 'rgba(16,20,18,0.1)',
                      }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${opt.pct}%`,
                          backgroundColor: isOfficial ? '#10B981' : theme.accentColor,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Confirmación de voto */}
      {canVote && (
        <div className="mt-5">
          <button
            type="button"
            disabled={draftChoice === null}
            onClick={handleConfirmVote}
            className="w-full min-h-[50px] rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] transition-all duration-200 active:scale-[0.99] disabled:opacity-40"
            style={{
              backgroundColor: theme.primaryColor,
              color: theme.primaryButtonTextColor,
            }}
          >
            {draftChoice === null ? 'Elige un lado del duelo' : 'Sellar mi predicción'}
          </button>
        </div>
      )}

      {/* Estado de suspenso antes de revelación */}
      {myVote && !showOfficialAnswer && (
        <div
          className="mt-5 rounded-2xl px-4 py-3 text-center text-xs"
          style={{
            backgroundColor: `${theme.accentColor}14`,
            border: `1px solid ${theme.hairlineBorder}`,
          }}
        >
          Tu predicción está sellada. En breve conoceremos la respuesta oficial de los anfitriones.
        </div>
      )}

      {/* Revelación de la respuesta oficial */}
      {showOfficialAnswer && (
        <div
          className="play-reveal-fast mt-5 rounded-2xl p-4"
          style={{
            backgroundColor: myVote?.isCorrect
              ? 'rgba(16, 185, 129, 0.12)'
              : `${theme.accentColor}14`,
            border: `1px solid ${myVote?.isCorrect ? 'rgba(16,185,129,0.42)' : theme.strongBorder}`,
          }}
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: theme.accentColor }}>
            Veredicto Oficial · {item.officialIndex === 0 ? item.optionALabel : item.optionBLabel}
          </p>
          {item.explanation && (
            <p className="mt-1.5 text-sm leading-relaxed" style={{ fontFamily: theme.fontEditorial }}>
              “{item.explanation}”
            </p>
          )}
          {myVote && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold">
              {myVote.isCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>¡Acertaste el veredicto! +500 pts sumados.</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-rose-500" />
                  <span>Esta vez el veredicto sorprendió a la mesa. ¡Sigue atento!</span>
                </>
              )}
            </p>
          )}

          {demoControls && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3" style={{ borderTop: `1px solid ${theme.hairlineBorder}` }}>
              {demoControls.hasNext ? (
                <button
                  type="button"
                  onClick={demoControls.onNextDilemma}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition hover:opacity-95"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.accentButtonTextColor,
                  }}
                >
                  <span>Siguiente dilema ({idx + 2} de {items.length})</span>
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

/* ─────────────────────────────────────────────────────────────────────────────
 * JUEGO 03 — CUATRO MOMENTOS (COLECCIÓN EDITORIAL FOTOGRÁFICA + COLLAGE)
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2FourMomentsGame({
  slug,
  config,
  state,
  participant,
  theme,
  onUploadMissionPhoto,
  demoSamplePhotos,
}: {
  slug: string;
  config: PlayV2Config;
  state: PlayV2EngineState;
  participant: PlayV2Participant;
  theme: PlayV2ResolvedTheme;
  onUploadMissionPhoto: (
    missionKey: PlayV2MissionKey,
    dataUrl: string,
    frameName: string,
    autoApproveDemo?: boolean,
  ) => void;
  demoSamplePhotos?: Record<PlayV2MissionKey, string>;
}) {
  const [activeMission, setActiveMission] = useState<PlayV2MissionKey | null>(null);
  const [collagePreviewUrl, setCollagePreviewUrl] = useState<string | null>(null);
  const [collagePreviewFormat, setCollagePreviewFormat] = useState<CollageFormat>('story_1080_1920');
  const [collageStatus, setCollageStatus] = useState<string | null>(null);

  const missions = config.fourMoments.missions;
  const romans = ['I', 'II', 'III', 'IV'];

  const approvedList = missions
    .map((m) => ({
      mission: m,
      submission: participant.moments[m.key],
    }))
    .filter((entry) => entry.submission?.validationStatus === 'approved');

  const capturedCount = missions.filter((m) => Boolean(participant.moments[m.key])).length;
  const allFourApproved = approvedList.length >= 4;

  const handleBuildCollage = async (format: CollageFormat, triggerDownload: boolean) => {
    if (!allFourApproved) return;
    setCollagePreviewFormat(format);
    setCollageStatus('Componiendo recuerdo editorial…');
    try {
      const dataUrl = await generateFourMomentsCollage({
        format,
        theme,
        eventDateLabel: state.eventDateLabel,
        participantLabel: `${participant.displayName} · ${participant.tableName ?? 'Invitado de Honor'}`,
        photos: approvedList.map((entry) => ({
          title: entry.mission.title,
          dataUrl: entry.submission!.previewDataUrl,
        })),
      });
      setCollagePreviewUrl(dataUrl);
      if (triggerDownload) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `aurevia-cuatro-momentos-${format === 'square_1080' ? '1080x1080' : '1080x1920'}.jpg`;
        link.click();
        setCollageStatus('Recuerdo guardado en alta resolución.');
      } else {
        setCollageStatus(null);
      }
    } catch (err) {
      setCollageStatus(err instanceof Error ? err.message : 'No fue posible componer el collage.');
    }
  };

  const handleNativeShare = async () => {
    if (!collagePreviewUrl || typeof navigator.share === 'undefined') return;
    try {
      const res = await fetch(collagePreviewUrl);
      const blob = await res.blob();
      const file = new File([blob], 'aurevia-cuatro-momentos.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${state.eventTitle} · Cuatro Momentos`,
          files: [file],
        });
      }
    } catch {
      // Cancelado por el usuario
    }
  };

  return (
    <div className="play-reveal space-y-5">
      {/* Banner especial cuando se activa la Hora Loca (sin estrobos) */}
      {state.horaLocaActive && (
        <div
          className="relative overflow-hidden rounded-3xl p-5"
          style={{
            background: `linear-gradient(135deg, ${theme.stageBg}, ${theme.primaryColor})`,
            color: theme.stageText,
            border: `1px solid ${theme.accentColor}`,
            boxShadow: `0 16px 40px ${theme.ambientGlowColor}`,
          }}
        >
          <SignatureAmbientField accentColor={theme.accentColor} />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.24em]"
                style={{ color: theme.accentColor }}
              >
                Momento Especial Activado
              </p>
              <h4
                className="mt-1 text-2xl font-semibold"
                style={{ fontFamily: theme.fontEditorial }}
              >
                ¡La Hora Loca está abierta!
              </h4>
              <p className="mt-0.5 text-xs opacity-80">
                La cuarta fotografía ya está disponible para completar tu collage oficial.
              </p>
            </div>
            {!participant.moments.hora_loca && (
              <button
                type="button"
                onClick={() => setActiveMission('hora_loca')}
                className="rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition hover:opacity-95"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                }}
              >
                Capturar ahora
              </button>
            )}
          </div>
        </div>
      )}

      {/* Folio fotográfico principal */}
      <div
        className="rounded-[28px] p-5 sm:p-7"
        style={{
          backgroundColor: theme.elevatedSurfaceColor,
          border: `1px solid ${theme.hairlineBorder}`,
          boxShadow: theme.cardShadow,
          color: theme.textColor,
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.24em]"
              style={{ color: theme.accentColor }}
            >
              Colección Fotográfica Oficial
            </p>
            <h3
              className="mt-1 text-2xl font-semibold sm:text-3xl"
              style={{ fontFamily: theme.fontEditorial }}
            >
              Cuatro retratos de una noche irrepetible
            </h3>
          </div>

          <div
            className="play-tabular rounded-2xl px-3.5 py-2 text-right"
            style={{
              backgroundColor: `${theme.accentColor}14`,
              border: `1px solid ${theme.hairlineBorder}`,
            }}
          >
            <div className="text-sm font-bold" style={{ color: theme.accentColor }}>
              {approvedList.length} / 4 validadas
            </div>
            <div className="text-[10px] opacity-70">{capturedCount} capturadas · máx. 1.500 pts</div>
          </div>
        </div>

        {/* Barra de progreso de colección */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {missions.map((m) => {
            const sub = participant.moments[m.key];
            const isValid = sub?.validationStatus === 'approved';
            const isPending = sub?.validationStatus === 'pending';
            return (
              <div
                key={m.key}
                className="h-1.5 rounded-full transition-all duration-500"
                style={{
                  backgroundColor: isValid
                    ? theme.accentColor
                    : isPending
                      ? `${theme.accentColor}66`
                      : theme.isDarkSurface
                        ? 'rgba(255,255,255,0.1)'
                        : 'rgba(16,20,18,0.08)',
                }}
              />
            );
          })}
        </div>

        {demoSamplePhotos && !allFourApproved && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs" style={{ backgroundColor: `${theme.accentColor}12`, border: `1px solid ${theme.hairlineBorder}` }}>
            <span>Prueba con tu cámara o completa las misiones con fotografías de ejemplo.</span>
            <button
              type="button"
              onClick={() => {
                missions.forEach((m) => {
                  if (!participant.moments[m.key]) {
                    const sample = demoSamplePhotos[m.key] ?? '/images/editorial/hero-celebration.jpg';
                    onUploadMissionPhoto(m.key, sample, 'Marco Aurevia Demo', true);
                  }
                });
                playV2Sound.playCue('correct', config.soundEffectsEnabled);
              }}
              className="rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] transition hover:opacity-90"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentButtonTextColor,
              }}
            >
              Completar las 4 con fotos de ejemplo
            </button>
          </div>
        )}

        {/* Hojas de contacto 2x2 que anticipan el collage */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {missions.map((mission, mIdx) => {
            const lockedByHoraLoca = mission.lockedUntilHoraLoca && !state.horaLocaActive;
            const submission = participant.moments[mission.key];
            const status = submission?.validationStatus;
            const titleLabel =
              mission.key === 'hora_loca' && !config.fourMoments.hasHoraLoca
                ? config.fourMoments.equivalentTitle
                : mission.title;

            return (
              <div
                key={mission.key}
                className="group relative flex flex-col overflow-hidden rounded-2xl transition-all"
                style={{
                  backgroundColor: lockedByHoraLoca ? theme.stageBg : theme.backgroundColor,
                  color: lockedByHoraLoca ? theme.stageText : theme.textColor,
                  border:
                    status === 'approved'
                      ? `1.5px solid ${theme.accentColor}`
                      : `1px solid ${lockedByHoraLoca ? theme.stageBorder : theme.hairlineBorder}`,
                }}
              >
                {/* Marco de imagen o espacio editorial reservado */}
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  {submission?.previewDataUrl ? (
                    <>
                      <img
                        src={submission.previewDataUrl}
                        alt={titleLabel}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(10,12,14,0.28) 0%, transparent 40%, rgba(10,12,14,0.72) 100%)',
                        }}
                      />
                    </>
                  ) : (
                    <div
                      className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
                      style={{
                        background: lockedByHoraLoca
                          ? `radial-gradient(circle at center, ${theme.stageSpotlight}, transparent 75%)`
                          : `radial-gradient(circle at center, ${theme.ambientGlowColor}, transparent 75%)`,
                      }}
                    >
                      {lockedByHoraLoca ? (
                        <Lock className="h-7 w-7 opacity-75" style={{ color: theme.accentColor }} />
                      ) : (
                        <Camera className="h-7 w-7 opacity-65" style={{ color: theme.accentColor }} />
                      )}
                      <span
                        className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] opacity-70"
                      >
                        {lockedByHoraLoca ? 'Reservada para Hora Loca' : 'Espacio reservado'}
                      </span>
                    </div>
                  )}

                  {/* Sello de capítulo y estado */}
                  <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.18em]"
                      style={{
                        backgroundColor: 'rgba(12,15,14,0.68)',
                        color: theme.accentColor,
                        border: `1px solid ${theme.accentColor}55`,
                        fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                      }}
                    >
                      {romans[mIdx]}
                    </span>

                    {status === 'approved' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        <CheckCircle2 className="h-3 w-3" />
                        Válida · +250
                      </span>
                    )}
                    {status === 'pending' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-950">
                        <Clock className="h-3 w-3" />
                        En revisión
                      </span>
                    )}
                    {status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        <RotateCcw className="h-3 w-3" />
                        Reintentar
                      </span>
                    )}
                  </div>
                </div>

                {/* Pie de tarjeta editorial */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h4
                      className="text-lg font-semibold leading-snug"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      {titleLabel}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed opacity-75">
                      {lockedByHoraLoca
                        ? 'Se revelará cuando comience la Hora Loca de la celebración.'
                        : mission.description}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2">
                    <button
                      type="button"
                      disabled={lockedByHoraLoca}
                      onClick={() => setActiveMission(mission.key)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] transition-all active:scale-[0.99] disabled:opacity-40"
                      style={{
                        backgroundColor: lockedByHoraLoca
                          ? 'rgba(255,255,255,0.06)'
                          : submission
                            ? 'transparent'
                            : theme.primaryColor,
                        color: lockedByHoraLoca
                          ? theme.stageMutedText
                          : submission
                            ? theme.textColor
                            : theme.primaryButtonTextColor,
                        border: submission ? `1px solid ${theme.strongBorder}` : 'none',
                      }}
                    >
                      {lockedByHoraLoca ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Bloqueada hasta Hora Loca
                        </>
                      ) : submission ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          {status === 'rejected' ? 'Repetir fotografía' : 'Cambiar fotografía'}
                        </>
                      ) : (
                        <>
                          <Camera className="h-3.5 w-3.5" />
                          Capturar recuerdo
                        </>
                      )}
                    </button>

                    {demoSamplePhotos && !lockedByHoraLoca && !submission && (
                      <button
                        type="button"
                        onClick={() => {
                          const sample =
                            demoSamplePhotos[mission.key] ?? '/images/editorial/hero-celebration.jpg';
                          onUploadMissionPhoto(mission.key, sample, 'Marco Aurevia Demo', true);
                          playV2Sound.playCue('correct', config.soundEffectsEnabled);
                        }}
                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition hover:opacity-90"
                        style={{
                          border: `1px solid ${theme.accentColor}66`,
                          color: theme.accentColor,
                        }}
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Usar fotografía de ejemplo</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sección de Collage Editorial Desbloqueado */}
        {allFourApproved && (
          <div
            className="play-reveal mt-6 rounded-3xl p-5 sm:p-6"
            style={{
              background: `linear-gradient(145deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
              color: theme.stageText,
              border: `1.5px solid ${theme.accentColor}`,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.24em]"
                  style={{ color: theme.accentColor }}
                >
                  Colección Completa · +1.500 pts obtenidos
                </p>
                <h4
                  className="mt-1 text-2xl font-semibold"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  Tu Collage Oficial está listo para compartir
                </h4>
              </div>
              <button
                type="button"
                onClick={() => handleBuildCollage(collagePreviewFormat, false)}
                className="rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  color: theme.accentColor,
                  border: `1px solid ${theme.accentColor}55`,
                }}
              >
                Previsualizar
              </button>
            </div>

            {collagePreviewUrl && (
              <div className="mt-4 flex justify-center">
                <img
                  src={collagePreviewUrl}
                  alt="Vista previa del collage Cuatro Momentos"
                  className="max-h-96 rounded-2xl border object-contain shadow-2xl"
                  style={{ borderColor: `${theme.accentColor}66` }}
                />
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => handleBuildCollage('square_1080', true)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-[0.15em]"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Post 1080 × 1080
              </button>
              <button
                type="button"
                onClick={() => handleBuildCollage('story_1080_1920', true)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-[0.15em]"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  color: theme.stageText,
                  border: `1px solid ${theme.accentColor}70`,
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Story 1080 × 1920
              </button>
              {collagePreviewUrl && typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-[0.15em]"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    color: theme.accentColor,
                  }}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Compartir
                </button>
              )}
            </div>

            {collageStatus && (
              <p className="mt-2.5 text-xs opacity-80" style={{ color: theme.accentColor }}>
                {collageStatus}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Modal reutilizando PhotoBoothExperience de Photo Live */}
      {activeMission && (
        <PhotoBoothExperience
          mode="modal"
          slug={slug}
          eventType="quinceanera"
          honorees={theme.honorees}
          monogram={theme.monogram}
          subtitleDate={state.eventDateLabel}
          theme={{ primaryColor: theme.primaryColor, accentColor: theme.accentColor }}
          allowFileFallback={true}
          onClose={() => setActiveMission(null)}
          onUploadReadyPhoto={async (composed, _caption, frame) => {
            const dataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () => reject(new Error('Error leyendo captura'));
              reader.readAsDataURL(composed.finalFile);
            });
            onUploadMissionPhoto(
              activeMission,
              dataUrl,
              frame?.name ?? 'Marco Aurevia',
              state.demoAutoApprovePhotos ?? true,
            );
            playV2Sound.playCue('correct', config.soundEffectsEnabled);
            setActiveMission(null);
          }}
        />
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * JUEGO 04 — EL MENSAJE SECRETO (CARTA EDITORIAL DE AGRADECIMIENTO)
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2SecretMessageGame({
  config,
  state,
  participant,
  theme,
  onSubmitAttempt,
  demoControls,
}: {
  config: PlayV2Config;
  state: PlayV2EngineState;
  participant: PlayV2Participant;
  theme: PlayV2ResolvedTheme;
  onSubmitAttempt: (words: string[]) => { solved: boolean };
  demoControls?: {
    targetPhraseWords: string[];
    onRevealEnvelope: () => void;
    onBackToHub: () => void;
    onResetGame: () => void;
  };
}) {
  const scrambledBank = useMemo(
    () =>
      config.secretMessage.scrambledTokens && config.secretMessage.scrambledTokens.length > 0
        ? config.secretMessage.scrambledTokens
        : createDeterministicScramble(config.secretMessage.phrase, 23),
    [config.secretMessage.phrase, config.secretMessage.scrambledTokens],
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'neutral' | 'error' | 'success' } | null>(
    null,
  );
  const [secondsLeft, setSecondsLeft] = useState(config.secretMessage.durationSeconds);

  useEffect(() => {
    const compute = () => {
      if (state.secretMessagePhase !== 'open' || !state.secretMessageOpenedAtMs) {
        setSecondsLeft(
          state.secretMessagePhase === 'idle' ? config.secretMessage.durationSeconds : 0,
        );
        return;
      }
      const elapsed = Math.floor((Date.now() - state.secretMessageOpenedAtMs) / 1000);
      setSecondsLeft(Math.max(0, config.secretMessage.durationSeconds - elapsed));
    };
    compute();
    const id = window.setInterval(compute, 300);
    return () => window.clearInterval(id);
  }, [state.secretMessagePhase, state.secretMessageOpenedAtMs, config.secretMessage.durationSeconds]);

  const tokenById = useMemo(
    () => new Map(scrambledBank.map((t) => [t.id, t])),
    [scrambledBank],
  );

  const alreadySolved = Boolean(participant.secretMessageAttempt?.isSolved);
  const isOpen =
    state.secretMessagePhase === 'open' && (secondsLeft > 0 || Boolean(demoControls));
  const isRevealed = state.secretMessagePhase === 'revealed';

  const handleToggleToken = (id: string) => {
    if (!isOpen || alreadySolved) return;
    setFeedback(null);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleVerify = () => {
    const words = selectedIds.map((id) => tokenById.get(id)?.word ?? '').filter(Boolean);
    if (words.length < scrambledBank.length) {
      setFeedback({
        text: 'Toca todas las palabras para completar la dedicatoria antes de sellar.',
        tone: 'neutral',
      });
      return;
    }
    const res = onSubmitAttempt(words);
    if (res.solved) {
      playV2Sound.playCue(
        'reveal',
        config.soundEffectsEnabled && config.secretMessage.soundEnabled,
      );
      setFeedback({
        text: '¡Dedicatoria descifrada! Has asegurado +1.000 puntos.',
        tone: 'success',
      });
      if (demoControls) {
        window.setTimeout(() => demoControls.onRevealEnvelope(), 450);
      }
    } else {
      playV2Sound.playCue('wrong', config.soundEffectsEnabled);
      setFeedback({
        text: 'El orden aún no revela el sentido exacto. Toca cualquier palabra colocada para ajustarla.',
        tone: 'error',
      });
    }
  };

  // REVELACIÓN CINEMATOGRÁFICA DE LA CARTA ABIERTA (PARA TODOS LOS INVITADOS)
  if (isRevealed) {
    return (
      <div
        className="play-letter-unfold relative overflow-hidden rounded-[30px] px-6 py-9 text-center sm:px-10 sm:py-12"
        style={{
          background: `linear-gradient(160deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
          color: theme.stageText,
          border: `1.5px solid ${theme.accentColor}`,
          boxShadow: `0 24px 60px rgba(0,0,0,0.45)`,
        }}
      >
        <SignatureAmbientField accentColor={theme.accentColor} />

        <div className="relative z-10 mx-auto max-w-lg">
          <SignatureMonogramCrest
            monogram={theme.monogram}
            theme={theme}
            size="md"
            onStage={true}
          />

          <p
            className="mt-5 text-[10px] font-bold uppercase tracking-[0.28em]"
            style={{ color: theme.accentColor }}
          >
            Carta de Gratitud Revelada
          </p>

          <SignatureEditorialDivider accentColor={theme.accentColor} className="my-5" />

          <blockquote
            className="text-3xl font-medium italic leading-[1.32] sm:text-4xl"
            style={{ fontFamily: theme.fontEditorial, color: '#FAF8F3' }}
          >
            “{config.secretMessage.phrase}”
          </blockquote>

          <SignatureEditorialDivider accentColor={theme.accentColor} className="my-5" />

          <p
            className="text-sm font-semibold tracking-[0.14em]"
            style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif`, color: theme.accentColor }}
          >
            {config.secretMessage.signature}
          </p>

          {alreadySolved && (
            <div className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-4 py-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Descifraste esta carta antes de su apertura · +1.000 pts
            </div>
          )}

          {demoControls && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={demoControls.onBackToHub}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-[0.18em]"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                }}
              >
                Explorar otro juego
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedIds([]);
                  setFeedback(null);
                  demoControls.onResetGame();
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-white/10 px-4 py-2.5 text-xs font-semibold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Repetir
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="play-reveal rounded-[28px] p-5 sm:p-7"
      style={{
        backgroundColor: theme.elevatedSurfaceColor,
        border: `1px solid ${theme.hairlineBorder}`,
        boxShadow: theme.cardShadow,
        color: theme.textColor,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em]"
          style={{
            backgroundColor: `${theme.accentColor}18`,
            color: theme.accentColor,
            border: `1px solid ${theme.accentColor}40`,
          }}
        >
          <MailOpen className="h-3.5 w-3.5" />
          Manuscrito Secreto · 1.000 pts
        </span>

        <span
          className={`play-tabular inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            isOpen && secondsLeft <= 8 ? 'play-urgent text-rose-500' : ''
          }`}
          style={{
            backgroundColor: theme.isDarkSurface ? 'rgba(255,255,255,0.06)' : 'rgba(16,20,18,0.05)',
          }}
        >
          <Clock className="h-3.5 w-3.5" />
          {state.secretMessagePhase === 'open' ? `${secondsLeft}s` : 'Sobre sellado'}
        </span>
      </div>

      <h3
        className="mt-4 text-[26px] font-semibold leading-tight sm:text-3xl"
        style={{ fontFamily: theme.fontEditorial }}
      >
        Reconstruye la dedicatoria de los anfitriones
      </h3>
      <p className="mt-1 text-xs" style={{ color: theme.mutedTextColor }}>
        Pulsa cada palabra en el orden exacto para abrir el sobre. Tienes intentos libres mientras corra el reloj.
      </p>

      {/* Área de composición estilo papelería fina */}
      <div
        className="mt-5 min-h-[104px] rounded-2xl p-4 transition-colors"
        style={{
          backgroundColor: theme.backgroundColor,
          border: `1.5px solid ${alreadySolved ? '#10B981' : theme.strongBorder}`,
        }}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] opacity-70">
          <span>Tu composición ({selectedIds.length}/{scrambledBank.length})</span>
          <div className="flex items-center gap-3">
            {demoControls && isOpen && !alreadySolved && (
              <button
                type="button"
                onClick={() => {
                  const used = new Set<string>();
                  const orderedIds: string[] = [];
                  for (const targetWord of demoControls.targetPhraseWords) {
                    const match = scrambledBank.find(
                      (tok) =>
                        !used.has(tok.id) &&
                        tok.word.toLowerCase() === targetWord.toLowerCase(),
                    );
                    if (match) {
                      used.add(match.id);
                      orderedIds.push(match.id);
                    }
                  }
                  setSelectedIds(orderedIds);
                  setFeedback(null);
                }}
                className="inline-flex items-center gap-1 font-bold underline"
                style={{ color: theme.accentColor }}
              >
                <Sparkles className="h-3 w-3" />
                Ordenar ejemplo
              </button>
            )}
            {selectedIds.length > 0 && isOpen && !alreadySolved && (
              <button
                type="button"
                onClick={() => {
                  setSelectedIds([]);
                  setFeedback(null);
                }}
                className="inline-flex items-center gap-1 font-semibold underline"
              >
                <RotateCcw className="h-3 w-3" />
                Limpiar
              </button>
            )}
          </div>
        </div>

        {alreadySolved ? (
          <p
            className="py-2 text-center text-2xl italic"
            style={{ fontFamily: theme.fontEditorial, color: theme.accentColor }}
          >
            “{participant.secretMessageAttempt?.submittedWords.join(' ')}”
          </p>
        ) : selectedIds.length === 0 ? (
          <p
            className="py-4 text-center text-sm italic opacity-50"
            style={{ fontFamily: theme.fontEditorial }}
          >
            Toca las palabras inferiores para escribir la frase aquí…
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {selectedIds.map((id) => {
              const tok = tokenById.get(id);
              if (!tok) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleToggleToken(id)}
                  className="rounded-xl px-3.5 py-2 text-base font-medium shadow-sm transition-transform active:scale-95"
                  style={{
                    fontFamily: theme.fontEditorial,
                    backgroundColor: theme.primaryColor,
                    color: theme.primaryButtonTextColor,
                  }}
                >
                  {tok.word}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Banco de palabras */}
      {!alreadySolved && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {scrambledBank.map((tok) => {
            const used = selectedIds.includes(tok.id);
            return (
              <button
                key={tok.id}
                type="button"
                disabled={!isOpen || used}
                onClick={() => handleToggleToken(tok.id)}
                className="min-h-[44px] rounded-xl px-4 py-2 text-base font-medium transition-all duration-150 active:scale-95 disabled:opacity-30"
                style={{
                  fontFamily: theme.fontEditorial,
                  backgroundColor: theme.backgroundColor,
                  color: theme.textColor,
                  border: `1px solid ${theme.strongBorder}`,
                }}
              >
                {tok.word}
              </button>
            );
          })}
        </div>
      )}

      {/* Botón de verificación */}
      {!alreadySolved && isOpen && (
        <div className="mt-5">
          <button
            type="button"
            onClick={handleVerify}
            className="w-full min-h-[50px] rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] transition-all active:scale-[0.99]"
            style={{
              backgroundColor: theme.primaryColor,
              color: theme.primaryButtonTextColor,
            }}
          >
            Verificar dedicatoria
          </button>
        </div>
      )}

      {feedback && (
        <div
          className="mt-4 rounded-2xl px-4 py-3 text-xs font-medium"
          style={{
            backgroundColor:
              feedback.tone === 'success'
                ? 'rgba(16,185,129,0.14)'
                : feedback.tone === 'error'
                  ? 'rgba(239,68,68,0.1)'
                  : `${theme.accentColor}14`,
            border: `1px solid ${
              feedback.tone === 'success'
                ? 'rgba(16,185,129,0.4)'
                : feedback.tone === 'error'
                  ? 'rgba(239,68,68,0.32)'
                  : theme.hairlineBorder
            }`,
          }}
        >
          {feedback.text}
        </div>
      )}

      {alreadySolved && (
        <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-emerald-500/12 px-4 py-3 text-xs font-semibold text-emerald-600">
          <CheckCircle2 className="h-4 w-4" />
          <span>¡Has descifrado el mensaje! +1.000 pts asegurados antes de la lectura oficial.</span>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * GRAN FINAL — SIGNATURE PODIUM & DESEMPATE CRIPTOGRÁFICO
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2PodiumDisplay({
  state,
  podium,
  theme,
  myParticipantId,
}: {
  state: PlayV2EngineState;
  podium: PlayV2PodiumEntry[];
  theme: PlayV2ResolvedTheme;
  myParticipantId?: string | null;
}) {
  const tiebreak = state.activeTiebreakDisplay;
  const [revealStage, setRevealStage] = useState<0 | 1 | 2 | 3>(() =>
    state.podiumRevealed ? 3 : 0,
  );
  const [spotlightCursor, setSpotlightCursor] = useState(0);
  const wasRevealedOnMount = useRef<boolean>(state.podiumRevealed);

  // Animación de suspenso visual entre dispositivos empatados (el ganador ya está determinado en servidor/estado)
  useEffect(() => {
    if (!tiebreak || tiebreak.step === 'resolved') return;
    const id = window.setInterval(() => {
      setSpotlightCursor((c) => (c + 1) % Math.max(1, tiebreak.candidateIds.length));
    }, 320);
    return () => window.clearInterval(id);
  }, [tiebreak]);

  // Revelación progresiva ceremonial: 3° puesto -> 2° puesto -> 1° Campeón (instantánea si ya estaba revelada al abrir)
  useEffect(() => {
    if (!state.podiumRevealed) {
      wasRevealedOnMount.current = false;
      setRevealStage(0);
      return;
    }
    if (wasRevealedOnMount.current) {
      setRevealStage(3);
      return;
    }
    setRevealStage(1);
    const t2 = window.setTimeout(() => setRevealStage(2), 300);
    const t3 = window.setTimeout(() => setRevealStage(3), 650);
    return () => {
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [state.podiumRevealed]);

  const myWinningEntry = podium.find((entry) => entry.participant.id === myParticipantId);

  const first = podium.find((e) => e.rank === 1);
  const second = podium.find((e) => e.rank === 2);
  const third = podium.find((e) => e.rank === 3);

  return (
    <div className="space-y-5">
      {/* Felicitación personalizada en el dispositivo ganador */}
      {state.podiumRevealed && myWinningEntry && (
        <div
          className="play-reveal relative overflow-hidden rounded-[28px] p-6 text-center"
          style={{
            background: `linear-gradient(135deg, ${theme.accentColor}, ${theme.primaryColor})`,
            color: '#FAF8F3',
            boxShadow: `0 20px 50px ${theme.ambientGlowColor}`,
          }}
        >
          <Sparkles className="mx-auto h-6 w-6" />
          <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.26em]">
            Felicitación Oficial · {myWinningEntry.rank}° Puesto
          </p>
          <h4
            className="mt-1 text-2xl font-semibold sm:text-3xl"
            style={{ fontFamily: theme.fontEditorial }}
          >
            ¡Felicidades, {myWinningEntry.participant.displayName}!
          </h4>
          <p className="mt-1 text-xs opacity-90">
            Has conquistado: <strong>{myWinningEntry.prizeTitle}</strong> · Presenta tu pase{' '}
            <span className="font-mono">{myWinningEntry.participant.deviceCode}</span>.
          </p>
        </div>
      )}

      {/* ESCENA DE DESEMPATE CON ANUNCIO OBLIGATORIO */}
      {tiebreak && !state.podiumRevealed && (
        <div
          className="play-reveal relative overflow-hidden rounded-[30px] px-5 py-8 text-center sm:px-8"
          style={{
            background: `linear-gradient(160deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
            color: theme.stageText,
            border: `1.5px solid ${theme.accentColor}`,
            boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          }}
        >
          <SignatureAmbientField accentColor={theme.accentColor} />
          <div className="relative z-10 mx-auto max-w-xl">
            <p
              className="text-[10px] font-bold uppercase tracking-[0.26em]"
              style={{ color: theme.accentColor }}
            >
              Ceremonia de Desempate · {tiebreak.rank}° Puesto ·{' '}
              <span className="play-tabular">{tiebreak.tiedPoints.toLocaleString('es-CO')} pts</span>
            </p>

            <SignatureEditorialDivider accentColor={theme.accentColor} className="my-4" />

            <p
              className="text-base leading-relaxed sm:text-lg"
              style={{ fontFamily: theme.fontEditorial }}
            >
              {TIEBREAK_ANNOUNCEMENT_TEXT}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {tiebreak.candidateIds.map((cid, idx) => {
                const cand = state.participants[cid];
                if (!cand) return null;
                const isWinner = tiebreak.step === 'resolved' && tiebreak.winnerId === cid;
                const isSpotlight = tiebreak.step !== 'resolved' && spotlightCursor === idx;

                return (
                  <div
                    key={cid}
                    className="rounded-2xl p-4 transition-all duration-200"
                    style={{
                      backgroundColor: isWinner
                        ? 'rgba(16, 185, 129, 0.2)'
                        : isSpotlight
                          ? `${theme.accentColor}28`
                          : 'rgba(255,255,255,0.05)',
                      border: isWinner
                        ? '2px solid #10B981'
                        : isSpotlight
                          ? `1.5px solid ${theme.accentColor}`
                          : '1px solid rgba(255,255,255,0.12)',
                      transform: isWinner || isSpotlight ? 'scale(1.02)' : 'scale(1)',
                    }}
                  >
                    <p
                      className="text-lg font-semibold"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      {cand.displayName}
                    </p>
                    <p className="mt-0.5 font-mono text-xs opacity-75">{cand.deviceCode}</p>
                    {cand.tableName && (
                      <p className="mt-0.5 text-[11px] opacity-60">{cand.tableName}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* CEREMONIA DE PODIO TEATRAL (3° -> 2° -> 1°) */}
      {state.podiumRevealed && (
        <div
          className="play-reveal relative overflow-hidden rounded-[30px] px-5 py-8 sm:px-8 sm:py-10"
          style={{
            background: `linear-gradient(165deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
            color: theme.stageText,
            border: `1.5px solid ${theme.accentColor}`,
            boxShadow: '0 28px 65px rgba(0,0,0,0.55)',
          }}
        >
          <SignatureAmbientField accentColor={theme.accentColor} />
          <div
            className="pointer-events-none absolute -top-28 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full blur-3xl"
            style={{ backgroundColor: `${theme.accentColor}30` }}
          />

          <div className="relative z-10 text-center">
            <p
              className="text-[10px] font-bold uppercase tracking-[0.3em]"
              style={{ color: theme.accentColor }}
            >
              Gran Final Oficial
            </p>
            <h3
              className="mt-1.5 text-3xl font-semibold sm:text-4xl"
              style={{ fontFamily: theme.fontEditorial }}
            >
              Cuadro de Honor · {state.eventTitle}
            </h3>
            <SignatureEditorialDivider accentColor={theme.accentColor} className="my-5" />
          </div>

          {podium.length === 0 ? (
            <p className="relative z-10 py-6 text-center text-sm opacity-75">
              Ningún participante completó aún los cuatro desafíos requeridos para el podio.
            </p>
          ) : (
            <div className="relative z-10 mt-6 space-y-4">
              {/* Campeón 1° Puesto protagonista */}
              {first && (
                <div
                  className="rounded-3xl p-6 text-center transition-all duration-500"
                  style={{
                    opacity: revealStage >= 3 ? 1 : 0.35,
                    transform: revealStage >= 3 ? 'translateY(0) scale(1)' : 'translateY(10px) scale(0.98)',
                    background: `linear-gradient(160deg, ${theme.accentColor}2E, rgba(255,255,255,0.06))`,
                    color: '#FAF8F3',
                    border: `1.5px solid ${theme.accentColor}`,
                    boxShadow: `0 18px 44px rgba(0,0,0,0.35)`,
                  }}
                >
                  <SignaturePodiumMedallion rank={1} size="lg" />
                  <p
                    className="mt-3 text-[10px] font-bold uppercase tracking-[0.26em]"
                    style={{ color: theme.accentColor }}
                  >
                    Gran Campeón de la Celebración
                  </p>
                  <h4
                    className="mt-1 text-3xl font-semibold sm:text-4xl"
                    style={{ fontFamily: theme.fontEditorial, color: '#FAF8F3' }}
                  >
                    {first.participant.displayName}
                  </h4>
                  <p className="mt-1 text-xs" style={{ color: 'rgba(250,248,243,0.82)' }}>
                    {first.participant.tableName} · <span className="font-mono">{first.participant.deviceCode}</span>
                  </p>
                  <p
                    className="play-tabular mt-3 text-2xl font-bold"
                    style={{ color: theme.accentColor }}
                  >
                    {first.participant.totalPoints.toLocaleString('es-CO')} pts
                  </p>
                  <p
                    className="mt-2 inline-block rounded-full bg-white/15 px-4 py-1 text-xs font-medium"
                    style={{ color: '#FAF8F3' }}
                  >
                    Premio: {first.prizeTitle}
                  </p>
                  {first.wonByTiebreak && (
                    <p className="mt-2 text-[11px] font-medium" style={{ color: theme.accentColor }}>
                      Definido por sorteo oficial de desempate
                    </p>
                  )}
                </div>
              )}

              {/* 2° y 3° Puesto */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                {second && (
                  <div
                    className="rounded-2xl p-5 text-center transition-all duration-500"
                    style={{
                      opacity: revealStage >= 2 ? 1 : 0.35,
                      transform: revealStage >= 2 ? 'translateY(0)' : 'translateY(10px)',
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      color: '#FAF8F3',
                      border: '1px solid rgba(220,225,231,0.38)',
                    }}
                  >
                    <SignaturePodiumMedallion rank={2} size="md" />
                    <p className="mt-2.5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-300">
                      Segundo Lugar
                    </p>
                    <h5
                      className="mt-1 text-xl font-semibold"
                      style={{ fontFamily: theme.fontEditorial, color: '#FAF8F3' }}
                    >
                      {second.participant.displayName}
                    </h5>
                    <p className="font-mono text-[11px] text-white/70">{second.participant.deviceCode}</p>
                    <p className="play-tabular mt-2 text-lg font-bold text-slate-200">
                      {second.participant.totalPoints.toLocaleString('es-CO')} pts
                    </p>
                    <p className="mt-1 text-xs text-white/80">{second.prizeTitle}</p>
                    {second.wonByTiebreak && (
                      <p className="mt-1 text-[10px] text-amber-300">Desempate oficial</p>
                    )}
                  </div>
                )}

                {third && (
                  <div
                    className="rounded-2xl p-5 text-center transition-all duration-500"
                    style={{
                      opacity: revealStage >= 1 ? 1 : 0.35,
                      transform: revealStage >= 1 ? 'translateY(0)' : 'translateY(10px)',
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      color: '#FAF8F3',
                      border: '1px solid rgba(217,167,130,0.38)',
                    }}
                  >
                    <SignaturePodiumMedallion rank={3} size="md" />
                    <p className="mt-2.5 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200">
                      Tercer Lugar
                    </p>
                    <h5
                      className="mt-1 text-xl font-semibold"
                      style={{ fontFamily: theme.fontEditorial, color: '#FAF8F3' }}
                    >
                      {third.participant.displayName}
                    </h5>
                    <p className="font-mono text-[11px] text-white/70">{third.participant.deviceCode}</p>
                    <p className="play-tabular mt-2 text-lg font-bold text-amber-200">
                      {third.participant.totalPoints.toLocaleString('es-CO')} pts
                    </p>
                    <p className="mt-1 text-xs text-white/80">{third.prizeTitle}</p>
                    {third.wonByTiebreak && (
                      <p className="mt-1 text-[10px] text-amber-300">Desempate oficial</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

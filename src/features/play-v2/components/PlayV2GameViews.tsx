import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  Flame,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { PhotoBoothExperience } from '@/features/photo-live/components/PhotoBoothExperience';
import { generateFourMomentsCollage, type CollageFormat } from '../collageGenerator';
import {
  createDeterministicScramble,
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

/* ─────────────────────────────────────────────────────────────────────────────
 * JUEGO 01 — ¿CUÁNTO ME CONOCES? (TRIVIA CON RACHAS Y PREGUNTA FINAL ×2)
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2TriviaGame({
  config,
  state,
  participant,
  theme,
  onSubmitAnswer,
}: {
  config: PlayV2Config;
  state: PlayV2EngineState;
  participant: PlayV2Participant;
  theme: PlayV2ResolvedTheme;
  onSubmitAnswer: (questionId: string, optionIdx: 0 | 1 | 2 | 3) => void;
}) {
  const questions = config.trivia.questions;
  const cursor = state.triviaCursor;
  const currentIndex = Math.min(cursor.questionIndex, Math.max(0, questions.length - 1));
  const question = questions[currentIndex];
  const isFinal = currentIndex === questions.length - 1;
  const durationSec = isFinal ? config.trivia.finalQuestionSeconds : config.trivia.questionSeconds;

  const [secondsLeft, setSecondsLeft] = useState(durationSec);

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
    const id = window.setInterval(compute, 500);
    return () => window.clearInterval(id);
  }, [cursor.phase, cursor.openedAtMs, durationSec]);

  if (!question) {
    return null;
  }

  const myAnswer = participant.triviaAnswers.find((a) => a.questionId === question.id);
  const canAnswer = cursor.phase === 'open' && secondsLeft > 0 && !myAnswer;
  const showCorrect = cursor.phase === 'reveal' || cursor.phase === 'finished' || Boolean(myAnswer);
  const nextBasePoints =
    participant.triviaStreak === 0
      ? 1000
      : participant.triviaStreak === 1
        ? 1100
        : participant.triviaStreak === 2
          ? 1200
          : 1300;
  const potentialPts = isFinal ? nextBasePoints * 2 : nextBasePoints;

  return (
    <div className="space-y-4">
      <div
        className="rounded-3xl border p-5 shadow-lg transition-all"
        style={{
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.accentColor}55`,
          color: theme.isDarkSurface ? theme.textColor : '#162C24',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em]"
              style={{
                backgroundColor: `${theme.accentColor}22`,
                color: theme.accentColor,
              }}
            >
              Pregunta {currentIndex + 1} / {questions.length}
            </span>
            {isFinal && (
              <span className="rounded-full bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-500">
                Doble Puntuación ×2
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2.5 py-1 text-[11px] font-semibold">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              Racha: {participant.triviaStreak}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-xs font-bold ${
                secondsLeft > 5 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/20 text-rose-400'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {cursor.phase === 'open' ? `${secondsLeft}s` : cursor.phase === 'finished' ? 'Finalizada' : 'Cerrada'}
            </span>
          </div>
        </div>

        <p className="mt-2 text-[11px] opacity-75">
          Acierto actual: <strong>{potentialPts.toLocaleString('es-CO')} pts</strong> · Sin bonificación por velocidad
        </p>

        <h3
          className="mt-3 text-xl font-semibold leading-snug sm:text-2xl"
          style={{ fontFamily: theme.fontHeading }}
        >
          {question.prompt}
        </h3>

        <div className="mt-4 space-y-2.5">
          {question.options.map((optionLabel, idx) => {
            const optionIndex = idx as 0 | 1 | 2 | 3;
            const isSelected = myAnswer?.selectedIndex === optionIndex;
            const isCorrectOpt = showCorrect && question.correctIndex === optionIndex;
            const isWrongSelected = showCorrect && isSelected && !isCorrectOpt;

            return (
              <button
                key={idx}
                type="button"
                disabled={!canAnswer}
                onClick={() => {
                  const correct = question.correctIndex === optionIndex;
                  playV2Sound.playCue(correct ? 'correct' : 'wrong', config.soundEffectsEnabled);
                  onSubmitAnswer(question.id, optionIndex);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm transition ${
                  isCorrectOpt
                    ? 'border-emerald-500 bg-emerald-500/15 font-semibold'
                    : isWrongSelected
                      ? 'border-rose-500 bg-rose-500/15'
                      : isSelected
                        ? 'border-amber-400 bg-amber-400/15 font-semibold'
                        : canAnswer
                          ? 'border-current/15 hover:border-current/45'
                          : 'border-current/10 opacity-65'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      backgroundColor: `${theme.accentColor}26`,
                      color: theme.accentColor,
                    }}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{optionLabel}</span>
                </span>
                {isCorrectOpt && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                {isWrongSelected && <XCircle className="h-4 w-4 shrink-0 text-rose-500" />}
              </button>
            );
          })}
        </div>

        {myAnswer && (
          <div
            className="mt-4 rounded-2xl px-4 py-3 text-xs font-semibold"
            style={{
              backgroundColor: myAnswer.isCorrect ? 'rgba(16, 185, 129, 0.14)' : 'rgba(244, 63, 94, 0.12)',
            }}
          >
            {myAnswer.isCorrect
              ? `¡Respuesta correcta! Sumaste +${myAnswer.pointsAwarded.toLocaleString('es-CO')} pts (racha ${myAnswer.streakAfter}).`
              : 'Respuesta incorrecta (0 pts). Tu racha vuelve a 0 — ¡prepárate para la siguiente!'}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * JUEGO 02 — EL GRAN DILEMA (PREDICCIÓN OFICIAL CON SUSPENSO Y PORCENTAJES)
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2DilemmaGame({
  config,
  state,
  participant,
  theme,
  onSubmitVote,
}: {
  config: PlayV2Config;
  state: PlayV2EngineState;
  participant: PlayV2Participant;
  theme: PlayV2ResolvedTheme;
  onSubmitVote: (dilemmaId: string, optionIdx: 0 | 1) => void;
}) {
  const items = config.dilemma.items;
  const cursor = state.dilemmaCursor;
  const idx = Math.min(cursor.dilemmaIndex, Math.max(0, items.length - 1));
  const item = items[idx];
  const durationSec = config.dilemma.roundSeconds;
  const [secondsLeft, setSecondsLeft] = useState(durationSec);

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
    const id = window.setInterval(compute, 500);
    return () => window.clearInterval(id);
  }, [cursor.phase, cursor.openedAtMs, durationSec]);

  if (!item) return null;

  const myVote = participant.dilemmaVotes.find((v) => v.dilemmaId === item.id);
  const canVote = cursor.phase === 'voting' && secondsLeft > 0 && !myVote;
  const showPercentages = cursor.phase === 'percentages' || cursor.phase === 'reveal' || cursor.phase === 'finished';
  const showOfficialAnswer = cursor.phase === 'reveal' || cursor.phase === 'finished';

  // Calcular porcentajes reales únicamente tras el cierre de la votación
  const allVotes = Object.values(state.participants)
    .map((p) => p.dilemmaVotes.find((v) => v.dilemmaId === item.id))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));
  const totalVotes = allVotes.length;
  const countA = allVotes.filter((v) => v.selectedIndex === 0).length;
  const pctA = totalVotes > 0 ? Math.round((countA / totalVotes) * 100) : 50;
  const pctB = totalVotes > 0 ? 100 - pctA : 50;

  return (
    <div
      className="rounded-3xl border p-5 shadow-lg"
      style={{
        backgroundColor: theme.surfaceColor,
        borderColor: `${theme.accentColor}55`,
        color: theme.isDarkSurface ? theme.textColor : '#162C24',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ backgroundColor: `${theme.accentColor}22`, color: theme.accentColor }}
        >
          Dilema {idx + 1} / {items.length} · 500 pts por acierto
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-3 py-1 font-mono text-xs font-bold">
          <Clock className="h-3.5 w-3.5" />
          {cursor.phase === 'voting'
            ? `${secondsLeft}s`
            : cursor.phase === 'percentages'
              ? 'Calculando votación...'
              : showOfficialAnswer
                ? 'Revelado'
                : 'En espera'}
        </span>
      </div>

      <h3
        className="mt-3 text-xl font-semibold leading-snug sm:text-2xl"
        style={{ fontFamily: theme.fontHeading }}
      >
        {item.prompt}
      </h3>
      <p className="mt-1 text-xs opacity-75">
        Predice cuál es la respuesta oficial de los anfitriones. La mayoría no decide el resultado.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {([
          { index: 0 as const, label: item.optionALabel, photo: item.optionAPhotoUrl, pct: pctA },
          { index: 1 as const, label: item.optionBLabel, photo: item.optionBPhotoUrl, pct: pctB },
        ]).map((opt) => {
          const selected = myVote?.selectedIndex === opt.index;
          const isOfficial = showOfficialAnswer && item.officialIndex === opt.index;
          return (
            <button
              key={opt.index}
              type="button"
              disabled={!canVote}
              onClick={() => {
                playV2Sound.playCue('suspense', config.soundEffectsEnabled);
                onSubmitVote(item.id, opt.index);
              }}
              className={`group relative overflow-hidden rounded-2xl border p-3.5 text-left transition ${
                isOfficial
                  ? 'border-emerald-500 ring-2 ring-emerald-500/40'
                  : selected
                    ? 'border-amber-400 ring-2 ring-amber-400/40'
                    : canVote
                      ? 'border-current/15 hover:border-current/45'
                      : 'border-current/10 opacity-80'
              }`}
            >
              {opt.photo && (
                <div className="mb-2.5 aspect-[4/3] overflow-hidden rounded-xl">
                  <img
                    src={opt.photo}
                    alt={opt.label}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">{opt.label}</p>
                {isOfficial && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
              </div>

              {showPercentages && (
                <div className="mt-2.5 space-y-1">
                  <div className="h-2 overflow-hidden rounded-full bg-black/15">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${opt.pct}%`,
                        backgroundColor: isOfficial ? '#10B981' : theme.accentColor,
                      }}
                    />
                  </div>
                  <p className="text-[11px] font-mono opacity-80">{opt.pct}% de invitados</p>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {myVote && !showOfficialAnswer && (
        <p className="mt-3 text-center text-xs font-semibold opacity-80">
          Voto registrado. Los porcentajes y la respuesta oficial se revelarán al cerrar la ronda.
        </p>
      )}

      {showOfficialAnswer && (
        <div
          className="mt-4 rounded-2xl border p-4 text-xs"
          style={{
            borderColor: `${theme.accentColor}50`,
            backgroundColor: `${theme.accentColor}14`,
          }}
        >
          <p className="font-bold uppercase tracking-wider" style={{ color: theme.accentColor }}>
            Respuesta oficial: {item.officialIndex === 0 ? item.optionALabel : item.optionBLabel}
          </p>
          {item.explanation && <p className="mt-1 opacity-85">{item.explanation}</p>}
          {myVote && (
            <p className="mt-1.5 font-semibold">
              {myVote.isCorrect
                ? '¡Acertaste la predicción! +500 pts.'
                : 'En este dilema no sumaste puntos. ¡Vamos al siguiente!'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * JUEGO 03 — CUATRO MOMENTOS (PHOTO LIVE + HORA LOCA + COLLAGE 1080×1080 / 1080×1920)
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2FourMomentsGame({
  slug,
  config,
  state,
  participant,
  theme,
  onUploadMissionPhoto,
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
}) {
  const [activeMission, setActiveMission] = useState<PlayV2MissionKey | null>(null);
  const [collageStatus, setCollageStatus] = useState<string | null>(null);
  const [autoApproveDemo, setAutoApproveDemo] = useState(true);

  const approvedList = config.fourMoments.missions
    .map((m) => ({
      mission: m,
      submission: participant.moments[m.key],
    }))
    .filter((entry) => entry.submission?.validationStatus === 'approved');

  const allFourApproved = approvedList.length >= 4;

  const handleDownloadCollage = async (format: CollageFormat) => {
    if (!allFourApproved) return;
    setCollageStatus('Generando collage oficial...');
    try {
      const dataUrl = await generateFourMomentsCollage({
        format,
        theme,
        eventDateLabel: state.eventDateLabel,
        participantLabel: `${participant.displayName} · ${participant.deviceCode}`,
        photos: approvedList.map((entry) => ({
          title: entry.mission.title,
          dataUrl: entry.submission!.previewDataUrl,
        })),
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `aurevia-cuatro-momentos-${format === 'square_1080' ? '1080x1080' : '1080x1920'}.jpg`;
      link.click();
      setCollageStatus('¡Collage descargado!');
    } catch (err) {
      setCollageStatus(err instanceof Error ? err.message : 'No fue posible generar el collage.');
    }
  };

  return (
    <div className="space-y-4">
      <div
        className="rounded-3xl border p-5 shadow-lg"
        style={{
          backgroundColor: theme.surfaceColor,
          borderColor: `${theme.accentColor}55`,
          color: theme.isDarkSurface ? theme.textColor : '#162C24',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: theme.accentColor }}>
              Cuatro Momentos · Reutiliza Photo Live
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold" style={{ fontFamily: theme.fontHeading }}>
              Captura los 4 recuerdos oficiales
            </h3>
          </div>
          <span className="rounded-full bg-black/10 px-3 py-1 text-xs font-bold">
            {approvedList.length} / 4 validadas · máx. 1.500 pts
          </span>
        </div>

        <p className="mt-2 text-xs opacity-75">
          250 pts por cada fotografía validada + 500 pts adicionales al completar las cuatro. La 4.ª fotografía se desbloquea al iniciar la hora loca.
        </p>

        <label className="mt-3 flex items-center gap-2 rounded-xl border border-current/15 px-3 py-2 text-[11px] opacity-85">
          <input
            type="checkbox"
            checked={autoApproveDemo}
            onChange={(e) => setAutoApproveDemo(e.target.checked)}
          />
          <span>
            Simulación local: validar fotografía al instante (desmarca para probar la cola de validación en Play Control).
          </span>
        </label>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {config.fourMoments.missions.map((mission, idx) => {
            const lockedByHoraLoca = mission.lockedUntilHoraLoca && !state.horaLocaActive;
            const submission = participant.moments[mission.key];
            const isApproved = submission?.validationStatus === 'approved';
            const isPending = submission?.validationStatus === 'pending';
            const isRejected = submission?.validationStatus === 'rejected';

            return (
              <div
                key={mission.key}
                className="flex flex-col justify-between rounded-2xl border p-3.5 transition"
                style={{
                  borderColor: isApproved
                    ? '#10B981'
                    : lockedByHoraLoca
                      ? `${theme.accentColor}30`
                      : `${theme.accentColor}50`,
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">
                      Misión 0{idx + 1}
                    </span>
                    {lockedByHoraLoca ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-500">
                        <Lock className="h-3 w-3" />
                        Momento sorpresa
                      </span>
                    ) : isApproved ? (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                        Validada (+250)
                      </span>
                    ) : isPending ? (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-500">
                        En revisión
                      </span>
                    ) : isRejected ? (
                      <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-500">
                        Repetir foto
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold opacity-65">Disponible</span>
                    )}
                  </div>

                  <h4 className="mt-1.5 font-serif text-lg font-semibold">
                    {lockedByHoraLoca ? 'Momento Sorpresa · Hora Loca' : mission.title}
                  </h4>
                  <p className="mt-1 text-xs opacity-75">
                    {lockedByHoraLoca
                      ? 'Permanecerá bloqueada hasta el anuncio oficial de la Hora Loca.'
                      : mission.description}
                  </p>

                  {submission && (
                    <div className="mt-2.5 aspect-[4/3] overflow-hidden rounded-xl border border-black/10">
                      <img
                        src={submission.previewDataUrl}
                        alt={mission.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-3">
                  {lockedByHoraLoca ? (
                    <div className="rounded-full border border-current/15 py-2 text-center text-[11px] font-semibold opacity-65">
                      Espera la Hora Loca
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveMission(mission.key)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold uppercase tracking-wider transition hover:opacity-90"
                      style={{
                        backgroundColor: theme.primaryColor,
                        color: theme.primaryButtonTextColor,
                      }}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {submission ? 'Tomar nueva foto' : 'Capturar momento'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Descarga de Collage 1080×1080 y 1080×1920 al completar las 4 */}
        {allFourApproved && (
          <div
            className="mt-5 rounded-2xl border p-4 text-center"
            style={{
              borderColor: `${theme.accentColor}65`,
              backgroundColor: `${theme.accentColor}16`,
            }}
          >
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.accentColor }}>
              ¡Desafío completado! +500 pts adicionales · Collage Oficial Desbloqueado
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleDownloadCollage('square_1080')}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                style={{
                  backgroundColor: theme.primaryColor,
                  color: theme.primaryButtonTextColor,
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Descargar Collage 1080×1080
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadCollage('story_1080_1920')}
                className="inline-flex items-center gap-1.5 rounded-full border border-current/25 px-4 py-2 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar Historia 1080×1920
              </button>
            </div>
            {collageStatus && <p className="mt-2 text-[11px] opacity-80">{collageStatus}</p>}
          </div>
        )}
      </div>

      {/* Modal reutilizando PhotoBoothExperience real de Aurevia Photo Live */}
      {activeMission && (
        <PhotoBoothExperience
          slug={slug}
          eventType="quinceanera"
          honorees={theme.honorees}
          monogram={theme.monogram}
          subtitleDate={state.eventDateLabel}
          theme={{ primaryColor: theme.primaryColor, accentColor: theme.accentColor }}
          mode="modal"
          onClose={() => setActiveMission(null)}
          onUploadReadyPhoto={async (composed, _caption, frame) => {
            const dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.readAsDataURL(composed.thumbFile);
            });
            onUploadMissionPhoto(
              activeMission,
              dataUrl,
              frame?.name ?? 'Marco Aurevia',
              autoApproveDemo,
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
 * JUEGO 04 — EL MENSAJE SECRETO (ORDENAR PALABRAS + REVELACIÓN CINEMATOGRÁFICA)
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2SecretMessageGame({
  config,
  state,
  participant,
  theme,
  onSubmitAttempt,
}: {
  config: PlayV2Config;
  state: PlayV2EngineState;
  participant: PlayV2Participant;
  theme: PlayV2ResolvedTheme;
  onSubmitAttempt: (words: string[]) => { solved: boolean };
}) {
  // Nota de seguridad: el cliente recibe únicamente tokens desordenados con ID único (soporta palabras repetidas)
  const scrambledBank = useMemo(
    () => createDeterministicScramble(config.secretMessage.phrase, 23),
    [config.secretMessage.phrase],
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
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
    const id = window.setInterval(compute, 500);
    return () => window.clearInterval(id);
  }, [state.secretMessagePhase, state.secretMessageOpenedAtMs, config.secretMessage.durationSeconds]);

  const tokenById = useMemo(
    () => new Map(scrambledBank.map((t) => [t.id, t])),
    [scrambledBank],
  );

  const alreadySolved = Boolean(participant.secretMessageAttempt?.isSolved);
  const isOpen = state.secretMessagePhase === 'open' && secondsLeft > 0;
  const isRevealed = state.secretMessagePhase === 'revealed';

  const handleToggleToken = (id: string) => {
    if (!isOpen || alreadySolved) return;
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleVerify = () => {
    const words = selectedIds.map((id) => tokenById.get(id)?.word ?? '').filter(Boolean);
    if (words.length < scrambledBank.length) {
      setFeedback('Selecciona todas las palabras en el orden correcto antes de verificar.');
      return;
    }
    const res = onSubmitAttempt(words);
    if (res.solved) {
      playV2Sound.playCue('reveal', config.soundEffectsEnabled);
      setFeedback('¡Mensaje descifrado! Sumaste 1.000 puntos.');
    } else {
      playV2Sound.playCue('wrong', config.soundEffectsEnabled);
      setFeedback('Aún no coincide el orden. Tienes intentos ilimitados mientras corra el reloj.');
    }
  };

  return (
    <div
      className="rounded-3xl border p-5 shadow-lg"
      style={{
        backgroundColor: theme.surfaceColor,
        borderColor: `${theme.accentColor}55`,
        color: theme.isDarkSurface ? theme.textColor : '#162C24',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ backgroundColor: `${theme.accentColor}22`, color: theme.accentColor }}
        >
          El Mensaje Secreto · 1.000 pts
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-3 py-1 font-mono text-xs font-bold">
          <Clock className="h-3.5 w-3.5" />
          {isRevealed ? 'Revelado' : isOpen ? `${secondsLeft}s` : 'Cerrado'}
        </span>
      </div>

      {isRevealed ? (
        <div
          className="mt-4 rounded-3xl border p-6 text-center shadow-inner"
          style={{
            borderColor: `${theme.accentColor}70`,
            background: `linear-gradient(145deg, ${theme.primaryColor}14, ${theme.accentColor}1c)`,
          }}
        >
          <Sparkles className="mx-auto h-6 w-6" style={{ color: theme.accentColor }} />
          <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.26em]" style={{ color: theme.accentColor }}>
            {theme.monogram} · Carta de Agradecimiento
          </p>
          <blockquote
            className="mt-3 font-serif text-2xl font-semibold italic leading-relaxed sm:text-3xl"
            style={{ fontFamily: theme.fontHeading }}
          >
            “{config.secretMessage.phrase}”
          </blockquote>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] opacity-80">
            — {config.secretMessage.signature}
          </p>
        </div>
      ) : (
        <>
          <h3 className="mt-3 font-serif text-2xl font-semibold" style={{ fontFamily: theme.fontHeading }}>
            Ordena la frase oculta de agradecimiento
          </h3>
          <p className="mt-1 text-xs opacity-75">
            Toca las palabras en orden. Puedes tocar una palabra elegida para quitarla o reordenar con intentos ilimitados dentro del tiempo.
          </p>

          {/* Zona de armado */}
          <div
            className="mt-4 min-h-[76px] rounded-2xl border border-dashed p-3.5"
            style={{ borderColor: `${theme.accentColor}65` }}
          >
            {selectedIds.length === 0 ? (
              <p className="text-center text-xs opacity-55">
                Toca las tarjetas de abajo en el orden correcto...
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {selectedIds.map((id) => {
                  const tok = tokenById.get(id);
                  if (!tok) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!isOpen || alreadySolved}
                      onClick={() => handleToggleToken(id)}
                      className="rounded-full px-3.5 py-1.5 text-xs font-bold shadow-sm transition hover:opacity-80"
                      style={{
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
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {scrambledBank.map((tok) => {
              const used = selectedIds.includes(tok.id);
              return (
                <button
                  key={tok.id}
                  type="button"
                  disabled={!isOpen || alreadySolved || used}
                  onClick={() => handleToggleToken(tok.id)}
                  className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                    used ? 'opacity-30' : 'hover:scale-105'
                  }`}
                  style={{ borderColor: `${theme.accentColor}55` }}
                >
                  {tok.word}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={!isOpen || alreadySolved}
              onClick={handleVerify}
              className="rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider shadow transition hover:opacity-90 disabled:opacity-45"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentButtonTextColor,
              }}
            >
              {alreadySolved ? '¡Mensaje Descifrado! (+1.000 pts)' : 'Verificar frase'}
            </button>
            <button
              type="button"
              disabled={!isOpen || alreadySolved || selectedIds.length === 0}
              onClick={() => setSelectedIds([])}
              className="inline-flex items-center gap-1 rounded-full border border-current/25 px-4 py-2.5 text-xs font-semibold disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar
            </button>
          </div>

          {feedback && (
            <p className="mt-3 text-center text-xs font-semibold" style={{ color: theme.accentColor }}>
              {feedback}
            </p>
          )}
        </>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * GRAN FINAL — DESEMPATE OBLIGATORIO Y PODIO AUREVIA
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

  return (
    <div className="space-y-4">
      {tiebreak && (
        <div
          className="rounded-3xl border p-6 text-center shadow-xl"
          style={{
            backgroundColor: theme.surfaceColor,
            borderColor: theme.accentColor,
            color: theme.isDarkSurface ? theme.textColor : '#162C24',
          }}
        >
          <Sparkles className="mx-auto h-7 w-7 animate-pulse" style={{ color: theme.accentColor }} />
          <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: theme.accentColor }}>
            Desempate Oficial · {tiebreak.rank}° Puesto ({tiebreak.tiedPoints.toLocaleString('es-CO')} pts)
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed">
            {TIEBREAK_ANNOUNCEMENT_TEXT}
          </p>

          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            {tiebreak.candidateIds.map((cid) => {
              const cand = state.participants[cid];
              if (!cand) return null;
              const isWinner = tiebreak.step === 'resolved' && tiebreak.winnerId === cid;
              return (
                <div
                  key={cid}
                  className={`rounded-2xl border px-4 py-2.5 text-xs transition-all ${
                    isWinner ? 'scale-105 border-emerald-500 bg-emerald-500/20 font-bold' : 'border-current/20'
                  }`}
                >
                  <p>{cand.displayName}</p>
                  <p className="font-mono text-[10px] opacity-75">{cand.deviceCode}</p>
                </div>
              );
            })}
          </div>

          {tiebreak.step === 'resolved' && state.participants[tiebreak.winnerId] && (
            <div className="mt-4 rounded-2xl bg-emerald-500/15 px-4 py-3 text-sm font-bold text-emerald-500">
              {myParticipantId === tiebreak.winnerId
                ? `¡Felicitaciones! Tu dispositivo (${state.participants[tiebreak.winnerId].deviceCode}) ganó el desempate del ${tiebreak.rank}° puesto.`
                : `Ganador del desempate (${tiebreak.rank}° puesto): ${state.participants[tiebreak.winnerId].displayName} · ${state.participants[tiebreak.winnerId].deviceCode}`}
            </div>
          )}
        </div>
      )}

      {state.podiumRevealed && (
        <div
          className="rounded-3xl border p-6 text-center shadow-xl"
          style={{
            backgroundColor: theme.surfaceColor,
            borderColor: `${theme.accentColor}70`,
            color: theme.isDarkSurface ? theme.textColor : '#162C24',
          }}
        >
          <Crown className="mx-auto h-8 w-8" style={{ color: theme.accentColor }} />
          <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.26em]" style={{ color: theme.accentColor }}>
            Gran Final · Podio Oficial Aurevia
          </p>

          {podium.length === 0 ? (
            <p className="mt-3 text-xs opacity-80">
              Aún no hay dispositivos elegibles que hayan completado los cuatro desafíos. No se inventan ganadores sin cumplir las reglas.
            </p>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {podium.map((entry) => (
                <div
                  key={entry.rank}
                  className={`rounded-2xl border p-4 ${
                    entry.rank === 1 ? 'sm:order-2 sm:-translate-y-1 shadow-lg' : entry.rank === 2 ? 'sm:order-1' : 'sm:order-3'
                  }`}
                  style={{
                    borderColor: entry.rank === 1 ? theme.accentColor : `${theme.accentColor}40`,
                    backgroundColor: entry.rank === 1 ? `${theme.accentColor}1c` : 'transparent',
                  }}
                >
                  <div className="inline-flex items-center gap-1 text-xs font-bold" style={{ color: theme.accentColor }}>
                    {entry.rank === 1 ? <Trophy className="h-4 w-4" /> : <Award className="h-4 w-4" />}
                    <span>{entry.rank}° Lugar</span>
                  </div>
                  <p className="mt-1 font-serif text-xl font-bold">{entry.participant.displayName}</p>
                  <p className="font-mono text-[11px] opacity-75">{entry.participant.deviceCode}</p>
                  <p className="mt-2 text-lg font-bold" style={{ color: theme.accentColor }}>
                    {entry.participant.totalPoints.toLocaleString('es-CO')} pts
                  </p>
                  <p className="mt-1 text-[11px] font-semibold opacity-85">{entry.prizeTitle}</p>
                  {entry.wonByTiebreak && (
                    <span className="mt-2 inline-block rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-500">
                      Definido por desempate
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

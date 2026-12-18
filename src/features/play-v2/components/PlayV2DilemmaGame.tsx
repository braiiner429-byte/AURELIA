import { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react';
import { playV2Sound } from '../soundEffects';
import type { PlayV2ResolvedTheme } from '../themeAdapter';
import type { PlayV2Config, PlayV2EngineState, PlayV2Participant } from '../types';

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
    simulatedResults?: boolean;
    onNextDilemma: () => void;
    hasNext: boolean;
    onBackToHub: () => void;
    onResetGame: () => void;
    commercialQuickDemo?: boolean;
    instantVoteOnSelect?: boolean;
    hideFooterControls?: boolean;
    demoSeedVotes?: [number, number];
  };
}) {
  const items = config.dilemma.items;
  const cursor = state.dilemmaCursor;
  const idx = Math.min(cursor.dilemmaIndex, Math.max(0, items.length - 1));
  const item = items[idx];
  const durationSec = config.dilemma.roundSeconds;
  const isQuickDemo = Boolean(demoControls?.commercialQuickDemo);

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
  const seedVotes = demoControls?.demoSeedVotes;
  const totalVotes = seedVotes
    ? seedVotes[0] + seedVotes[1] + (myVote ? 1 : 0)
    : allVotes.length;
  const countA = seedVotes
    ? seedVotes[0] + (myVote?.selectedIndex === 0 ? 1 : 0)
    : allVotes.filter((v) => v.selectedIndex === 0).length;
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
          {isQuickDemo ? 'Demostración interactiva · 500 pts' : `Duelo ${idx + 1} de ${items.length} · 500 pts`}
        </span>

        {!isQuickDemo && (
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
        )}
      </div>

      <h3
        className="mt-4 text-center text-[24px] font-semibold leading-[1.22] sm:text-3xl"
        style={{ fontFamily: theme.fontEditorial }}
      >
        {item.prompt}
      </h3>
      <p className="mt-1.5 text-center text-xs sm:text-sm" style={{ color: theme.mutedTextColor }}>
        {isQuickDemo
          ? 'Toca una opción con un solo toque para descubrir qué eligieron Valeria y Alejandro.'
          : 'Predice el veredicto sellado por los anfitriones. La mayoría puede equivocarse.'}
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
              onClick={() => {
                if (demoControls?.instantVoteOnSelect) {
                  if (!canVote) return;
                  playV2Sound.playCue('suspense', config.soundEffectsEnabled);
                  onSubmitVote(item.id, opt.index);
                  demoControls.onAfterVote?.();
                } else {
                  setDraftChoice(opt.index);
                }
              }}
              className="group relative flex min-h-[172px] flex-col justify-end overflow-hidden rounded-2xl p-5 text-left transition-all duration-200 active:scale-[0.99] disabled:cursor-default"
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
                        style={{ color: opt.photo ? 'rgba(250,248,243,0.82)' : theme.mutedTextColor }}
                      >
                        {isQuickDemo
                          ? 'Votos de ejemplo (demo)'
                          : demoControls?.simulatedResults
                            ? 'Votación simulada'
                            : 'Predicción del salón'}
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
      {canVote && !demoControls?.instantVoteOnSelect && (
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

          {isQuickDemo && (
            <p className="mt-2 text-[11px] opacity-75">
              Comparación generada con votos ficticios de demostración.
            </p>
          )}

          {demoControls && !demoControls.hideFooterControls && (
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

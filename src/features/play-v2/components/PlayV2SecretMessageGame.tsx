import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, MailOpen, RotateCcw, Sparkles } from 'lucide-react';
import { createDeterministicScramble } from '../playV2LocalEngine';
import { playV2Sound } from '../soundEffects';
import type { PlayV2ResolvedTheme } from '../themeAdapter';
import type { PlayV2Config, PlayV2EngineState, PlayV2Participant } from '../types';
import { SignatureAmbientField, SignatureEditorialDivider, SignatureMonogramCrest } from './SignaturePrimitives';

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
    commercialQuickDemo?: boolean;
    autoVerifyOnComplete?: boolean;
    hideFooterControls?: boolean;
  };
}) {
  const isQuickDemo = Boolean(demoControls?.commercialQuickDemo);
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

  const verifySelection = (idsToCheck: string[]) => {
    const words = idsToCheck.map((id) => tokenById.get(id)?.word ?? '').filter(Boolean);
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
        text: isQuickDemo
          ? '¡Frase completada! Abriendo la carta de agradecimiento…'
          : '¡Dedicatoria descifrada! Has asegurado +1.000 puntos.',
        tone: 'success',
      });
      if (demoControls) {
        window.setTimeout(() => demoControls.onRevealEnvelope(), 360);
      }
    } else {
      playV2Sound.playCue('wrong', config.soundEffectsEnabled);
      setFeedback({
        text: 'Ese orden aún no abre la carta. Toca una palabra colocada para cambiarla o usa Limpiar.',
        tone: 'error',
      });
    }
  };

  const handleToggleToken = (id: string) => {
    if (!isOpen || alreadySolved) return;
    setFeedback(null);
    const isRemoving = selectedIds.includes(id);
    const nextIds = isRemoving ? selectedIds.filter((x) => x !== id) : [...selectedIds, id];
    setSelectedIds(nextIds);
    if (!isRemoving && demoControls?.autoVerifyOnComplete && nextIds.length === scrambledBank.length) {
      verifySelection(nextIds);
    }
  };

  const handleVerify = () => verifySelection(selectedIds);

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

          {demoControls && !demoControls.hideFooterControls && (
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
          {isQuickDemo ? 'Demostración interactiva · 1.000 pts' : 'Manuscrito Secreto · 1.000 pts'}
        </span>

        {!isQuickDemo && (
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
        )}
      </div>

      <h3
        className="mt-4 text-[24px] font-semibold leading-tight sm:text-3xl"
        style={{ fontFamily: theme.fontEditorial }}
      >
        {isQuickDemo
          ? 'Ordena las palabras para abrir la carta de agradecimiento'
          : 'Reconstruye la dedicatoria de los anfitriones'}
      </h3>
      <p className="mt-1 text-xs sm:text-sm" style={{ color: theme.mutedTextColor }}>
        {isQuickDemo
          ? 'Toca cada palabra en el orden correcto. Al completarla se abrirá la carta.'
          : 'Pulsa cada palabra en el orden exacto para abrir el sobre. Tienes intentos libres mientras corra el reloj.'}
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

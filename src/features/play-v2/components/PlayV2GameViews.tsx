import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { TIEBREAK_ANNOUNCEMENT_TEXT } from '../playV2LocalEngine';
import type { PlayV2ResolvedTheme } from '../themeAdapter';
import type { PlayV2EngineState, PlayV2PodiumEntry } from '../types';
import { SignatureAmbientField, SignatureEditorialDivider, SignaturePodiumMedallion } from './SignaturePrimitives';

export { PlayV2TriviaGame } from './PlayV2TriviaGame';
export { PlayV2DilemmaGame } from './PlayV2DilemmaGame';
export { PlayV2FourMomentsGame } from './PlayV2FourMomentsGame';
export { PlayV2SecretMessageGame } from './PlayV2SecretMessageGame';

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

/**
 * PlayV2TvPage — Pantalla grande 16:9 para Aurevia Play V2
 * Ruta demo: /demo/play/tv
 * Local-only. No publicar en Netlify.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createDefaultPlayV2Config, PLAY_V2_GAME_META, PLAY_V2_OFFICIAL_ORDER, type PlayV2GameKey } from '../types';
import { TIEBREAK_ANNOUNCEMENT_TEXT } from '../playV2LocalEngine';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';
import { resolvePlayV2Theme } from '../themeAdapter';
import { playV2Sound } from '../soundEffects';

const DEMO_CONFIG = createDefaultPlayV2Config('Isabella Restrepo');

type TvScene =
  | 'waiting'
  | 'game_unlock'
  | 'trivia'
  | 'dilemma'
  | 'four_moments'
  | 'secret_message'
  | 'leaderboard'
  | 'tiebreak'
  | 'podium';

function QRCodeSVG({ url, size = 120 }: { url: string; size?: number }) {
  // Placeholder QR visual (real QR would use a library)
  return (
    <div
      className="flex items-center justify-center rounded-xl"
      style={{ width: size, height: size, background: '#fff', padding: 8 }}
    >
      <div className="relative w-full h-full">
        {/* Corner squares */}
        {[[0, 0], [0, 1], [1, 0]].map(([r, c], i) => (
          <div
            key={i}
            className="absolute rounded-sm"
            style={{
              width: '28%',
              height: '28%',
              border: '3px solid #000',
              top: r === 0 ? '4%' : undefined,
              bottom: r === 1 ? '4%' : undefined,
              left: c === 0 ? '4%' : undefined,
              right: c === 1 ? '4%' : undefined,
              background: 'transparent',
            }}
          />
        ))}
        {/* Center dots pattern */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ fontSize: 10, color: '#333', textAlign: 'center', lineHeight: 1.2 }}
        >
          <span style={{ fontSize: 7, wordBreak: 'break-all', padding: 4, opacity: 0.6 }}>
            {url.replace('https://', '')}
          </span>
        </div>
      </div>
    </div>
  );
}

function AnimatedBar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
      <div
        className="h-full rounded-full transition-all duration-1000"
        style={{ width: max > 0 ? `${(value / max) * 100}%` : '0%', background: color }}
      />
    </div>
  );
}

export function PlayV2TvPage() {
  const config = DEMO_CONFIG;
  const session = usePlayV2LocalSession({
    slug: 'xv-isabella',
    eventTitle: 'XV de Isabella',
    honorees: 'Isabella Restrepo',
    eventDateLabel: '2027',
    config,
  });
  const theme = useMemo(
    () =>
      resolvePlayV2Theme(
        {
          title: 'XV de Isabella',
          honorees: 'Isabella Restrepo',
          stylePresetId: 'royal_emerald',
          monogram: 'I',
        },
        config,
      ),
    [config],
  );
  const { state } = session;
  const prevHoraLoca = useRef(state.horaLocaActive);
  const prevStatus = useRef(state.status);
  const prevActiveGame = useRef(state.activeSpotlightGame);

  const [scene, setScene] = useState<TvScene>('waiting');
  const [unlockAnim, setUnlockAnim] = useState<PlayV2GameKey | null>(null);

  const participants = useMemo(
    () => Object.values(state.participants).sort((a, b) => b.totalPoints - a.totalPoints),
    [state.participants],
  );

  // Auto-detect scene from state
  useEffect(() => {
    if (state.podiumRevealed) {
      setScene('podium');
      return;
    }
    if (state.activeTiebreakDisplay) {
      setScene('tiebreak');
      return;
    }
    if (state.podiumFrozenAtMs && !state.activeTiebreakDisplay) {
      setScene('leaderboard');
      return;
    }
    if (!state.activeSpotlightGame || state.status === 'idle') {
      setScene('waiting');
      return;
    }
    if (state.activeSpotlightGame !== prevActiveGame.current) {
      // New game unlocked — show unlock animation first
      setUnlockAnim(state.activeSpotlightGame);
      setScene('game_unlock');
      playV2Sound.playCue('unlock', config.soundEffectsEnabled);
      setTimeout(() => {
        setUnlockAnim(null);
        setScene(state.activeSpotlightGame as TvScene);
      }, 3000);
    } else {
      setScene(state.activeSpotlightGame as TvScene);
    }
    prevActiveGame.current = state.activeSpotlightGame;
  }, [state.podiumRevealed, state.activeTiebreakDisplay, state.podiumFrozenAtMs, state.activeSpotlightGame, state.status, config.soundEffectsEnabled]);

  // Hora loca flash
  useEffect(() => {
    if (state.horaLocaActive && !prevHoraLoca.current) {
      playV2Sound.playCue('hora_loca', config.soundEffectsEnabled);
    }
    prevHoraLoca.current = state.horaLocaActive;
  }, [state.horaLocaActive, config.soundEffectsEnabled]);

  // Podio sound
  useEffect(() => {
    if (state.podiumRevealed && prevStatus.current !== 'closed') {
      playV2Sound.playCue('podium', config.soundEffectsEnabled);
    }
    prevStatus.current = state.status;
  }, [state.podiumRevealed, state.status, config.soundEffectsEnabled]);

  const demoPlayUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/demo/play`
    : 'http://localhost:5173/demo/play';

  // ── SCENES ──────────────────────────────────────────────────────────────────

  return (
    <div
      className="relative w-screen h-screen overflow-hidden flex flex-col"
      style={{
        background: `linear-gradient(135deg, ${theme.backgroundColor}, ${theme.secondaryColor ?? theme.primaryColor}15)`,
        color: theme.textColor,
        fontFamily: theme.fontBody,
      }}
    >
      {/* Hora Loca overlay */}
      {state.horaLocaActive && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at center, ${theme.accentColor}25 0%, transparent 70%)`,
            animation: 'pulse 2s infinite',
            zIndex: 40,
          }}
        />
      )}

      {/* Top bar */}
      <div
        className="shrink-0 flex items-center justify-between px-10 py-4"
        style={{ background: `${theme.primaryColor}EE`, borderBottom: `2px solid ${theme.accentColor}60` }}
      >
        <div>
          <div className="text-xs tracking-[0.4em] uppercase opacity-70" style={{ color: theme.accentColor }}>
            AUREVIA PLAY
          </div>
          <div className="text-2xl font-bold" style={{ fontFamily: theme.fontHeading, color: theme.primaryButtonTextColor }}>
            XV de Isabella
          </div>
        </div>
        <div className="flex items-center gap-6">
          {state.horaLocaActive && (
            <div
              className="px-4 py-2 rounded-xl font-bold text-sm"
              style={{ background: '#EC4899', color: '#fff', animation: 'bounce 1s infinite' }}
            >
              🎊 HORA LOCA
            </div>
          )}
          <div className="text-right">
            <div className="text-xs opacity-60" style={{ color: theme.primaryButtonTextColor }}>Participantes</div>
            <div className="text-3xl font-bold" style={{ color: theme.accentColor }}>
              {participants.length}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs opacity-60" style={{ color: theme.primaryButtonTextColor }}>Estado</div>
            <div className="text-sm font-bold" style={{ color: state.status === 'running' ? '#10B981' : '#F59E0B' }}>
              {state.status === 'running' ? '● EN VIVO' : state.status === 'paused' ? '⏸ PAUSA' : '○ Espera'}
            </div>
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="flex-1 overflow-hidden">

        {/* ── WAITING ── */}
        {scene === 'waiting' && (
          <div className="h-full flex items-center justify-center">
            <div className="flex flex-col items-center gap-8">
              <div>
                <div
                  className="w-32 h-32 rounded-full flex items-center justify-center text-6xl font-bold mb-6 mx-auto"
                  style={{ background: theme.primaryColor, color: theme.accentColor, fontFamily: theme.fontHeading }}
                >
                  {theme.monogram}
                </div>
                <h1 className="text-5xl font-bold text-center mb-2" style={{ fontFamily: theme.fontHeading, color: theme.primaryButtonTextColor ?? theme.textColor }}>
                  XV de Isabella
                </h1>
                <p className="text-xl text-center opacity-60">Aurevia Play · Experiencia Interactiva</p>
              </div>

              <div className="flex items-center gap-8">
                <div className="text-center">
                  <QRCodeSVG url={demoPlayUrl} size={160} />
                  <p className="text-sm mt-3 opacity-70">Escanea para unirte</p>
                  <p className="text-xs opacity-50 mt-1 font-mono">{demoPlayUrl}</p>
                </div>
                <div className="text-left space-y-3">
                  {PLAY_V2_OFFICIAL_ORDER.map((gk, i) => (
                    <div key={gk} className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
                        style={{ background: theme.primaryColor, color: theme.accentColor }}
                      >
                        {i + 1}
                      </div>
                      <div>
                        <div className="font-semibold text-sm">{PLAY_V2_GAME_META[gk].title}</div>
                        <div className="text-xs opacity-50">{PLAY_V2_GAME_META[gk].maxSummary}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {participants.length > 0 && (
                <div className="text-center opacity-60">
                  <span className="text-lg">{participants.length} invitado{participants.length !== 1 ? 's' : ''} conectado{participants.length !== 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── GAME UNLOCK ANIMATION ── */}
        {scene === 'game_unlock' && unlockAnim && (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div
                className="text-8xl font-bold mb-4"
                style={{ color: theme.accentColor, fontFamily: theme.fontHeading, animation: 'bounce 0.5s infinite' }}
              >
                ✨
              </div>
              <div className="text-2xl opacity-60 uppercase tracking-widest mb-2">
                {PLAY_V2_GAME_META[unlockAnim].code}
              </div>
              <h2 className="text-6xl font-bold mb-4" style={{ fontFamily: theme.fontHeading }}>
                {PLAY_V2_GAME_META[unlockAnim].title}
              </h2>
              <p className="text-xl opacity-70">{PLAY_V2_GAME_META[unlockAnim].subtitle}</p>
            </div>
          </div>
        )}

        {/* ── TRIVIA ── */}
        {scene === 'trivia' && (() => {
          const q = config.trivia.questions[state.triviaCursor.questionIndex];
          const isFinal = state.triviaCursor.questionIndex === config.trivia.questions.length - 1;
          if (!q) return null;

          const answers = participants.map((p) =>
            p.triviaAnswers.find((a) => a.questionId === q.id),
          );
          const answered = answers.filter(Boolean).length;

          return (
            <div className="h-full flex flex-col p-10 gap-6">
              <div className="flex items-center gap-4">
                <div className="text-sm tracking-widest uppercase opacity-60">
                  JUEGO 01 · ¿CUÁNTO ME CONOCES? · Pregunta {state.triviaCursor.questionIndex + 1}/{config.trivia.questions.length}
                </div>
                {isFinal && (
                  <span className="px-3 py-1 rounded-full text-sm font-bold" style={{ background: theme.accentColor, color: '#000' }}>
                    PREGUNTA FINAL ×2
                  </span>
                )}
                {state.triviaCursor.phase === 'open' && (
                  <div className="ml-auto text-sm opacity-70">{answered}/{participants.length} respondieron</div>
                )}
              </div>

              <div
                className="text-5xl font-bold leading-tight flex-1 flex items-center"
                style={{ fontFamily: theme.fontHeading }}
              >
                {q.prompt}
              </div>

              <div className="grid grid-cols-2 gap-4">
                {q.options.map((opt, i) => {
                  const isCorrect = i === q.correctIndex;
                  const countChose = answers.filter((a) => a?.selectedIndex === i).length;
                  const showResult = state.triviaCursor.phase === 'reveal';

                  return (
                    <div
                      key={i}
                      className="rounded-2xl px-6 py-4 text-xl font-semibold"
                      style={{
                        background: showResult
                          ? isCorrect ? '#10B981' : 'rgba(255,255,255,0.05)'
                          : theme.surfaceColor,
                        border: `2px solid ${showResult && isCorrect ? '#10B981' : theme.accentColor + '30'}`,
                        opacity: showResult && !isCorrect ? 0.5 : 1,
                      }}
                    >
                      <span className="mr-3 opacity-60">{String.fromCharCode(65 + i)}.</span>
                      {opt}
                      {showResult && (
                        <div className="text-sm mt-1 opacity-70">
                          {countChose} respuesta{countChose !== 1 ? 's' : ''}
                          {isCorrect && ' ✓ CORRECTA'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* ── DILEMMA ── */}
        {scene === 'dilemma' && (() => {
          const item = config.dilemma.items[state.dilemmaCursor.dilemmaIndex];
          if (!item) return null;
          const votes = participants.flatMap((p) => p.dilemmaVotes.filter((v) => v.dilemmaId === item.id));
          const votesA = votes.filter((v) => v.selectedIndex === 0).length;
          const votesB = votes.filter((v) => v.selectedIndex === 1).length;
          const total = votes.length;
          const showPct = state.dilemmaCursor.phase === 'percentages' || state.dilemmaCursor.phase === 'reveal';
          const showWinner = state.dilemmaCursor.phase === 'reveal';

          return (
            <div className="h-full flex flex-col p-10 gap-6">
              <div className="text-sm tracking-widest uppercase opacity-60">
                JUEGO 02 · EL GRAN DILEMA · {state.dilemmaCursor.dilemmaIndex + 1}/{config.dilemma.items.length}
              </div>

              <h2 className="text-4xl font-bold" style={{ fontFamily: theme.fontHeading }}>
                {item.prompt}
              </h2>

              <div className="flex-1 grid grid-cols-2 gap-6">
                {[
                  { label: item.optionALabel, photo: item.optionAPhotoUrl, idx: 0, votes: votesA, color: '#6366F1' },
                  { label: item.optionBLabel, photo: item.optionBPhotoUrl, idx: 1, votes: votesB, color: '#EC4899' },
                ].map(({ label, photo, idx, votes: v, color }) => {
                  const isOfficial = idx === item.officialIndex;
                  const pct = total > 0 ? Math.round((v / total) * 100) : 0;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl overflow-hidden flex flex-col"
                      style={{
                        border: `3px solid ${showWinner && isOfficial ? '#10B981' : color + '40'}`,
                        background: theme.surfaceColor,
                      }}
                    >
                      {photo && (
                        <img src={photo} alt={label} className="w-full h-40 object-cover" />
                      )}
                      <div className="flex-1 p-6 flex flex-col justify-between">
                        <div className="text-2xl font-bold" style={{ fontFamily: theme.fontHeading }}>
                          {label}
                        </div>
                        {showPct && (
                          <div>
                            <div className="text-5xl font-bold mb-2" style={{ color }}>
                              {pct}%
                            </div>
                            <AnimatedBar value={v} max={total} color={color} />
                            <div className="text-sm mt-1 opacity-60">{v} votos</div>
                          </div>
                        )}
                        {showWinner && isOfficial && (
                          <div className="text-sm font-semibold" style={{ color: '#10B981' }}>
                            ✓ RESPUESTA OFICIAL · {item.explanation}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* ── FOUR MOMENTS ── */}
        {scene === 'four_moments' && (() => {
          const approvedPhotos = participants.flatMap((p) =>
            Object.values(p.moments)
              .filter((m) => m?.validationStatus === 'approved')
              .map((m) => ({ ...m, name: p.displayName })),
          );

          return (
            <div className="h-full flex flex-col p-10 gap-6">
              <div className="text-sm tracking-widest uppercase opacity-60">
                JUEGO 03 · CUATRO MOMENTOS
              </div>
              <div className="text-3xl font-bold" style={{ fontFamily: theme.fontHeading }}>
                📸 Galería de momentos en vivo
              </div>
              {approvedPhotos.length === 0 ? (
                <div className="flex-1 flex items-center justify-center opacity-30 text-2xl">
                  Esperando fotografías de los invitados…
                </div>
              ) : (
                <div className="flex-1 grid grid-cols-3 gap-4 overflow-hidden">
                  {approvedPhotos.slice(-6).map((m, i) => (
                    <div key={i} className="relative rounded-2xl overflow-hidden aspect-square">
                      <img src={m?.previewDataUrl} alt="" className="w-full h-full object-cover" />
                      <div className="absolute bottom-0 left-0 right-0 px-3 py-2 text-xs font-semibold"
                        style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)', color: '#fff' }}>
                        {m?.missionKey} · {(m as never as { name: string }).name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-between text-sm opacity-60">
                <span>{approvedPhotos.length} foto{approvedPhotos.length !== 1 ? 's' : ''} aprobada{approvedPhotos.length !== 1 ? 's' : ''}</span>
                {state.horaLocaActive && <span style={{ color: '#EC4899' }}>🎊 HORA LOCA ACTIVA</span>}
              </div>
            </div>
          );
        })()}

        {/* ── SECRET MESSAGE ── */}
        {scene === 'secret_message' && (
          <div className="h-full flex flex-col items-center justify-center p-10 gap-8">
            <div className="text-sm tracking-widest uppercase opacity-60">JUEGO 04 · EL MENSAJE SECRETO</div>

            {state.secretMessagePhase === 'idle' && (
              <div className="text-center opacity-50">
                <div className="text-7xl mb-6">🔐</div>
                <div className="text-3xl font-semibold">El gran secreto está por desvelarse…</div>
              </div>
            )}

            {state.secretMessagePhase === 'open' && (
              <div className="text-center">
                <div className="text-7xl mb-6 animate-bounce">🧩</div>
                <div className="text-3xl font-semibold mb-4">Los invitados están descifrando el mensaje</div>
                <div
                  className="inline-flex flex-wrap gap-2 justify-center max-w-2xl"
                >
                  {config.secretMessage.phrase.split(' ').map((word, i) => (
                    <div
                      key={i}
                      className="px-4 py-2 rounded-xl text-xl font-bold"
                      style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}30` }}
                    >
                      {'░'.repeat(word.length)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {state.secretMessagePhase === 'revealed' && (
              <div className="text-center">
                <div className="text-7xl mb-6">✉️</div>
                <div className="text-2xl opacity-60 mb-4">El mensaje es:</div>
                <div
                  className="text-5xl font-bold mb-6 leading-tight"
                  style={{ fontFamily: theme.fontHeading, color: theme.accentColor }}
                >
                  "{config.secretMessage.phrase}"
                </div>
                <div className="text-xl opacity-60">— {config.secretMessage.signature}</div>

                <div className="mt-8 flex flex-wrap gap-3 justify-center">
                  {participants.filter((p) => p.secretMessageAttempt?.isSolved).map((p) => (
                    <div
                      key={p.id}
                      className="px-4 py-2 rounded-xl text-sm font-semibold"
                      style={{ background: '#10B98130', border: '1px solid #10B981', color: '#10B981' }}
                    >
                      ✓ {p.displayName}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── LEADERBOARD ── */}
        {scene === 'leaderboard' && (
          <div className="h-full p-10">
            <div className="text-sm tracking-widest uppercase opacity-60 mb-4">CLASIFICACIÓN GENERAL</div>
            <div className="grid grid-cols-2 gap-6 h-full">
              {/* Top 10 left */}
              <div className="space-y-2 overflow-y-auto">
                {participants.slice(0, 10).map((p, i) => (
                  <div
                    key={p.id}
                    className="rounded-xl px-5 py-3 flex items-center gap-4"
                    style={{
                      background: i < 3 ? `${theme.accentColor}20` : theme.surfaceColor,
                      border: `1px solid ${i < 3 ? theme.accentColor + '50' : theme.accentColor + '15'}`,
                    }}
                  >
                    <div className="text-2xl w-10 text-center shrink-0">
                      {['🥇', '🥈', '🥉'][i] ?? (i + 1)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-lg truncate">{p.displayName}</div>
                      <div className="text-xs opacity-50 font-mono">{p.deviceCode} · {p.tableName}</div>
                    </div>
                    <div className="text-2xl font-bold shrink-0" style={{ color: theme.accentColor }}>
                      {p.totalPoints.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>

              {/* Bar chart right */}
              <div className="flex flex-col justify-end gap-2 pb-4">
                <div className="text-sm opacity-60 mb-2">Top 5 — Distribución de puntos</div>
                {participants.slice(0, 5).map((p, i) => {
                  const max = participants[0]?.totalPoints ?? 1;
                  const colors = ['#B99A61', '#6B7280', '#CD7F32', '#6366F1', '#10B981'];
                  return (
                    <div key={p.id} className="flex items-center gap-3">
                      <div className="w-20 text-xs truncate text-right opacity-70">{p.displayName}</div>
                      <div className="flex-1">
                        <AnimatedBar value={p.totalPoints} max={max} color={colors[i]} />
                      </div>
                      <div className="w-16 text-xs text-right font-mono" style={{ color: colors[i] }}>
                        {p.totalPoints.toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── TIEBREAK ── */}
        {scene === 'tiebreak' && state.activeTiebreakDisplay && (() => {
          const tb = state.activeTiebreakDisplay;
          const candidates = tb.candidateIds.map((id) => state.participants[id]).filter(Boolean);
          const winner = state.participants[tb.winnerId];

          return (
            <div className="h-full flex flex-col items-center justify-center p-10 gap-8">
              <div
                className="text-center max-w-3xl px-8 py-5 rounded-2xl"
                style={{ background: theme.surfaceColor, border: `2px solid ${theme.accentColor}50` }}
              >
                <p className="text-xl opacity-80 italic">{TIEBREAK_ANNOUNCEMENT_TEXT}</p>
              </div>

              <div className="text-sm tracking-widest uppercase opacity-60">
                DESEMPATE · POSICIÓN {tb.rank} · {tb.tiedPoints.toLocaleString()} pts
              </div>

              {tb.step === 'announced' && (
                <div className="flex gap-6 flex-wrap justify-center">
                  {candidates.map((p) => (
                    <div
                      key={p!.id}
                      className="rounded-2xl p-6 text-center w-40"
                      style={{ background: theme.surfaceColor, border: `2px solid ${theme.accentColor}40` }}
                    >
                      <div className="text-5xl font-bold mb-2" style={{ color: theme.accentColor }}>
                        {p!.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="font-semibold truncate">{p!.displayName}</div>
                      <div className="text-xs opacity-50 mt-1 font-mono">{p!.deviceCode}</div>
                    </div>
                  ))}
                </div>
              )}

              {tb.step === 'spotlight' && (
                <div className="text-center">
                  <div className="text-6xl mb-4" style={{ animation: 'spin 1s linear infinite' }}>🎲</div>
                  <div className="text-2xl font-semibold">Sorteando al ganador…</div>
                </div>
              )}

              {tb.step === 'resolved' && winner && (
                <div className="text-center">
                  <div className="text-8xl mb-4">🏆</div>
                  <div className="text-6xl font-bold mb-2" style={{ fontFamily: theme.fontHeading, color: theme.accentColor }}>
                    {winner.displayName}
                  </div>
                  <div className="text-xl opacity-70">Ganador del desempate por sorteo criptográfico</div>
                  <div className="text-sm mt-2 opacity-50 font-mono">Web Crypto API · No Math.random</div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ── PODIUM ── */}
        {scene === 'podium' && (
          <div className="h-full flex flex-col items-center justify-end p-10 gap-6">
            <div className="text-sm tracking-widest uppercase opacity-60">🏆 PODIO OFICIAL</div>
            <div className="flex items-end gap-6 justify-center w-full max-w-3xl">
              {/* 2nd */}
              {participants[1] && (
                <div className="flex flex-col items-center gap-3 flex-1">
                  <div className="text-5xl">🥈</div>
                  <div className="font-bold text-xl truncate max-w-full text-center">{participants[1].displayName}</div>
                  <div className="text-sm opacity-60">{participants[1].totalPoints.toLocaleString()} pts</div>
                  {config.prizes.find(p => p.rank === 2) && (
                    <div className="text-xs text-center opacity-70 px-2">{config.prizes.find(p => p.rank === 2)!.prizeTitle}</div>
                  )}
                  <div
                    className="w-full rounded-t-xl"
                    style={{ height: 120, background: `linear-gradient(to top, #9CA3AF, #6B7280)` }}
                  />
                </div>
              )}
              {/* 1st */}
              {participants[0] && (
                <div className="flex flex-col items-center gap-3 flex-1">
                  <div className="text-6xl">🥇</div>
                  <div className="font-bold text-2xl truncate max-w-full text-center" style={{ color: theme.accentColor }}>
                    {participants[0].displayName}
                  </div>
                  <div className="font-semibold opacity-70">{participants[0].totalPoints.toLocaleString()} pts</div>
                  {config.prizes.find(p => p.rank === 1) && (
                    <div className="text-sm text-center font-semibold" style={{ color: theme.accentColor }}>
                      {config.prizes.find(p => p.rank === 1)!.prizeTitle}
                    </div>
                  )}
                  <div
                    className="w-full rounded-t-xl"
                    style={{ height: 180, background: `linear-gradient(to top, ${theme.accentColor}, ${theme.accentColor}99)` }}
                  />
                </div>
              )}
              {/* 3rd */}
              {participants[2] && (
                <div className="flex flex-col items-center gap-3 flex-1">
                  <div className="text-5xl">🥉</div>
                  <div className="font-bold text-xl truncate max-w-full text-center">{participants[2].displayName}</div>
                  <div className="text-sm opacity-60">{participants[2].totalPoints.toLocaleString()} pts</div>
                  {config.prizes.find(p => p.rank === 3) && (
                    <div className="text-xs text-center opacity-70 px-2">{config.prizes.find(p => p.rank === 3)!.prizeTitle}</div>
                  )}
                  <div
                    className="w-full rounded-t-xl"
                    style={{ height: 80, background: `linear-gradient(to top, #CD7F32, #A0522D)` }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom bar */}
      <div
        className="shrink-0 flex items-center justify-between px-10 py-3 text-xs opacity-50"
        style={{ borderTop: `1px solid ${theme.accentColor}20` }}
      >
        <span>Aurevia Play V2 · Demo Local</span>
        <span className="font-mono">{demoPlayUrl}</span>
        <span>
          {new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}

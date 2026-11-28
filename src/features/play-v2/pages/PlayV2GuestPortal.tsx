/**
 * PlayV2GuestPortal — Interfaz móvil del invitado para Aurevia Play V2
 * Ruta demo: /demo/play
 * Local-only. No publicar en Netlify.
 */
import { useState, useMemo } from 'react';
import { createDefaultPlayV2Config, PLAY_V2_GAME_META, PLAY_V2_OFFICIAL_ORDER } from '../types';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';
import { resolvePlayV2Theme } from '../themeAdapter';
import {
  PlayV2TriviaGame,
  PlayV2DilemmaGame,
  PlayV2FourMomentsGame,
  PlayV2SecretMessageGame,
  PlayV2PodiumDisplay,
} from '../components/PlayV2GameViews';

const DEMO_CONFIG = createDefaultPlayV2Config('Isabella Restrepo');

type GuestTab = 'inicio' | 'juegos' | 'ranking' | 'perfil';

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function TrophyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

function CountdownBadge({ remainingMs, label }: { remainingMs: number; label: string }) {
  const totalSecs = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return (
    <span className="text-xs opacity-70">
      {label} {mins}:{String(secs).padStart(2, '0')}
    </span>
  );
}

export function PlayV2GuestPortal() {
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

  const [tab, setTab] = useState<GuestTab>('inicio');
  const [regName, setRegName] = useState('');
  const [regTable, setRegTable] = useState('');
  const [regError, setRegError] = useState('');
  const [autoApprove, setAutoApprove] = useState(true);

  const { state, myParticipant, unlockStatus } = session;

  const isRegistered = !!myParticipant;
  const participantId = myParticipant?.id ?? '';

  const orderedParticipants = useMemo(() => {
    return Object.values(state.participants).sort((a, b) => b.totalPoints - a.totalPoints);
  }, [state.participants]);

  const myRank = useMemo(() => {
    return orderedParticipants.findIndex((p) => p.id === participantId) + 1;
  }, [orderedParticipants, participantId]);

  function handleRegister() {
    setRegError('');
    try {
      session.registerParticipant(regName, regTable || undefined);
    } catch (e: unknown) {
      setRegError(e instanceof Error ? e.message : 'Error al registrarse');
    }
  }

  // ── Pantalla de registro ─────────────────────────────────────────────────────
  if (!isRegistered) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center px-6 py-10"
        style={{ background: theme.backgroundColor, color: theme.textColor, fontFamily: theme.fontBody }}
      >
        {/* Header */}
        <div className="mb-8 text-center">
          <div
            className="inline-flex items-center justify-center w-20 h-20 rounded-full text-3xl font-bold mb-4"
            style={{ background: theme.primaryColor, color: theme.accentColor, border: `2px solid ${theme.accentColor}60` }}
          >
            {theme.monogram}
          </div>
          <div className="text-xs tracking-[0.3em] uppercase mb-1" style={{ color: theme.accentColor }}>
            AUREVIA PLAY
          </div>
          <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: theme.fontHeading }}>
            XV de Isabella
          </h1>
          <p className="text-sm opacity-70">Únete a la experiencia interactiva</p>
        </div>

        {/* Form */}
        <div
          className="w-full max-w-sm rounded-2xl p-6 shadow-xl"
          style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}30` }}
        >
          <h2 className="text-lg font-semibold mb-4 text-center" style={{ fontFamily: theme.fontHeading }}>
            ¿Cómo te llamas?
          </h2>
          <input
            type="text"
            placeholder="Tu nombre completo"
            value={regName}
            onChange={(e) => setRegName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
            className="w-full rounded-xl px-4 py-3 text-sm mb-3 outline-none"
            style={{
              background: theme.backgroundColor,
              color: theme.textColor,
              border: `1px solid ${theme.accentColor}50`,
            }}
          />
          <input
            type="text"
            placeholder="Mesa (opcional, ej. Mesa 5)"
            value={regTable}
            onChange={(e) => setRegTable(e.target.value)}
            className="w-full rounded-xl px-4 py-3 text-sm mb-4 outline-none"
            style={{
              background: theme.backgroundColor,
              color: theme.textColor,
              border: `1px solid ${theme.accentColor}50`,
            }}
          />
          {regError && <p className="text-red-400 text-xs mb-3">{regError}</p>}
          <button
            onClick={handleRegister}
            className="w-full py-3 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90 active:scale-95"
            style={{ background: theme.primaryColor, color: theme.primaryButtonTextColor }}
          >
            Unirme a la celebración ✨
          </button>

          {state.status === 'idle' && (
            <div className="mt-4 p-3 rounded-xl text-xs text-center opacity-60" style={{ border: `1px dashed ${theme.accentColor}40` }}>
              Esperando que el organizador inicie la experiencia
            </div>
          )}
        </div>

        {/* Estado de sesión */}
        {Object.keys(state.participants).length > 0 && (
          <p className="mt-4 text-xs opacity-50">
            {Object.keys(state.participants).length} participante(s) conectados
          </p>
        )}
      </div>
    );
  }

  // ── Portal principal ─────────────────────────────────────────────────────────
  const activeGame = state.activeSpotlightGame;

  return (
    <div
      className="min-h-screen flex flex-col pb-20"
      style={{ background: theme.backgroundColor, color: theme.textColor, fontFamily: theme.fontBody }}
    >
      {/* Header cinematic */}
      <div
        className="px-5 pt-6 pb-4"
        style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor ?? theme.primaryColor})` }}
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="text-xs tracking-[0.25em] uppercase opacity-80" style={{ color: theme.accentColor }}>
              AUREVIA PLAY
            </div>
            <div className="text-lg font-bold" style={{ fontFamily: theme.fontHeading, color: theme.primaryButtonTextColor }}>
              XV de Isabella
            </div>
          </div>
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.15)' }}
          >
            <TrophyIcon />
            <div className="text-right">
              <div className="text-lg font-bold leading-none" style={{ color: theme.accentColor }}>
                {myParticipant.totalPoints.toLocaleString()}
              </div>
              <div className="text-xs opacity-80" style={{ color: theme.primaryButtonTextColor }}>
                pts · #{myRank || '—'}
              </div>
            </div>
          </div>
        </div>
        <div className="text-xs opacity-70" style={{ color: theme.primaryButtonTextColor }}>
          Hola, <span className="font-semibold">{myParticipant.displayName}</span> ·{' '}
          <span className="font-mono">{myParticipant.deviceCode}</span>
          {myParticipant.tableName && ` · ${myParticipant.tableName}`}
        </div>

        {/* Estado de sesión */}
        {state.status === 'idle' && (
          <div className="mt-3 text-xs text-center px-3 py-2 rounded-lg" style={{ background: 'rgba(0,0,0,0.3)', color: theme.accentColor }}>
            ⏳ Esperando que el organizador inicie la experiencia…
          </div>
        )}
        {state.status === 'paused' && (
          <div className="mt-3 text-xs text-center px-3 py-2 rounded-lg" style={{ background: 'rgba(0,0,0,0.3)', color: '#FCD34D' }}>
            ⏸ Experiencia pausada temporalmente
          </div>
        )}
      </div>

      {/* Contenido por tab */}
      <div className="flex-1 overflow-y-auto">

        {/* ── INICIO ── */}
        {tab === 'inicio' && (
          <div className="px-4 pt-4 space-y-4">
            {/* Juego activo */}
            {activeGame && state.status === 'running' && (
              <div>
                <div className="text-xs tracking-widest uppercase opacity-60 mb-2">
                  {PLAY_V2_GAME_META[activeGame].code} — ACTIVO AHORA
                </div>
                {activeGame === 'trivia' && (
                  <PlayV2TriviaGame
                    state={state}
                    config={config}
                    participant={myParticipant}
                    onSubmitAnswer={(qId, idx) => session.submitTriviaAnswer(participantId, qId, idx)}
                    theme={theme}
                  />
                )}
                {activeGame === 'dilemma' && (
                  <PlayV2DilemmaGame
                    state={state}
                    config={config}
                    participant={myParticipant}
                    onSubmitVote={(dId, idx) => session.submitDilemmaVote(participantId, dId, idx)}
                    theme={theme}
                  />
                )}
                {activeGame === 'four_moments' && (
                  <PlayV2FourMomentsGame
                    slug="xv-isabella"
                    state={state}
                    config={config}
                    participant={myParticipant}
                    onUploadMissionPhoto={(mk, url, frame, auto) =>
                      session.submitMomentPhoto(participantId, mk, url, frame, auto ?? autoApprove)
                    }
                    theme={theme}
                  />
                )}
                {activeGame === 'secret_message' && (
                  <PlayV2SecretMessageGame
                    state={state}
                    config={config}
                    participant={myParticipant}
                    onSubmitAttempt={(words) => session.submitSecretMessageAttempt(participantId, words)}
                    theme={theme}
                  />
                )}
              </div>
            )}

            {/* Podio si está revelado */}
            {state.podiumRevealed && (
              <PlayV2PodiumDisplay
                state={state}
                podium={session.podiumEvaluation.podium}
                myParticipantId={participantId}
                theme={theme}
              />
            )}

            {/* Tarjetas de juegos */}
            <div>
              <div className="text-xs tracking-widest uppercase opacity-60 mb-2">Desafíos del evento</div>
              <div className="space-y-2">
                {PLAY_V2_OFFICIAL_ORDER.map((gameKey, idx) => {
                  const meta = PLAY_V2_GAME_META[gameKey];
                  const isUnlocked = unlockStatus.unlocked.includes(gameKey);
                  const isActive = activeGame === gameKey;
                  const nextLocked = unlockStatus.nextLocked;
                  const isNext = nextLocked?.game === gameKey;

                  return (
                    <div
                      key={gameKey}
                      className="rounded-xl px-4 py-3 flex items-center gap-3 transition-all"
                      style={{
                        background: isActive
                          ? `linear-gradient(135deg, ${theme.primaryColor}20, ${theme.accentColor}15)`
                          : theme.surfaceColor,
                        border: isActive
                          ? `1px solid ${theme.accentColor}60`
                          : `1px solid ${theme.accentColor}20`,
                        opacity: !isUnlocked ? 0.6 : 1,
                      }}
                    >
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
                        style={{
                          background: isUnlocked ? theme.primaryColor : theme.surfaceColor,
                          color: isUnlocked ? theme.primaryButtonTextColor : theme.textColor,
                          border: `1px solid ${theme.accentColor}30`,
                        }}
                      >
                        {isUnlocked ? (idx + 1).toString().padStart(2, '0') : <LockIcon />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs opacity-50 uppercase tracking-wider">{meta.code}</div>
                        <div className="font-semibold text-sm truncate" style={{ fontFamily: theme.fontHeading }}>
                          {meta.title}
                        </div>
                        <div className="text-xs opacity-60 truncate">{meta.maxSummary}</div>
                      </div>
                      {isActive && (
                        <span className="text-xs px-2 py-1 rounded-full shrink-0" style={{ background: theme.accentColor, color: '#000' }}>
                          ACTIVO
                        </span>
                      )}
                      {!isUnlocked && isNext && nextLocked && (
                        <CountdownBadge remainingMs={nextLocked.remainingMs} label="En" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Demo auto-aprobación */}
            <div
              className="rounded-xl px-4 py-3 text-xs"
              style={{ background: theme.surfaceColor, border: `1px dashed ${theme.accentColor}30` }}
            >
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoApprove}
                  onChange={(e) => setAutoApprove(e.target.checked)}
                  className="rounded"
                />
                <span className="opacity-70">Demo: Auto-aprobar fotos (sin validación manual)</span>
              </label>
            </div>

            {/* Anuncio reciente */}
            {state.lastAnnouncement && (
              <div
                className="rounded-xl px-4 py-3 text-sm"
                style={{ background: `${theme.accentColor}15`, border: `1px solid ${theme.accentColor}30` }}
              >
                📢 {state.lastAnnouncement}
              </div>
            )}
          </div>
        )}

        {/* ── JUEGOS ── */}
        {tab === 'juegos' && (
          <div className="px-4 pt-4 space-y-3">
            <div className="text-xs tracking-widest uppercase opacity-60 mb-1">Todos los desafíos</div>
            {PLAY_V2_OFFICIAL_ORDER.map((gameKey, idx) => {
              const meta = PLAY_V2_GAME_META[gameKey];
              const isUnlocked = unlockStatus.unlocked.includes(gameKey);
              return (
                <div
                  key={gameKey}
                  className="rounded-2xl p-4"
                  style={{
                    background: theme.surfaceColor,
                    border: `1px solid ${isUnlocked ? theme.accentColor + '50' : theme.accentColor + '20'}`,
                    opacity: isUnlocked ? 1 : 0.55,
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold shrink-0"
                      style={{
                        background: isUnlocked ? theme.primaryColor : theme.backgroundColor,
                        color: isUnlocked ? theme.primaryButtonTextColor : theme.textColor,
                      }}
                    >
                      {isUnlocked ? (idx + 1) : <LockIcon />}
                    </div>
                    <div className="flex-1">
                      <div className="text-xs tracking-widest uppercase opacity-50">{meta.code}</div>
                      <div className="font-bold" style={{ fontFamily: theme.fontHeading }}>{meta.title}</div>
                      <div className="text-sm opacity-70 mt-1">{meta.subtitle}</div>
                      <div className="text-xs mt-2 font-semibold" style={{ color: theme.accentColor }}>
                        {meta.maxSummary}
                      </div>
                    </div>
                  </div>

                  {/* Progreso del participante */}
                  {isUnlocked && (() => {
                    const myAnswers = gameKey === 'trivia'
                      ? myParticipant.triviaAnswers.length
                      : gameKey === 'dilemma'
                      ? myParticipant.dilemmaVotes.length
                      : gameKey === 'four_moments'
                      ? Object.keys(myParticipant.moments).length
                      : myParticipant.secretMessageAttempt ? 1 : 0;
                    const total = gameKey === 'trivia'
                      ? config.trivia.questions.length
                      : gameKey === 'dilemma'
                      ? config.dilemma.items.length
                      : gameKey === 'four_moments'
                      ? 4
                      : 1;
                    const pts = gameKey === 'trivia'
                      ? myParticipant.triviaAnswers.reduce((s, a) => s + a.pointsAwarded, 0)
                      : gameKey === 'dilemma'
                      ? myParticipant.dilemmaVotes.reduce((s, v) => s + v.pointsAwarded, 0)
                      : gameKey === 'four_moments'
                      ? Object.values(myParticipant.moments).filter(m => m?.validationStatus === 'approved').length * 300
                      : (myParticipant.secretMessageAttempt?.pointsAwarded ?? 0);

                    return (
                      <div className="mt-3">
                        <div className="flex justify-between text-xs opacity-60 mb-1">
                          <span>{myAnswers}/{total} completados</span>
                          <span style={{ color: theme.accentColor }}>+{pts.toLocaleString()} pts</span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: theme.backgroundColor }}>
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${(myAnswers / total) * 100}%`, background: theme.accentColor }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        )}

        {/* ── RANKING ── */}
        {tab === 'ranking' && (
          <div className="px-4 pt-4">
            <div className="text-xs tracking-widest uppercase opacity-60 mb-3">Clasificación general</div>
            <div className="space-y-2">
              {orderedParticipants.map((p, i) => {
                const rank = i + 1;
                const isMe = p.id === participantId;
                const medals = ['🥇', '🥈', '🥉'];
                return (
                  <div
                    key={p.id}
                    className="rounded-xl px-4 py-3 flex items-center gap-3"
                    style={{
                      background: isMe
                        ? `linear-gradient(135deg, ${theme.primaryColor}25, ${theme.accentColor}15)`
                        : theme.surfaceColor,
                      border: isMe
                        ? `1px solid ${theme.accentColor}60`
                        : `1px solid ${theme.accentColor}15`,
                    }}
                  >
                    <div className="text-xl w-8 text-center shrink-0">
                      {rank <= 3 ? medals[rank - 1] : rank}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">
                        {p.displayName} {isMe && <span className="text-xs opacity-60">(tú)</span>}
                      </div>
                      <div className="text-xs opacity-60 font-mono">{p.deviceCode} · {p.tableName}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold" style={{ color: theme.accentColor }}>
                        {p.totalPoints.toLocaleString()}
                      </div>
                      <div className="text-xs opacity-50">pts</div>
                    </div>
                  </div>
                );
              })}
              {orderedParticipants.length === 0 && (
                <div className="text-center opacity-50 text-sm py-8">
                  Aún no hay participantes registrados
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── PERFIL ── */}
        {tab === 'perfil' && (
          <div className="px-4 pt-4 space-y-4">
            <div
              className="rounded-2xl p-5 text-center"
              style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}30` }}
            >
              <div
                className="inline-flex items-center justify-center w-16 h-16 rounded-full text-2xl font-bold mb-3"
                style={{ background: theme.primaryColor, color: theme.primaryButtonTextColor }}
              >
                {myParticipant.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="font-bold text-lg" style={{ fontFamily: theme.fontHeading }}>
                {myParticipant.displayName}
              </div>
              <div className="text-sm opacity-60">{myParticipant.tableName}</div>
              <div className="mt-1 text-xs font-mono opacity-50">Código: {myParticipant.deviceCode}</div>
            </div>

            {/* Resumen de puntos */}
            <div
              className="rounded-2xl p-4"
              style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}30` }}
            >
              <div className="text-xs tracking-widest uppercase opacity-60 mb-3">Puntos por desafío</div>
              <div className="space-y-2">
                {[
                  {
                    label: '¿Cuánto me conoces?',
                    pts: myParticipant.triviaAnswers.reduce((s, a) => s + a.pointsAwarded, 0),
                    icon: '🎯',
                  },
                  {
                    label: 'El gran dilema',
                    pts: myParticipant.dilemmaVotes.reduce((s, v) => s + v.pointsAwarded, 0),
                    icon: '⚖️',
                  },
                  {
                    label: 'Cuatro momentos',
                    pts: Object.values(myParticipant.moments)
                      .filter((m) => m?.validationStatus === 'approved')
                      .length * 300,
                    icon: '📸',
                  },
                  {
                    label: 'Mensaje secreto',
                    pts: myParticipant.secretMessageAttempt?.pointsAwarded ?? 0,
                    icon: '🔐',
                  },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between items-center">
                    <span className="text-sm opacity-80">
                      {row.icon} {row.label}
                    </span>
                    <span className="font-semibold text-sm" style={{ color: theme.accentColor }}>
                      +{row.pts.toLocaleString()}
                    </span>
                  </div>
                ))}
                <div
                  className="flex justify-between items-center pt-2 mt-1"
                  style={{ borderTop: `1px solid ${theme.accentColor}30` }}
                >
                  <span className="font-bold">Total acumulado</span>
                  <span className="font-bold text-lg" style={{ color: theme.accentColor }}>
                    {myParticipant.totalPoints.toLocaleString()} pts
                  </span>
                </div>
              </div>
            </div>

            {/* Elegibilidad podio */}
            <div
              className="rounded-xl px-4 py-3 text-sm"
              style={{
                background: myRank <= 3 && myRank > 0 ? `${theme.accentColor}20` : theme.surfaceColor,
                border: `1px solid ${theme.accentColor}30`,
              }}
            >
              {myRank <= 3 && myRank > 0 ? (
                <span>🏆 ¡Estás en el podio! Posición #{myRank}</span>
              ) : myRank > 0 ? (
                <span className="opacity-70">📊 Tu posición actual: #{myRank} de {orderedParticipants.length}</span>
              ) : (
                <span className="opacity-50">Sin posición aún</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Barra de navegación inferior */}
      <nav
        className="fixed bottom-0 left-0 right-0 flex border-t"
        style={{
          background: theme.surfaceColor,
          borderColor: `${theme.accentColor}30`,
          zIndex: 50,
        }}
      >
        {(
          [
            { key: 'inicio', label: 'Inicio', icon: '🏠' },
            { key: 'juegos', label: 'Juegos', icon: '🎮' },
            { key: 'ranking', label: 'Ranking', icon: '🏆' },
            { key: 'perfil', label: 'Perfil', icon: '👤' },
          ] as { key: GuestTab; label: string; icon: string }[]
        ).map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className="flex-1 flex flex-col items-center py-3 text-xs transition-opacity"
            style={{
              color: tab === key ? theme.accentColor : theme.textColor,
              opacity: tab === key ? 1 : 0.5,
            }}
          >
            <span className="text-xl">{icon}</span>
            <span className="mt-0.5">{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

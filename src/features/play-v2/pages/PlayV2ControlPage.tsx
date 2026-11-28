/**
 * PlayV2ControlPage — Panel de control del organizador para Aurevia Play V2
 * Ruta demo: /demo/play/control
 * Local-only. No publicar en Netlify.
 */
import { useMemo, useState } from 'react';
import { createDefaultPlayV2Config, PLAY_V2_GAME_META, PLAY_V2_OFFICIAL_ORDER } from '../types';
import type { PlayV2GameKey } from '../types';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';
import { resolvePlayV2Theme } from '../themeAdapter';

const DEMO_CONFIG = createDefaultPlayV2Config('Isabella Restrepo');

type ControlSection = 'sesion' | 'trivia' | 'dilemma' | 'momentos' | 'secreto' | 'podio' | 'sim';

export function PlayV2ControlPage() {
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

  const { state, unlockStatus } = session;
  const [section, setSection] = useState<ControlSection>('sesion');
  const [simSpeed, setSimSpeed] = useState(state.localSpeedMultiplier);
  const [simJump, setSimJump] = useState(45);

  const participants = useMemo(
    () => Object.values(state.participants).sort((a, b) => b.totalPoints - a.totalPoints),
    [state.participants],
  );

  const pendingPhotos = useMemo(() => {
    const list: Array<{ participantId: string; missionKey: string; dataUrl: string; name: string }> = [];
    for (const p of Object.values(state.participants)) {
      for (const [mk, m] of Object.entries(p.moments)) {
        if (m && m.validationStatus === 'pending') {
          list.push({ participantId: p.id, missionKey: mk, dataUrl: m.previewDataUrl, name: p.displayName });
        }
      }
    }
    return list;
  }, [state.participants]);

  const statusColors: Record<string, string> = {
    idle: '#6B7280',
    running: '#10B981',
    paused: '#F59E0B',
    closed: '#EF4444',
  };

  const statusLabels: Record<string, string> = {
    idle: 'Sin iniciar',
    running: 'En curso',
    paused: 'Pausado',
    closed: 'Cerrado',
  };

  // ── Render game unlock cards ─────────────────────────────────────────────────
  function GameUnlockCard({ gameKey }: { gameKey: PlayV2GameKey }) {
    const meta = PLAY_V2_GAME_META[gameKey];
    const isUnlocked = unlockStatus.unlocked.includes(gameKey);
    const isActive = state.activeSpotlightGame === gameKey;
    return (
      <div
        className="rounded-xl p-3 flex items-center gap-3"
        style={{
          background: isActive ? `${theme.primaryColor}20` : theme.surfaceColor,
          border: `1px solid ${isActive ? theme.accentColor : theme.accentColor + '20'}`,
        }}
      >
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
          style={{
            background: isUnlocked ? theme.primaryColor : theme.surfaceColor,
            color: isUnlocked ? theme.primaryButtonTextColor : theme.textColor,
            border: `1px solid ${theme.accentColor}30`,
          }}
        >
          {isUnlocked ? '✓' : '🔒'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs opacity-50 uppercase">{meta.code}</div>
          <div className="font-semibold text-sm truncate" style={{ fontFamily: theme.fontHeading }}>
            {meta.title}
          </div>
        </div>
        <button
          onClick={() => session.unlockGameManually(gameKey)}
          className="text-xs px-3 py-1.5 rounded-lg font-semibold shrink-0 transition-opacity hover:opacity-80"
          style={{
            background: isUnlocked ? theme.surfaceColor : theme.primaryColor,
            color: isUnlocked ? theme.textColor : theme.primaryButtonTextColor,
            border: `1px solid ${theme.accentColor}40`,
          }}
        >
          {isUnlocked ? (isActive ? 'Activo' : 'Reactivar') : 'Desbloquear'}
        </button>
      </div>
    );
  }

  const sectionTabs: Array<{ key: ControlSection; label: string; icon: string }> = [
    { key: 'sesion', label: 'Sesión', icon: '⚡' },
    { key: 'trivia', label: 'Trivia', icon: '🎯' },
    { key: 'dilemma', label: 'Dilema', icon: '⚖️' },
    { key: 'momentos', label: 'Fotos', icon: '📸' },
    { key: 'secreto', label: 'Secreto', icon: '🔐' },
    { key: 'podio', label: 'Podio', icon: '🏆' },
    { key: 'sim', label: 'Sim', icon: '🚀' },
  ];

  return (
    <div
      className="min-h-screen"
      style={{ background: theme.backgroundColor, color: theme.textColor, fontFamily: theme.fontBody }}
    >
      {/* Header */}
      <div
        className="px-5 pt-5 pb-4"
        style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor ?? theme.primaryColor})` }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-xs tracking-[0.3em] uppercase opacity-80" style={{ color: theme.accentColor }}>
              AUREVIA PLAY — CONTROL
            </div>
            <div className="text-xl font-bold" style={{ fontFamily: theme.fontHeading, color: theme.primaryButtonTextColor }}>
              XV de Isabella
            </div>
          </div>
          <span
            className="text-xs font-semibold px-3 py-1 rounded-full"
            style={{ background: statusColors[state.status] + '30', color: statusColors[state.status], border: `1px solid ${statusColors[state.status]}60` }}
          >
            ● {statusLabels[state.status]}
          </span>
        </div>

        {/* Controles principales */}
        <div className="flex gap-2">
          {state.status === 'idle' && (
            <button
              onClick={() => session.startPlayV2()}
              className="flex-1 py-2 rounded-xl font-semibold text-sm transition hover:opacity-90"
              style={{ background: '#10B981', color: '#fff' }}
            >
              ▶ Iniciar experiencia
            </button>
          )}
          {state.status === 'running' && (
            <button
              onClick={() => session.pausePlayV2()}
              className="flex-1 py-2 rounded-xl font-semibold text-sm"
              style={{ background: '#F59E0B', color: '#000' }}
            >
              ⏸ Pausar
            </button>
          )}
          {state.status === 'paused' && (
            <button
              onClick={() => session.resumePlayV2()}
              className="flex-1 py-2 rounded-xl font-semibold text-sm"
              style={{ background: '#10B981', color: '#fff' }}
            >
              ▶ Reanudar
            </button>
          )}
          <button
            onClick={() => session.triggerHoraLoca()}
            className="px-4 py-2 rounded-xl font-semibold text-sm"
            style={{ background: state.horaLocaActive ? '#6B7280' : '#EC4899', color: '#fff' }}
          >
            {state.horaLocaActive ? '🎊 Hora Loca ON' : '🎊 Hora Loca'}
          </button>
        </div>

        {/* Stats rápidos */}
        <div className="flex gap-3 mt-3">
          {[
            { label: 'Participantes', val: participants.length },
            { label: 'Fotos pendientes', val: pendingPhotos.length },
            { label: 'Juegos activos', val: unlockStatus.unlocked.length },
          ].map((s) => (
            <div key={s.label} className="flex-1 text-center">
              <div className="text-lg font-bold" style={{ color: theme.accentColor }}>{s.val}</div>
              <div className="text-xs opacity-60" style={{ color: theme.primaryButtonTextColor }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs de sección */}
      <div
        className="flex overflow-x-auto px-2 py-2 gap-1 no-scrollbar"
        style={{ background: theme.surfaceColor, borderBottom: `1px solid ${theme.accentColor}20` }}
      >
        {sectionTabs.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setSection(key)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition"
            style={{
              background: section === key ? theme.primaryColor : 'transparent',
              color: section === key ? theme.primaryButtonTextColor : theme.textColor,
              opacity: section === key ? 1 : 0.6,
            }}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {/* Contenido de sección */}
      <div className="px-4 py-4 space-y-4 max-w-2xl mx-auto">

        {/* ── SESIÓN ── */}
        {section === 'sesion' && (
          <>
            {/* Desbloqueo de juegos */}
            <div>
              <div className="text-xs tracking-widest uppercase opacity-60 mb-2">Control de desafíos</div>
              <div className="space-y-2">
                {PLAY_V2_OFFICIAL_ORDER.map((gk) => <GameUnlockCard key={gk} gameKey={gk} />)}
              </div>
            </div>

            {/* Participantes */}
            <div>
              <div className="text-xs tracking-widest uppercase opacity-60 mb-2">
                Participantes ({participants.length})
              </div>
              <div className="space-y-2">
                {participants.map((p, i) => (
                  <div
                    key={p.id}
                    className="rounded-xl px-4 py-3 flex items-center gap-3"
                    style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}15` }}
                  >
                    <div className="text-lg w-8 text-center">{['🥇', '🥈', '🥉'][i] ?? (i + 1)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{p.displayName}</div>
                      <div className="text-xs opacity-50 font-mono">{p.deviceCode} · {p.tableName}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold" style={{ color: theme.accentColor }}>
                        {p.totalPoints.toLocaleString()}
                      </div>
                      <div className="text-xs opacity-50">pts</div>
                    </div>
                  </div>
                ))}
                {participants.length === 0 && (
                  <div className="text-center opacity-40 py-6 text-sm">
                    Sin participantes aún. Comparte /demo/play con los invitados.
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* ── TRIVIA ── */}
        {section === 'trivia' && (
          <div className="space-y-3">
            <div className="text-xs tracking-widest uppercase opacity-60 mb-1">Control de Trivia</div>
            <div className="rounded-xl p-4" style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}20` }}>
              <div className="text-sm font-semibold mb-1">
                Pregunta {state.triviaCursor.questionIndex + 1} / {config.trivia.questions.length}
              </div>
              <div className="text-sm opacity-80 mb-3">
                {config.trivia.questions[state.triviaCursor.questionIndex]?.prompt ?? '—'}
              </div>
              <div className="text-xs opacity-50 mb-3">
                Fase: <strong>{state.triviaCursor.phase}</strong>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => session.setTriviaStep(state.triviaCursor.questionIndex, 'open')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                  style={{ background: '#10B981', color: '#fff' }}
                >
                  ▶ Abrir pregunta
                </button>
                <button
                  onClick={() => session.setTriviaStep(state.triviaCursor.questionIndex, 'reveal')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                  style={{ background: '#6366F1', color: '#fff' }}
                >
                  👁 Revelar
                </button>
                <button
                  onClick={() => {
                    const next = state.triviaCursor.questionIndex + 1;
                    if (next < config.trivia.questions.length) {
                      session.setTriviaStep(next, 'open');
                    } else {
                      session.setTriviaStep(state.triviaCursor.questionIndex, 'finished');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                  style={{ background: theme.primaryColor, color: theme.primaryButtonTextColor }}
                >
                  → Siguiente
                </button>
              </div>
            </div>

            {/* Respuestas en tiempo real */}
            <div className="text-xs tracking-widest uppercase opacity-60 mb-1">Respuestas recibidas</div>
            {participants.map((p) => {
              const ans = p.triviaAnswers.find(
                (a) => a.questionId === config.trivia.questions[state.triviaCursor.questionIndex]?.id,
              );
              return (
                <div
                  key={p.id}
                  className="rounded-lg px-3 py-2 flex justify-between items-center"
                  style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}10` }}
                >
                  <span className="text-sm">{p.displayName}</span>
                  {ans ? (
                    <span style={{ color: ans.isCorrect ? '#10B981' : '#EF4444' }} className="text-xs font-semibold">
                      {ans.isCorrect ? '✓' : '✗'} +{ans.pointsAwarded}pts (racha {ans.streakAfter})
                    </span>
                  ) : (
                    <span className="text-xs opacity-30">Esperando…</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── DILEMA ── */}
        {section === 'dilemma' && (
          <div className="space-y-3">
            <div className="text-xs tracking-widest uppercase opacity-60 mb-1">Control de Dilemas</div>
            <div className="rounded-xl p-4" style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}20` }}>
              <div className="text-sm font-semibold mb-1">
                Dilema {state.dilemmaCursor.dilemmaIndex + 1} / {config.dilemma.items.length}
              </div>
              <div className="text-sm opacity-80 mb-1">
                {config.dilemma.items[state.dilemmaCursor.dilemmaIndex]?.prompt ?? '—'}
              </div>
              <div className="text-xs opacity-50 mb-3">Fase: <strong>{state.dilemmaCursor.phase}</strong></div>
              <div className="flex flex-wrap gap-2">
                {(['voting', 'percentages', 'reveal', 'finished'] as const).map((phase) => (
                  <button
                    key={phase}
                    onClick={() => session.setDilemmaStep(state.dilemmaCursor.dilemmaIndex, phase)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                    style={{
                      background: state.dilemmaCursor.phase === phase ? theme.primaryColor : theme.backgroundColor,
                      color: state.dilemmaCursor.phase === phase ? theme.primaryButtonTextColor : theme.textColor,
                      border: `1px solid ${theme.accentColor}30`,
                    }}
                  >
                    {phase === 'voting' ? '🗳 Votar' : phase === 'percentages' ? '📊 %' : phase === 'reveal' ? '👁 Revelar' : '✓ Fin'}
                  </button>
                ))}
                <button
                  onClick={() => {
                    const next = state.dilemmaCursor.dilemmaIndex + 1;
                    if (next < config.dilemma.items.length) {
                      session.setDilemmaStep(next, 'voting');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                  style={{ background: theme.accentColor, color: '#000' }}
                >
                  → Siguiente dilema
                </button>
              </div>
            </div>

            {/* Conteo de votos */}
            {(() => {
              const item = config.dilemma.items[state.dilemmaCursor.dilemmaIndex];
              if (!item) return null;
              const votes = participants.flatMap((p) =>
                p.dilemmaVotes.filter((v) => v.dilemmaId === item.id),
              );
              const votesA = votes.filter((v) => v.selectedIndex === 0).length;
              const votesB = votes.filter((v) => v.selectedIndex === 1).length;
              const total = votes.length;
              return (
                <div className="rounded-xl p-4" style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}20` }}>
                  <div className="text-xs opacity-60 mb-2">Distribución de votos ({total} total)</div>
                  <div className="flex gap-2 items-center">
                    <span className="text-xs w-24 truncate">{item.optionALabel}</span>
                    <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: theme.backgroundColor }}>
                      <div
                        className="h-full rounded-full"
                        style={{ width: total ? `${(votesA / total) * 100}%` : '0%', background: '#6366F1' }}
                      />
                    </div>
                    <span className="text-xs w-8 text-right">{total ? Math.round((votesA / total) * 100) : 0}%</span>
                  </div>
                  <div className="flex gap-2 items-center mt-1">
                    <span className="text-xs w-24 truncate">{item.optionBLabel}</span>
                    <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: theme.backgroundColor }}>
                      <div
                        className="h-full rounded-full"
                        style={{ width: total ? `${(votesB / total) * 100}%` : '0%', background: '#EC4899' }}
                      />
                    </div>
                    <span className="text-xs w-8 text-right">{total ? Math.round((votesB / total) * 100) : 0}%</span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ── FOTOS / CUATRO MOMENTOS ── */}
        {section === 'momentos' && (
          <div className="space-y-3">
            <div className="text-xs tracking-widest uppercase opacity-60 mb-1">
              Validación de fotos ({pendingPhotos.length} pendientes)
            </div>
            {pendingPhotos.length === 0 && (
              <div className="text-center opacity-40 py-8 text-sm">
                No hay fotos pendientes de validación.
              </div>
            )}
            {pendingPhotos.map((photo, i) => (
              <div
                key={i}
                className="rounded-xl overflow-hidden"
                style={{ border: `1px solid ${theme.accentColor}30` }}
              >
                <img
                  src={photo.dataUrl}
                  alt={`Foto de ${photo.name}`}
                  className="w-full h-40 object-cover"
                />
                <div className="px-3 py-2" style={{ background: theme.surfaceColor }}>
                  <div className="text-sm font-semibold">{photo.name}</div>
                  <div className="text-xs opacity-60 mb-2">Misión: {photo.missionKey}</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => session.validateMomentPhoto(photo.participantId, photo.missionKey as never, 'approved')}
                      className="flex-1 py-1.5 rounded-lg text-xs font-semibold"
                      style={{ background: '#10B981', color: '#fff' }}
                    >
                      ✓ Aprobar
                    </button>
                    <button
                      onClick={() => session.validateMomentPhoto(photo.participantId, photo.missionKey as never, 'rejected')}
                      className="flex-1 py-1.5 rounded-lg text-xs font-semibold"
                      style={{ background: '#EF4444', color: '#fff' }}
                    >
                      ✗ Rechazar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── MENSAJE SECRETO ── */}
        {section === 'secreto' && (
          <div className="space-y-3">
            <div className="text-xs tracking-widest uppercase opacity-60 mb-1">Control del Mensaje Secreto</div>
            <div className="rounded-xl p-4" style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}20` }}>
              <div className="text-sm opacity-70 mb-3">
                Frase: <span className="font-semibold opacity-100">"{config.secretMessage.phrase}"</span>
              </div>
              <div className="text-xs mb-3">Fase actual: <strong>{state.secretMessagePhase}</strong></div>
              <div className="flex flex-wrap gap-2">
                {(['open', 'revealed'] as const).map((phase) => (
                  <button
                    key={phase}
                    onClick={() => session.setSecretMessagePhase(phase)}
                    className="px-4 py-2 rounded-xl text-sm font-semibold"
                    style={{
                      background: state.secretMessagePhase === phase ? theme.primaryColor : theme.backgroundColor,
                      color: state.secretMessagePhase === phase ? theme.primaryButtonTextColor : theme.textColor,
                      border: `1px solid ${theme.accentColor}30`,
                    }}
                  >
                    {phase === 'open' ? '▶ Abrir desafío' : '✨ Revelar mensaje'}
                  </button>
                ))}
              </div>
            </div>
            {/* Intentos */}
            <div className="text-xs tracking-widest uppercase opacity-60 mb-1">Intentos de participantes</div>
            {participants.map((p) => (
              <div
                key={p.id}
                className="rounded-lg px-3 py-2 flex justify-between"
                style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}10` }}
              >
                <span className="text-sm">{p.displayName}</span>
                {p.secretMessageAttempt ? (
                  <span style={{ color: p.secretMessageAttempt.isSolved ? '#10B981' : '#EF4444' }} className="text-xs font-semibold">
                    {p.secretMessageAttempt.isSolved ? '✓ Resuelto' : '✗ Sin resolver'} +{p.secretMessageAttempt.pointsAwarded}pts
                  </span>
                ) : (
                  <span className="text-xs opacity-30">Sin intentar</span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── PODIO ── */}
        {section === 'podio' && (
          <div className="space-y-3">
            <div className="text-xs tracking-widest uppercase opacity-60 mb-1">Secuencia de podio</div>
            <div className="space-y-2">
              {[
                {
                  label: '1. Congelar ranking y evaluar podio',
                  desc: 'Fija la clasificación oficial. Si no hay empates, revela el podio automáticamente.',
                  disabled: !!state.podiumFrozenAtMs,
                  onClick: () => session.evaluateAndPreparePodium(),
                  color: '#6366F1',
                },
                {
                  label: '2. Ejecutar desempate y revelar',
                  desc: 'Desempate criptográfico (Web Crypto). Solo se ejecuta una vez si existe empate.',
                  disabled: !state.podiumFrozenAtMs || !state.activeTiebreakDisplay || state.podiumRevealed,
                  onClick: () => session.executeTiebreakDraw(),
                  color: '#EC4899',
                },
              ].map((step) => (
                <div
                  key={step.label}
                  className="rounded-xl p-4"
                  style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}20`, opacity: step.disabled ? 0.5 : 1 }}
                >
                  <div className="font-semibold text-sm mb-1">{step.label}</div>
                  <div className="text-xs opacity-60 mb-3">{step.desc}</div>
                  <button
                    onClick={step.onClick}
                    disabled={step.disabled}
                    className="px-4 py-2 rounded-xl text-sm font-semibold disabled:cursor-not-allowed"
                    style={{ background: step.color, color: '#fff', opacity: step.disabled ? 0.4 : 1 }}
                  >
                    Ejecutar
                  </button>
                </div>
              ))}
            </div>

            {/* Resumen del podio */}
            {state.podiumFrozenAtMs && (
              <div className="rounded-xl p-4" style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}20` }}>
                <div className="text-xs opacity-60 mb-2">Top 3 (clasificación congelada)</div>
                {participants.slice(0, 3).map((p, i) => (
                  <div key={p.id} className="flex justify-between py-1">
                    <span>{['🥇', '🥈', '🥉'][i]} {p.displayName}</span>
                    <span className="font-bold" style={{ color: theme.accentColor }}>{p.totalPoints.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── SIMULACIÓN ── */}
        {section === 'sim' && (
          <div className="space-y-3">
            <div
              className="rounded-xl px-4 py-3 text-xs"
              style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D' }}
            >
              ⚠️ Controles de simulación únicamente para demo local. No afectan producción.
            </div>

            {/* Velocidad */}
            <div className="rounded-xl p-4" style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}20` }}>
              <div className="text-sm font-semibold mb-2">Velocidad del tiempo virtual</div>
              <div className="text-xs opacity-60 mb-3">1× = real · 150× = 45 min en 18 s</div>
              <input
                type="range"
                min={1}
                max={300}
                value={simSpeed}
                onChange={(e) => setSimSpeed(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs mt-1">
                <span>1×</span>
                <span style={{ color: theme.accentColor }} className="font-bold">{simSpeed}×</span>
                <span>300×</span>
              </div>
              <button
                onClick={() => session.setLocalSpeedMultiplier(simSpeed)}
                className="mt-3 w-full py-2 rounded-xl text-sm font-semibold"
                style={{ background: theme.primaryColor, color: theme.primaryButtonTextColor }}
              >
                Aplicar velocidad {simSpeed}×
              </button>
            </div>

            {/* Saltar minutos */}
            <div className="rounded-xl p-4" style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}20` }}>
              <div className="text-sm font-semibold mb-2">Saltar minutos simulados</div>
              <div className="flex gap-2 mb-3">
                {[15, 45, 90, 135].map((m) => (
                  <button
                    key={m}
                    onClick={() => setSimJump(m)}
                    className="flex-1 py-1.5 rounded-lg text-xs font-semibold"
                    style={{
                      background: simJump === m ? theme.primaryColor : theme.backgroundColor,
                      color: simJump === m ? theme.primaryButtonTextColor : theme.textColor,
                      border: `1px solid ${theme.accentColor}30`,
                    }}
                  >
                    +{m}m
                  </button>
                ))}
              </div>
              <button
                onClick={() => session.jumpSimulatedMinutes(simJump)}
                className="w-full py-2 rounded-xl text-sm font-semibold"
                style={{ background: '#6366F1', color: '#fff' }}
              >
                Saltar +{simJump} minutos
              </button>
            </div>

            {/* Escenario de empate */}
            <div className="rounded-xl p-4" style={{ background: theme.surfaceColor, border: `1px solid ${theme.accentColor}20` }}>
              <div className="text-sm font-semibold mb-1">Escenario de empate</div>
              <div className="text-xs opacity-60 mb-3">Iguala los puntos del top 3 para probar el desempate criptográfico.</div>
              <button
                onClick={() => session.seedTieScenarioDemo()}
                className="w-full py-2 rounded-xl text-sm font-semibold"
                style={{ background: '#EC4899', color: '#fff' }}
              >
                🎲 Generar empate demo
              </button>
            </div>

            {/* Reset */}
            <div className="rounded-xl p-4" style={{ background: '#FEF2F2', border: '1px solid #FCA5A5' }}>
              <div className="text-sm font-semibold mb-1 text-red-700">Reiniciar sesión completa</div>
              <div className="text-xs text-red-600 mb-3">Borra todos los participantes, puntos y el estado de la sesión.</div>
              <button
                onClick={() => session.resetPlayV2()}
                className="w-full py-2 rounded-xl text-sm font-semibold"
                style={{ background: '#EF4444', color: '#fff' }}
              >
                ⚠ Reiniciar todo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

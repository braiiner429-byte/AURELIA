import {
  PLAY_V2_OFFICIAL_ORDER,
  type PlayV2Config,
  type PlayV2EngineState,
  type PlayV2GameKey,
  type PlayV2Participant,
  type PlayV2PodiumEntry,
  type PlayV2TiebreakRecord,
} from './types';

export const TIEBREAK_ANNOUNCEMENT_TEXT =
  '¡Tenemos un empate! Los participantes han completado todos los desafíos y obtenido la misma puntuación. El ganador de esta posición del podio será seleccionado al azar entre los dispositivos empatados, con las mismas oportunidades para todos.';

const STORAGE_KEY_PREFIX = 'aurevia_play_v2_state_';
const MY_PARTICIPANT_PREFIX = 'aurevia_play_v2_participant_';

function storageKey(slug: string): string {
  return `${STORAGE_KEY_PREFIX}${slug}`;
}

function participantSessionKey(slug: string): string {
  return `${MY_PARTICIPANT_PREFIX}${slug}`;
}

export function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const arr = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
  let value = 0;
  do {
    window.crypto.getRandomValues(arr);
    value = arr[0];
  } while (value >= limit);
  return value % maxExclusive;
}

export function formatDeviceCode(num: number): string {
  return `Dispositivo ${String(num).padStart(3, '0')}`;
}

export function tokenizeSecretMessage(phrase: string): Array<{ id: string; word: string }> {
  const words = phrase
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words.map((word, index) => ({
    id: `w-${index}`,
    word,
  }));
}

export function createDeterministicScramble(
  phrase: string,
  saltSeed = 17,
): Array<{ id: string; word: string }> {
  const tokens = tokenizeSecretMessage(phrase);
  if (tokens.length <= 1) return tokens;
  const copy = [...tokens];
  // Desorden determinístico legible distinto del original sin enviar la solución ordenada al cliente
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (i * 7 + saltSeed) % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  const sameOrder = copy.every((t, idx) => t.word === tokens[idx].word);
  if (sameOrder && copy.length >= 2) {
    const first = copy[0];
    copy[0] = copy[copy.length - 1];
    copy[copy.length - 1] = first;
  }
  return copy;
}

export function normalizeSecretWords(words: string[]): string {
  return words
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean)
    .join(' ');
}

export function createInitialPlayV2State(params: {
  eventSlug: string;
  eventTitle: string;
  honorees: string;
  eventDateLabel: string;
}): PlayV2EngineState {
  return {
    eventSlug: params.eventSlug,
    eventTitle: params.eventTitle,
    honorees: params.honorees,
    eventDateLabel: params.eventDateLabel,
    status: 'idle',
    startedAtMs: null,
    pausedAtMs: null,
    totalPausedMs: 0,
    localSpeedMultiplier: 1,
    simulatedBonusElapsedMs: 0,
    manualUnlockedGames: [],
    horaLocaActive: false,
    horaLocaStartedAtMs: null,
    activeSpotlightGame: null,
    triviaCursor: { questionIndex: 0, phase: 'idle', openedAtMs: null },
    dilemmaCursor: { dilemmaIndex: 0, phase: 'idle', openedAtMs: null },
    secretMessagePhase: 'idle',
    secretMessageOpenedAtMs: null,
    podiumFrozenAtMs: null,
    frozenEligibleRankingIds: [],
    tiebreaks: [],
    activeTiebreakDisplay: null,
    podiumRevealed: false,
    participants: {},
    nextDeviceNumber: 14,
    lastAnnouncement: null,
    demoPresetId: 'royal_emerald',
    demoAutoApprovePhotos: true,
    tvOverrideScene: 'auto',
    updatedAtMs: Date.now(),
  };
}

export function loadPlayV2State(defaults: {
  eventSlug: string;
  eventTitle: string;
  honorees: string;
  eventDateLabel: string;
}): PlayV2EngineState {
  try {
    const raw = window.localStorage.getItem(storageKey(defaults.eventSlug));
    if (!raw) return createInitialPlayV2State(defaults);
    const parsed = JSON.parse(raw) as PlayV2EngineState;
    if (!parsed || typeof parsed !== 'object' || !parsed.participants) {
      return createInitialPlayV2State(defaults);
    }
    return {
      ...parsed,
      demoPresetId: parsed.demoPresetId ?? 'royal_emerald',
      demoAutoApprovePhotos: parsed.demoAutoApprovePhotos ?? true,
      tvOverrideScene: parsed.tvOverrideScene ?? 'auto',
    };
  } catch {
    return createInitialPlayV2State(defaults);
  }
}

export function broadcastPlayV2State(state: PlayV2EngineState): void {
  const next = { ...state, updatedAtMs: Date.now() };
  try {
    window.localStorage.setItem(storageKey(next.eventSlug), JSON.stringify(next));
  } catch {
    // Ignore quota limits
  }
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(`aurevia-play-v2-${next.eventSlug}`);
      ch.postMessage(next);
      ch.close();
    } catch {
      // Ignore broadcast channel errors
    }
  }
}

export function getStoredParticipantId(slug: string): string | null {
  try {
    return window.localStorage.getItem(participantSessionKey(slug));
  } catch {
    return null;
  }
}

export function saveStoredParticipantId(slug: string, participantId: string): void {
  try {
    window.localStorage.setItem(participantSessionKey(slug), participantId);
  } catch {
    // Ignore storage issues
  }
}

export function clearStoredParticipantId(slug: string): void {
  try {
    window.localStorage.removeItem(participantSessionKey(slug));
  } catch {
    // Ignore storage issues
  }
}

/**
 * Calcula tiempo efectivo transcurrido desde la activación de Play V2,
 * descontando pausas acumuladas (nunca provoca desbloqueos simultáneos al reanudar).
 */
export function getEffectiveElapsedMs(state: PlayV2EngineState, nowMs = Date.now()): number {
  if (!state.startedAtMs) return 0;
  const referenceNow = state.status === 'paused' && state.pausedAtMs ? state.pausedAtMs : nowMs;
  const rawElapsed = Math.max(0, referenceNow - state.startedAtMs - state.totalPausedMs);
  return rawElapsed * Math.max(1, state.localSpeedMultiplier) + state.simulatedBonusElapsedMs;
}

export function getUnlockedGames(
  state: PlayV2EngineState,
  config: PlayV2Config,
  nowMs = Date.now(),
): {
  unlocked: PlayV2GameKey[];
  nextLocked: { game: PlayV2GameKey; remainingMs: number } | null;
} {
  const order = config.gameOrder?.length === 4 ? config.gameOrder : [...PLAY_V2_OFFICIAL_ORDER];
  if (state.status === 'idle') {
    return { unlocked: [], nextLocked: { game: order[0], remainingMs: 0 } };
  }

  const intervalMs = Math.max(1, config.unlockIntervalMinutes) * 60_000;
  const elapsedMs = getEffectiveElapsedMs(state, nowMs);
  const unlockedSet = new Set<PlayV2GameKey>(state.manualUnlockedGames);

  if (config.autoUnlockEnabled) {
    order.forEach((game, idx) => {
      if (elapsedMs >= idx * intervalMs) {
        unlockedSet.add(game);
      }
    });
  }

  const unlocked = order.filter((g) => unlockedSet.has(g));
  let nextLocked: { game: PlayV2GameKey; remainingMs: number } | null = null;
  for (let idx = 0; idx < order.length; idx++) {
    const g = order[idx];
    if (!unlockedSet.has(g)) {
      const targetMs = idx * intervalMs;
      nextLocked = {
        game: g,
        remainingMs: Math.max(0, targetMs - elapsedMs),
      };
      break;
    }
  }

  return { unlocked, nextLocked };
}

export function recalculateParticipantPoints(p: PlayV2Participant): PlayV2Participant {
  const triviaPts = p.triviaAnswers.reduce((sum, item) => sum + item.pointsAwarded, 0);
  const dilemmaPts = p.dilemmaVotes.reduce((sum, item) => sum + item.pointsAwarded, 0);
  const approvedMoments = Object.values(p.moments).filter(
    (m) => m && m.validationStatus === 'approved',
  );
  const momentsPts =
    approvedMoments.length * 250 + (approvedMoments.length >= 4 ? 500 : 0);
  const secretPts = p.secretMessageAttempt?.pointsAwarded ?? 0;

  return {
    ...p,
    totalPoints: triviaPts + dilemmaPts + momentsPts + secretPts,
  };
}

export function getParticipantGameProgress(
  p: PlayV2Participant,
  config: PlayV2Config,
): {
  triviaDone: boolean;
  dilemmaDone: boolean;
  fourMomentsDone: boolean;
  secretMessageDone: boolean;
  completedCount: number;
  eligibleForPodium: boolean;
} {
  const requiredTrivia = Math.max(1, config.trivia.questions.length);
  const requiredDilemma = Math.max(1, config.dilemma.items.length);
  const approvedMomentsCount = Object.values(p.moments).filter(
    (m) => m && m.validationStatus === 'approved',
  ).length;

  const triviaDone = p.triviaAnswers.length >= requiredTrivia;
  const dilemmaDone = p.dilemmaVotes.length >= requiredDilemma;
  const fourMomentsDone = approvedMomentsCount >= 4;
  const secretMessageDone = Boolean(p.secretMessageAttempt);

  const completedCount = [triviaDone, dilemmaDone, fourMomentsDone, secretMessageDone].filter(
    Boolean,
  ).length;

  return {
    triviaDone,
    dilemmaDone,
    fourMomentsDone,
    secretMessageDone,
    completedCount,
    eligibleForPodium: triviaDone && dilemmaDone && fourMomentsDone && secretMessageDone,
  };
}

export function computeTriviaPointsForAnswer(params: {
  isCorrect: boolean;
  currentStreak: number;
  isFinalQuestion: boolean;
}): { pointsAwarded: number; nextStreak: number } {
  if (!params.isCorrect) {
    return { pointsAwarded: 0, nextStreak: 0 };
  }
  const nextStreak = params.currentStreak + 1;
  const baseByStreak =
    nextStreak === 1
      ? 1000
      : nextStreak === 2
        ? 1100
        : nextStreak === 3
          ? 1200
          : 1300;
  return {
    pointsAwarded: params.isFinalQuestion ? baseByStreak * 2 : baseByStreak,
    nextStreak,
  };
}

export function getEligibleSortedLeaderboard(
  state: PlayV2EngineState,
  config: PlayV2Config,
): PlayV2Participant[] {
  return Object.values(state.participants)
    .filter((p) => getParticipantGameProgress(p, config).eligibleForPodium)
    .sort((a, b) => b.totalPoints - a.totalPoints || a.deviceNumber - b.deviceNumber);
}

export function getGeneralLeaderboard(state: PlayV2EngineState): PlayV2Participant[] {
  return Object.values(state.participants).sort(
    (a, b) => b.totalPoints - a.totalPoints || a.deviceNumber - b.deviceNumber,
  );
}

export function getTableLeaderboard(state: PlayV2EngineState): Array<{
  tableName: string;
  totalPoints: number;
  participantsCount: number;
}> {
  const map = new Map<string, { totalPoints: number; count: number }>();
  Object.values(state.participants).forEach((p) => {
    const key = p.tableName?.trim() || 'Mesa General';
    const prev = map.get(key) ?? { totalPoints: 0, count: 0 };
    map.set(key, {
      totalPoints: prev.totalPoints + p.totalPoints,
      count: prev.count + 1,
    });
  });
  return Array.from(map.entries())
    .map(([tableName, data]) => ({
      tableName,
      totalPoints: data.totalPoints,
      participantsCount: data.count,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints);
}

/**
 * Congela la clasificación antes del podio y detecta/resuelve empates
 * posición por posición (1° -> 2° -> 3°) con aleatoriedad criptográfica.
 */
export function resolvePodiumWithTiebreaks(
  state: PlayV2EngineState,
  config: PlayV2Config,
): {
  nextState: PlayV2EngineState;
  podium: PlayV2PodiumEntry[];
  pendingTiebreak: {
    rank: 1 | 2 | 3;
    tiedPoints: number;
    candidateIds: string[];
  } | null;
} {
  const eligible = getEligibleSortedLeaderboard(state, config);
  const maxPrizes = config.podiumPrizesCount ?? 3;
  const availablePrizes = config.prizes;

  const frozenIds =
    state.frozenEligibleRankingIds.length > 0
      ? state.frozenEligibleRankingIds
      : eligible.map((p) => p.id);

  const takenIds = new Set<string>();
  const tiebreaksByRank = new Map<number, PlayV2TiebreakRecord>();
  state.tiebreaks.forEach((tb) => tiebreaksByRank.set(tb.rank, tb));

  const podium: PlayV2PodiumEntry[] = [];
  let pendingTiebreak: {
    rank: 1 | 2 | 3;
    tiedPoints: number;
    candidateIds: string[];
  } | null = null;

  for (let r = 1; r <= maxPrizes; r++) {
    const rank = r as 1 | 2 | 3;
    const remaining = frozenIds
      .map((id) => state.participants[id])
      .filter((p): p is PlayV2Participant => Boolean(p) && !takenIds.has(p.id))
      .sort((a, b) => b.totalPoints - a.totalPoints || a.deviceNumber - b.deviceNumber);

    if (remaining.length === 0) break;

    const topScore = remaining[0].totalPoints;
    const tiedAtTop = remaining.filter((p) => p.totalPoints === topScore);
    const prizeTitle =
      availablePrizes.find((pr) => pr.rank === rank)?.prizeTitle || `Premio ${rank}° Lugar`;

    if (tiedAtTop.length === 1) {
      const winner = tiedAtTop[0];
      takenIds.add(winner.id);
      podium.push({ rank, participant: winner, prizeTitle, wonByTiebreak: false });
      continue;
    }

    const existingTiebreak = tiebreaksByRank.get(rank);
    if (existingTiebreak && state.participants[existingTiebreak.winnerId]) {
      const winner = state.participants[existingTiebreak.winnerId];
      takenIds.add(winner.id);
      podium.push({ rank, participant: winner, prizeTitle, wonByTiebreak: true });
      continue;
    }

    pendingTiebreak = {
      rank,
      tiedPoints: topScore,
      candidateIds: tiedAtTop.map((p) => p.id),
    };
    break;
  }

  return {
    nextState: {
      ...state,
      podiumFrozenAtMs: state.podiumFrozenAtMs ?? Date.now(),
      frozenEligibleRankingIds: frozenIds,
    },
    podium,
    pendingTiebreak,
  };
}

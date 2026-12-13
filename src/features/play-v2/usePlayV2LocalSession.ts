import { useCallback, useEffect, useMemo, useState } from 'react';
import type { StylePresetId } from '@/lib/stylePresets';
import {
  broadcastPlayV2State,
  clearStoredParticipantId,
  computeTriviaPointsForAnswer,
  createInitialPlayV2State,
  cryptoRandomInt,
  formatDeviceCode,
  getEffectiveElapsedMs,
  getEligibleSortedLeaderboard,
  getGeneralLeaderboard,
  getParticipantGameProgress,
  getStoredParticipantId,
  getTableLeaderboard,
  getUnlockedGames,
  loadPlayV2State,
  normalizeSecretWords,
  recalculateParticipantPoints,
  resolvePodiumWithTiebreaks,
  saveStoredParticipantId,
} from './playV2LocalEngine';
import type {
  PlayV2Config,
  PlayV2EngineState,
  PlayV2GameKey,
  PlayV2MissionKey,
  PlayV2Participant,
} from './types';
import { PLAY_V2_DEMO_PROFILES, PLAY_V2_GAME_META, PLAY_V2_OFFICIAL_ORDER } from './types';
import { validatePlayV2Configuration } from './playV2Validator';
import {
  clearLanSessionState,
  pullSessionStateFromLan,
  pushSessionStateToLan,
} from './lanSyncClient';

export function usePlayV2LocalSession(params: {
  slug: string;
  eventTitle: string;
  honorees: string;
  eventDateLabel: string;
  config: PlayV2Config;
  pausedPolling?: boolean;
  inMemory?: boolean;
}) {
  const { slug, eventTitle, honorees, eventDateLabel, config, pausedPolling = false, inMemory = false } = params;

  const [state, setState] = useState<PlayV2EngineState>(() => {
    const defaults = { eventSlug: slug, eventTitle, honorees, eventDateLabel };
    return inMemory ? createInitialPlayV2State(defaults) : loadPlayV2State(defaults);
  });
  const [myParticipantId, setMyParticipantId] = useState<string | null>(() =>
    inMemory ? null : getStoredParticipantId(slug),
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Sincronización en tiempo real entre pestañas (Invitado / Control / TV 16:9) — suspendida si Play está deshabilitado
  useEffect(() => {
    if (inMemory) return;
    setState(loadPlayV2State({ eventSlug: slug, eventTitle, honorees, eventDateLabel }));
    setMyParticipantId(getStoredParticipantId(slug));
    if (pausedPolling) return;

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(`aurevia-play-v2-${slug}`);
      channel.onmessage = (ev) => {
        if (ev.data && typeof ev.data === 'object') {
          setState(ev.data as PlayV2EngineState);
        }
      };
    }

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === `aurevia_play_v2_state_${slug}` && ev.newValue) {
        try {
          setState(JSON.parse(ev.newValue) as PlayV2EngineState);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);

    // Sincronización entre dispositivos físicos en la misma red local (PC <-> iPad / Celular)
    let lanTimer: number | null = null;
    if (import.meta.env.DEV) {
      const pullLan = async () => {
        const remote = await pullSessionStateFromLan(slug);
        if (!remote) return;
        setState((prev) => {
          if (remote.updatedAtMs > prev.updatedAtMs) {
            broadcastPlayV2State(remote);
            return remote;
          }
          return prev;
        });
      };
      void pullLan();
      lanTimer = window.setInterval(() => void pullLan(), 1100);
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      channel?.close();
      if (lanTimer !== null) window.clearInterval(lanTimer);
    };
  }, [slug, eventTitle, honorees, eventDateLabel, pausedPolling, inMemory]);

  // Reloj visual local cada 1s únicamente cuando Aurevia Play está activo (sin temporizadores innecesarios cuando está deshabilitado)
  useEffect(() => {
    if (pausedPolling) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [pausedPolling]);

  const commit = useCallback((updater: (prev: PlayV2EngineState) => PlayV2EngineState) => {
    setState((prev) => {
      const next = { ...updater(prev), updatedAtMs: Date.now() };
      if (!inMemory) {
        broadcastPlayV2State(next);
        void pushSessionStateToLan(next.eventSlug, next);
      }
      return next;
    });
  }, [inMemory]);

  const effectiveElapsedMs = useMemo(
    () => getEffectiveElapsedMs(state, nowMs),
    [state, nowMs],
  );

  const unlockStatus = useMemo(
    () => getUnlockedGames(state, config, nowMs),
    [state, config, nowMs],
  );

  const myParticipant: PlayV2Participant | null = useMemo(() => {
    if (!myParticipantId) return null;
    return state.participants[myParticipantId] ?? null;
  }, [myParticipantId, state.participants]);

  const registerParticipant = useCallback(
    (displayName: string, tableName?: string) => {
      const cleanName = displayName.trim();
      if (cleanName.length < 2) {
        throw new Error('Ingresa tu nombre para identificarte en el evento.');
      }

      const existingId = inMemory ? myParticipantId : getStoredParticipantId(slug);
      if (existingId && state.participants[existingId]) {
        commit((prev) => {
          const existing = prev.participants[existingId];
          if (!existing) return prev;
          return {
            ...prev,
            participants: {
              ...prev.participants,
              [existingId]: {
                ...existing,
                displayName: cleanName,
                tableName: tableName?.trim() || existing.tableName,
              },
            },
          };
        });
        setMyParticipantId(existingId);
        return state.participants[existingId];
      }

      const newId = `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      let created: PlayV2Participant | null = null;
      commit((prev) => {
        const deviceNumber = prev.nextDeviceNumber;
        const participant: PlayV2Participant = {
          id: newId,
          deviceNumber,
          deviceCode: formatDeviceCode(deviceNumber),
          displayName: cleanName,
          tableName: tableName?.trim() || 'Mesa General',
          joinedAtMs: Date.now(),
          triviaAnswers: [],
          triviaStreak: 0,
          dilemmaVotes: [],
          moments: {},
          secretMessageAttempt: null,
          totalPoints: 0,
        };
        created = participant;
        return {
          ...prev,
          nextDeviceNumber: deviceNumber + 1,
          participants: {
            ...prev.participants,
            [newId]: participant,
          },
        };
      });
      if (!inMemory) saveStoredParticipantId(slug, newId);
      setMyParticipantId(newId);
      return created;
    },
    [slug, commit, state.participants, inMemory, myParticipantId],
  );

  // ── CONTROLES DEL ORGANIZADOR (PLAY CONTROL) ────────────────────────────────
  const startPlayV2 = useCallback((): { ok: boolean; error?: string } => {
    const report = validatePlayV2Configuration(config, state, slug);
    if (report.criticalErrorsCount > 0) {
      const firstIssue =
        report.issues.find((i) => i.severity === 'error')?.message ??
        'Completa las preguntas y respuestas oficiales antes de iniciar.';
      commit((prev) => ({
        ...prev,
        lastAnnouncement: `Inicio bloqueado: ${firstIssue}`,
      }));
      return { ok: false, error: firstIssue };
    }

    const firstGame = config.gameOrder?.[0] ?? PLAY_V2_OFFICIAL_ORDER[0];
    commit((prev) => ({
      ...prev,
      status: 'running',
      startedAtMs: prev.startedAtMs ?? Date.now(),
      pausedAtMs: null,
      manualUnlockedGames: Array.from(new Set([...prev.manualUnlockedGames, firstGame])),
      activeSpotlightGame: firstGame,
      triviaCursor:
        prev.triviaCursor.phase === 'idle'
          ? { questionIndex: 0, phase: 'open', openedAtMs: Date.now() }
          : prev.triviaCursor,
      lastAnnouncement: `¡Aurevia Play activado! Primer desafío: ${PLAY_V2_GAME_META[firstGame].title}`,
    }));
    return { ok: true };
  }, [commit, config, state, slug]);

  const pausePlayV2 = useCallback(() => {
    commit((prev) => {
      if (prev.status !== 'running') return prev;
      return {
        ...prev,
        status: 'paused',
        pausedAtMs: Date.now(),
        lastAnnouncement: 'Experiencia pausada por protocolo o cena.',
      };
    });
  }, [commit]);

  const resumePlayV2 = useCallback(() => {
    commit((prev) => {
      if (prev.status !== 'paused' || !prev.pausedAtMs) return prev;
      const pauseDelta = Math.max(0, Date.now() - prev.pausedAtMs);
      return {
        ...prev,
        status: 'running',
        pausedAtMs: null,
        totalPausedMs: prev.totalPausedMs + pauseDelta,
        lastAnnouncement: '¡Aurevia Play reanudado! Sin desbloqueos accidentales.',
      };
    });
  }, [commit]);

  const closeSessionSafely = useCallback(() => {
    commit((prev) => ({
      ...prev,
      status: 'closed',
      pausedAtMs: null,
      activeSpotlightGame: null,
      lastAnnouncement: 'Sesión cerrada de forma segura por el administrador del evento.',
    }));
  }, [commit]);

  const unlockGameManually = useCallback(
    (gameKey: PlayV2GameKey): { ok: boolean; error?: string } => {
      if (state.status === 'idle') {
        const report = validatePlayV2Configuration(config, state, slug);
        if (report.criticalErrorsCount > 0) {
          const firstIssue =
            report.issues.find((i) => i.severity === 'error')?.message ??
            'Completa las configuraciones críticas antes de emitir.';
          commit((prev) => ({
            ...prev,
            lastAnnouncement: `Emisión bloqueada: ${firstIssue}`,
          }));
          return { ok: false, error: firstIssue };
        }
      }
      commit((prev) => {
        const nextManual = Array.from(new Set([...prev.manualUnlockedGames, gameKey]));
        return {
          ...prev,
          status: prev.status === 'idle' ? 'running' : prev.status,
          startedAtMs: prev.startedAtMs ?? Date.now(),
          manualUnlockedGames: nextManual,
          activeSpotlightGame: gameKey,
          triviaCursor:
            gameKey === 'trivia' && prev.triviaCursor.phase === 'idle'
              ? { questionIndex: 0, phase: 'open', openedAtMs: Date.now() }
              : prev.triviaCursor,
          dilemmaCursor:
            gameKey === 'dilemma' && prev.dilemmaCursor.phase === 'idle'
              ? { dilemmaIndex: 0, phase: 'voting', openedAtMs: Date.now() }
              : prev.dilemmaCursor,
          secretMessagePhase:
            gameKey === 'secret_message' && prev.secretMessagePhase === 'idle'
              ? 'open'
              : prev.secretMessagePhase,
          secretMessageOpenedAtMs:
            gameKey === 'secret_message' && !prev.secretMessageOpenedAtMs
              ? Date.now()
              : prev.secretMessageOpenedAtMs,
          lastAnnouncement: `¡Nuevo desafío desbloqueado: ${PLAY_V2_GAME_META[gameKey].title}!`,
        };
      });
      return { ok: true };
    },
    [commit, config, state, slug],
  );

  const triggerHoraLoca = useCallback(() => {
    commit((prev) => ({
      ...prev,
      horaLocaActive: true,
      horaLocaStartedAtMs: prev.horaLocaStartedAtMs ?? Date.now(),
      manualUnlockedGames: Array.from(new Set([...prev.manualUnlockedGames, 'four_moments'])),
      activeSpotlightGame: 'four_moments',
      lastAnnouncement:
        '¡HORA LOCA ENCENDIDA! Se ha desbloqueado la 4.ª fotografía sorpresa en Cuatro Momentos.',
    }));
  }, [commit]);

  // ── JUEGO 01: ¿CUÁNTO ME CONOCES? (TRIVIA) ─────────────────────────────────
  const setTriviaStep = useCallback(
    (nextIndex: number, nextPhase: 'open' | 'reveal' | 'finished') => {
      commit((prev) => ({
        ...prev,
        activeSpotlightGame: 'trivia',
        triviaCursor: {
          questionIndex: Math.max(0, Math.min(config.trivia.questions.length - 1, nextIndex)),
          phase: nextPhase,
          openedAtMs: nextPhase === 'open' ? Date.now() : prev.triviaCursor.openedAtMs,
        },
      }));
    },
    [commit, config.trivia.questions.length],
  );

  const submitTriviaAnswer = useCallback(
    (participantId: string, questionId: string, selectedIndex: 0 | 1 | 2 | 3) => {
      const qIdx = config.trivia.questions.findIndex((q) => q.id === questionId);
      if (qIdx < 0) return;
      const question = config.trivia.questions[qIdx];
      const isFinalQuestion = qIdx === config.trivia.questions.length - 1;
      const isCorrect = question.correctIndex === selectedIndex;

      commit((prev) => {
        const participant = prev.participants[participantId];
        if (!participant) return prev;
        // Idempotencia estricta: no duplicar respuestas ni puntos por recargas/reintentos
        if (participant.triviaAnswers.some((a) => a.questionId === questionId)) {
          return prev;
        }
        const { pointsAwarded, nextStreak } = computeTriviaPointsForAnswer({
          isCorrect,
          currentStreak: participant.triviaStreak,
          isFinalQuestion,
        });
        const updatedParticipant = recalculateParticipantPoints({
          ...participant,
          triviaStreak: nextStreak,
          triviaAnswers: [
            ...participant.triviaAnswers,
            {
              questionId,
              selectedIndex,
              isCorrect,
              streakAfter: nextStreak,
              pointsAwarded,
              answeredAtMs: Date.now(),
            },
          ],
        });
        return {
          ...prev,
          participants: {
            ...prev.participants,
            [participantId]: updatedParticipant,
          },
        };
      });
    },
    [commit, config.trivia.questions],
  );

  // ── JUEGO 02: EL GRAN DILEMA ────────────────────────────────────────────────
  const setDilemmaStep = useCallback(
    (nextIndex: number, nextPhase: 'voting' | 'percentages' | 'reveal' | 'finished') => {
      commit((prev) => ({
        ...prev,
        activeSpotlightGame: 'dilemma',
        dilemmaCursor: {
          dilemmaIndex: Math.max(0, Math.min(config.dilemma.items.length - 1, nextIndex)),
          phase: nextPhase,
          openedAtMs: nextPhase === 'voting' ? Date.now() : prev.dilemmaCursor.openedAtMs,
        },
      }));
    },
    [commit, config.dilemma.items.length],
  );

  const submitDilemmaVote = useCallback(
    (participantId: string, dilemmaId: string, selectedIndex: 0 | 1) => {
      const item = config.dilemma.items.find((d) => d.id === dilemmaId);
      if (!item) return;
      const isCorrect = item.officialIndex === selectedIndex;
      const pointsAwarded = isCorrect ? 500 : 0;

      commit((prev) => {
        const participant = prev.participants[participantId];
        if (!participant) return prev;
        if (participant.dilemmaVotes.some((v) => v.dilemmaId === dilemmaId)) {
          return prev;
        }
        const updated = recalculateParticipantPoints({
          ...participant,
          dilemmaVotes: [
            ...participant.dilemmaVotes,
            {
              dilemmaId,
              selectedIndex,
              isCorrect,
              pointsAwarded,
              votedAtMs: Date.now(),
            },
          ],
        });
        return {
          ...prev,
          participants: {
            ...prev.participants,
            [participantId]: updated,
          },
        };
      });
    },
    [commit, config.dilemma.items],
  );

  // ── JUEGO 03: CUATRO MOMENTOS ───────────────────────────────────────────────
  const submitMomentPhoto = useCallback(
    (
      participantId: string,
      missionKey: PlayV2MissionKey,
      previewDataUrl: string,
      frameName: string,
      autoApproveInDemo = false,
    ) => {
      commit((prev) => {
        const participant = prev.participants[participantId];
        if (!participant) return prev;
        const updated = recalculateParticipantPoints({
          ...participant,
          moments: {
            ...participant.moments,
            [missionKey]: {
              missionKey,
              previewDataUrl,
              frameName,
              validationStatus: autoApproveInDemo ? 'approved' : 'pending',
              uploadedAtMs: Date.now(),
              validatedAtMs: autoApproveInDemo ? Date.now() : undefined,
            },
          },
        });
        return {
          ...prev,
          participants: {
            ...prev.participants,
            [participantId]: updated,
          },
        };
      });
    },
    [commit],
  );

  const validateMomentPhoto = useCallback(
    (participantId: string, missionKey: PlayV2MissionKey, status: 'approved' | 'rejected') => {
      commit((prev) => {
        const participant = prev.participants[participantId];
        const existing = participant?.moments[missionKey];
        if (!participant || !existing) return prev;
        const updated = recalculateParticipantPoints({
          ...participant,
          moments: {
            ...participant.moments,
            [missionKey]: {
              ...existing,
              validationStatus: status,
              validatedAtMs: Date.now(),
            },
          },
        });
        return {
          ...prev,
          participants: {
            ...prev.participants,
            [participantId]: updated,
          },
        };
      });
    },
    [commit],
  );

  // ── JUEGO 04: EL MENSAJE SECRETO ────────────────────────────────────────────
  const setSecretMessagePhase = useCallback(
    (phase: 'open' | 'revealed') => {
      commit((prev) => ({
        ...prev,
        activeSpotlightGame: 'secret_message',
        secretMessagePhase: phase,
        secretMessageOpenedAtMs:
          phase === 'open' ? prev.secretMessageOpenedAtMs ?? Date.now() : prev.secretMessageOpenedAtMs,
        lastAnnouncement:
          phase === 'revealed'
            ? '¡El Mensaje Secreto ha sido revelado para todos los invitados!'
            : prev.lastAnnouncement,
      }));
    },
    [commit],
  );

  const submitSecretMessageAttempt = useCallback(
    (participantId: string, submittedWords: string[]): { solved: boolean } => {
      const targetNorm = normalizeSecretWords(config.secretMessage.phrase.split(/\s+/));
      const attemptNorm = normalizeSecretWords(submittedWords);
      const solved = attemptNorm === targetNorm && targetNorm.length > 0;

      commit((prev) => {
        const participant = prev.participants[participantId];
        if (!participant) return prev;
        // Si ya resolvió correctamente, conservar sus 1.000 pts sin duplicar
        if (participant.secretMessageAttempt?.isSolved) return prev;
        const updated = recalculateParticipantPoints({
          ...participant,
          secretMessageAttempt: {
            submittedWords,
            isSolved: solved,
            pointsAwarded: solved ? 1000 : 0,
            submittedAtMs: Date.now(),
          },
        });
        return {
          ...prev,
          participants: {
            ...prev.participants,
            [participantId]: updated,
          },
        };
      });

      return { solved };
    },
    [commit, config.secretMessage.phrase],
  );

  // ── GRAN FINAL: CONGELAR RANKING, DESEMPATE CRIPTOGRÁFICO Y PODIO ───────────
  const evaluateAndPreparePodium = useCallback(() => {
    commit((prev) => {
      const evaluated = resolvePodiumWithTiebreaks(prev, config);
      if (evaluated.pendingTiebreak) {
        const tb = evaluated.pendingTiebreak;
        return {
          ...evaluated.nextState,
          status: 'closed',
          activeTiebreakDisplay: {
            rank: tb.rank,
            tiedPoints: tb.tiedPoints,
            candidateIds: tb.candidateIds,
            winnerId: tb.candidateIds[0],
            step: 'announced',
          },
          podiumRevealed: false,
          lastAnnouncement: `¡Empate detectado en el ${tb.rank}° puesto con ${tb.tiedPoints.toLocaleString('es-CO')} pts!`,
        };
      }
      return {
        ...evaluated.nextState,
        status: 'closed',
        activeTiebreakDisplay: null,
        podiumRevealed: true,
        lastAnnouncement: '¡Podio Aurevia oficial listo para revelación!',
      };
    });
  }, [commit, config]);

  const executeTiebreakDraw = useCallback(() => {
    commit((prev) => {
      const { nextState, pendingTiebreak } = resolvePodiumWithTiebreaks(prev, config);
      if (!pendingTiebreak) {
        return { ...nextState, podiumRevealed: true, activeTiebreakDisplay: null };
      }
      // Si ya existe registro para este puesto, nunca repetir sorteo
      const alreadyExists = nextState.tiebreaks.find((t) => t.rank === pendingTiebreak.rank);
      if (alreadyExists) return nextState;

      const idx = cryptoRandomInt(pendingTiebreak.candidateIds.length);
      const winnerId = pendingTiebreak.candidateIds[idx];
      const winner = nextState.participants[winnerId];

      const updatedTiebreaks = [
        ...nextState.tiebreaks,
        {
          rank: pendingTiebreak.rank,
          tiedPoints: pendingTiebreak.tiedPoints,
          candidateIds: pendingTiebreak.candidateIds,
          winnerId,
          resolvedAtMs: Date.now(),
        },
      ];

      const afterState: PlayV2EngineState = {
        ...nextState,
        tiebreaks: updatedTiebreaks,
        activeTiebreakDisplay: {
          rank: pendingTiebreak.rank,
          tiedPoints: pendingTiebreak.tiedPoints,
          candidateIds: pendingTiebreak.candidateIds,
          winnerId,
          step: 'resolved',
        },
        lastAnnouncement: `Desempate ${pendingTiebreak.rank}° puesto resuelto: ¡${winner?.displayName} (${winner?.deviceCode})!`,
      };

      const checkNext = resolvePodiumWithTiebreaks(afterState, config);
      return {
        ...checkNext.nextState,
        podiumRevealed: checkNext.pendingTiebreak === null,
      };
    });
  }, [commit, config]);

  // ── CONTROLES EXCLUSIVOS DE SIMULACIÓN LOCAL ────────────────────────────────
  const setLocalSpeedMultiplier = useCallback(
    (multiplier: number) => {
      commit((prev) => ({
        ...prev,
        localSpeedMultiplier: multiplier,
      }));
    },
    [commit],
  );

  const jumpSimulatedMinutes = useCallback(
    (minutes: number) => {
      commit((prev) => ({
        ...prev,
        status: prev.status === 'idle' ? 'running' : prev.status,
        startedAtMs: prev.startedAtMs ?? Date.now(),
        simulatedBonusElapsedMs: prev.simulatedBonusElapsedMs + minutes * 60_000,
      }));
    },
    [commit],
  );

  const setDemoPreset = useCallback(
    (presetId: StylePresetId) => {
      const profile = PLAY_V2_DEMO_PROFILES[presetId];
      commit((prev) => ({
        ...prev,
        demoPresetId: presetId,
        eventTitle: profile ? profile.eventTitle : prev.eventTitle,
        honorees: profile ? profile.honorees : prev.honorees,
        eventDateLabel: profile ? profile.eventDateLabel : prev.eventDateLabel,
      }));
    },
    [commit],
  );

  const setDemoAutoApprovePhotos = useCallback(
    (enabled: boolean) => {
      commit((prev) => ({
        ...prev,
        demoAutoApprovePhotos: enabled,
      }));
    },
    [commit],
  );

  const setTvOverrideScene = useCallback(
    (scene: 'auto' | 'welcome' | 'leaderboard' | 'podium') => {
      commit((prev) => ({
        ...prev,
        tvOverrideScene: scene,
      }));
    },
    [commit],
  );

  const logoutParticipant = useCallback(() => {
    if (!inMemory) clearStoredParticipantId(slug);
    setMyParticipantId(null);
  }, [slug, inMemory]);

  const seedTieScenarioDemo = useCallback(
    (samplePhotoUrl = '/images/demo/xv-glam-portrait.jpg') => {
      commit((prev) => {
        const nextParticipants = { ...prev.participants };
        const triviaAll = (ptsPerLast?: boolean) =>
          config.trivia.questions.map((q, i) => ({
            questionId: q.id,
            selectedIndex: q.correctIndex,
            isCorrect: true,
            streakAfter: i + 1,
            pointsAwarded: i === config.trivia.questions.length - 1 && !ptsPerLast ? 0 : 1000,
            answeredAtMs: Date.now(),
          }));
        const dilemmasAll = config.dilemma.items.map((d) => ({
          dilemmaId: d.id,
          selectedIndex: d.officialIndex,
          isCorrect: true,
          pointsAwarded: 500,
          votedAtMs: Date.now(),
        }));
        const allMoments = {
          protagonist: {
            missionKey: 'protagonist' as const,
            previewDataUrl: samplePhotoUrl,
            frameName: 'Signature Portrait',
            validationStatus: 'approved' as const,
            uploadedAtMs: Date.now(),
            validatedAtMs: Date.now(),
          },
          my_people: {
            missionKey: 'my_people' as const,
            previewDataUrl: '/images/demo/xv-glam-gala.jpg',
            frameName: 'Signature Gala',
            validationStatus: 'approved' as const,
            uploadedAtMs: Date.now(),
            validatedAtMs: Date.now(),
          },
          new_connection: {
            missionKey: 'new_connection' as const,
            previewDataUrl: '/images/editorial/hero-celebration.jpg',
            frameName: 'Signature Celebration',
            validationStatus: 'approved' as const,
            uploadedAtMs: Date.now(),
            validatedAtMs: Date.now(),
          },
          hora_loca: {
            missionKey: 'hora_loca' as const,
            previewDataUrl: '/images/demo/xv-glam-closing.jpg',
            frameName: 'Hora Loca',
            validationStatus: 'approved' as const,
            uploadedAtMs: Date.now(),
            validatedAtMs: Date.now(),
          },
        };

        const simSpecs = [
          { id: 'sim-015', num: 15, name: 'Camila Mendoza', table: 'Mesa 2 · Esmeralda' },
          { id: 'sim-016', num: 16, name: 'Andrés Vallejo', table: 'Mesa 4 · Orquídea' },
          { id: 'sim-017', num: 17, name: 'Sofía Pardo', table: 'Mesa 1 · Familia' },
        ];

        simSpecs.forEach((s, idx) => {
          const p: PlayV2Participant = recalculateParticipantPoints({
            id: s.id,
            deviceNumber: s.num,
            deviceCode: formatDeviceCode(s.num),
            displayName: s.name,
            tableName: s.table,
            joinedAtMs: Date.now(),
            triviaAnswers: triviaAll(idx < 2), // Dos primeros empatan exactamente en puntuación; 3.º queda ligeramente abajo
            triviaStreak: config.trivia.questions.length,
            dilemmaVotes: dilemmasAll,
            moments: allMoments,
            secretMessageAttempt: {
              submittedWords: config.secretMessage.phrase.split(/\s+/),
              isSolved: true,
              pointsAwarded: 1000,
              submittedAtMs: Date.now(),
            },
            totalPoints: 0,
          });
          nextParticipants[s.id] = p;
        });

        const tiedPts = nextParticipants['sim-015']?.totalPoints ?? 0;

        return {
          ...prev,
          status: 'closed',
          startedAtMs: prev.startedAtMs ?? Date.now(),
          podiumFrozenAtMs: Date.now(),
          podiumRevealed: false,
          tvOverrideScene: 'auto',
          tiebreaks: [],
          activeTiebreakDisplay: {
            rank: 1,
            tiedPoints: tiedPts,
            candidateIds: ['sim-015', 'sim-016'],
            winnerId: '',
            step: 'spotlight',
          },
          manualUnlockedGames: [...PLAY_V2_OFFICIAL_ORDER],
          horaLocaActive: true,
          horaLocaStartedAtMs: prev.horaLocaStartedAtMs ?? Date.now(),
          nextDeviceNumber: Math.max(prev.nextDeviceNumber, 18),
          participants: nextParticipants,
          lastAnnouncement:
            'Escenario de prueba cargado: Dispositivo 015 y Dispositivo 016 empatados exactamente en el 1° lugar.',
        };
      });
    },
    [commit, config],
  );

  const resetPlayV2 = useCallback(() => {
    const fresh = createInitialPlayV2State({
      eventSlug: slug,
      eventTitle,
      honorees,
      eventDateLabel,
    });
    if (!inMemory) {
      broadcastPlayV2State(fresh);
      void clearLanSessionState(slug);
    }
    setState(fresh);
  }, [slug, eventTitle, honorees, eventDateLabel, inMemory]);

  const simulateLabParticipants = useCallback(
    (opts: {
      count: 5 | 10 | 20;
      tieMode: 'none' | 'tie_1st' | 'tie_2nd' | 'tie_3rd';
    }) => {
      const names = [
        'Camila Mendoza',
        'Andrés Vallejo',
        'Sofía Pardo',
        'Mateo Restrepo',
        'Lucía Ramírez',
        'Daniel Ospina',
        'Valentina Cruz',
        'Sebastián Ríos',
        'Isabella Giraldo',
        'Tomás Salazar',
        'Juliana Herrera',
        'Nicolás Castro',
        'Gabriela Ortiz',
        'Felipe Morales',
        'Laura Navarro',
        'Santiago Vélez',
        'Paula Gómez',
        'Emilio Zapata',
        'María Fernanda Mejía',
        'Esteban Cárdenas',
      ];
      const tables = [
        'Mesa 1 · Familia',
        'Mesa 2 · Esmeralda',
        'Mesa 3 · Marfil',
        'Mesa 4 · Orquídea',
        'Mesa 5 · Honor',
      ];

      commit((prev) => {
        // Conservar participantes reales de dispositivos físicos (no sim-lab-*)
        const nextParticipants: Record<string, PlayV2Participant> = {};
        Object.values(prev.participants).forEach((p) => {
          if (!p.id.startsWith('sim-lab-') && !p.id.startsWith('sim-0')) {
            nextParticipants[p.id] = p;
          }
        });

        const buildAllMoments = (approvedCount: number) => {
          const keys: PlayV2MissionKey[] = [
            'protagonist',
            'my_people',
            'new_connection',
            'hora_loca',
          ];
          const sampleUrls = [
            '/images/editorial/demo-wedding-cover.jpg',
            '/images/editorial/hero-celebration.jpg',
            '/images/demo/xv-glam-gala.jpg',
            '/images/demo/xv-glam-closing.jpg',
          ];
          const moments: PlayV2Participant['moments'] = {};
          keys.slice(0, approvedCount).forEach((mk, idx) => {
            moments[mk] = {
              missionKey: mk,
              previewDataUrl: sampleUrls[idx],
              frameName: 'Romantic Ivory',
              validationStatus: 'approved',
              uploadedAtMs: Date.now(),
              validatedAtMs: Date.now(),
            };
          });
          return moments;
        };

        const totalQ = config.trivia.questions.length;
        const buildTriviaProfile = (correctCount: number, streakBrokenAt?: number) => {
          let streak = 0;
          return config.trivia.questions.slice(0, totalQ).map((q, qi) => {
            const shouldWin = qi < correctCount && qi !== streakBrokenAt;
            const selectedIndex: 0 | 1 | 2 | 3 = shouldWin
              ? q.correctIndex
              : (((q.correctIndex + 1) % 4) as 0 | 1 | 2 | 3);
            const { pointsAwarded, nextStreak } = computeTriviaPointsForAnswer({
              isCorrect: shouldWin,
              currentStreak: streak,
              isFinalQuestion: qi === totalQ - 1,
            });
            streak = nextStreak;
            return {
              questionId: q.id,
              selectedIndex,
              isCorrect: shouldWin,
              streakAfter: nextStreak,
              pointsAwarded,
              answeredAtMs: Date.now(),
            };
          });
        };

        const buildDilemmaProfile = (correctCount: number) =>
          config.dilemma.items.map((d, di) => {
            const ok = di < correctCount;
            return {
              dilemmaId: d.id,
              selectedIndex: ok ? d.officialIndex : ((d.officialIndex === 0 ? 1 : 0) as 0 | 1),
              isCorrect: ok,
              pointsAwarded: ok ? 500 : 0,
              votedAtMs: Date.now(),
            };
          });

        for (let i = 0; i < opts.count; i++) {
          const num = 101 + i;
          const id = `sim-lab-${num}`;
          // Primeros 60%+ elegibles (4/4 juegos), resto incompletos / no elegibles
          const isEligible = i < Math.max(4, Math.ceil(opts.count * 0.65));
          let correctTrivia = Math.max(1, totalQ - i);
          let breakAt: number | undefined = i % 3 === 1 ? 2 : undefined;
          let correctDilemmas = Math.max(1, config.dilemma.items.length - (i % 3));
          let solveSecret = isEligible;
          let momentsCount = isEligible ? 4 : i % 3;

          // Casos de empate exacto elegibles (4/4 juegos completados)
          if (opts.tieMode === 'tie_1st' && i < 3) {
            correctTrivia = totalQ;
            breakAt = undefined;
            correctDilemmas = config.dilemma.items.length;
            solveSecret = true;
            momentsCount = 4;
          } else if (opts.tieMode === 'tie_2nd' && (i === 1 || i === 2)) {
            correctTrivia = Math.max(2, totalQ - 2);
            breakAt = undefined;
            correctDilemmas = Math.max(1, config.dilemma.items.length - 1);
            solveSecret = true;
            momentsCount = 4;
          } else if (opts.tieMode === 'tie_3rd' && (i === 2 || i === 3)) {
            correctTrivia = Math.max(2, totalQ - 3);
            breakAt = undefined;
            correctDilemmas = Math.max(1, config.dilemma.items.length - 2);
            solveSecret = true;
            momentsCount = 4;
          }

          const triviaAnswers = isEligible
            ? buildTriviaProfile(correctTrivia, breakAt)
            : buildTriviaProfile(Math.max(1, Math.floor(totalQ / 2)), 1).slice(
                0,
                Math.max(1, totalQ - 2),
              );

          const participant = recalculateParticipantPoints({
            id,
            deviceNumber: num,
            deviceCode: formatDeviceCode(num),
            displayName: names[i % names.length],
            tableName: tables[i % tables.length],
            joinedAtMs: Date.now() - (opts.count - i) * 1000,
            triviaAnswers,
            triviaStreak: triviaAnswers[triviaAnswers.length - 1]?.streakAfter ?? 0,
            dilemmaVotes: isEligible
              ? buildDilemmaProfile(correctDilemmas)
              : buildDilemmaProfile(1).slice(0, 2),
            moments: buildAllMoments(momentsCount),
            secretMessageAttempt: solveSecret
              ? {
                  submittedWords: config.secretMessage.phrase.split(/\s+/),
                  isSolved: true,
                  pointsAwarded: 1000,
                  submittedAtMs: Date.now(),
                }
              : null,
            totalPoints: 0,
          });
          nextParticipants[id] = participant;
        }

        const tieDesc =
          opts.tieMode === 'tie_1st'
            ? 'Triple empate en 1° puesto (3 elegibles 4/4 con puntuación idéntica).'
            : opts.tieMode === 'tie_2nd'
              ? 'Empate simulado en 2° puesto.'
              : opts.tieMode === 'tie_3rd'
                ? 'Empate simulado en 3° puesto.'
                : 'Distribución realista de aciertos, rachas e incompletos.';

        return {
          ...prev,
          status: prev.status === 'idle' ? 'running' : prev.status,
          startedAtMs: prev.startedAtMs ?? Date.now(),
          manualUnlockedGames: [...PLAY_V2_OFFICIAL_ORDER],
          horaLocaActive: true,
          horaLocaStartedAtMs: prev.horaLocaStartedAtMs ?? Date.now(),
          podiumFrozenAtMs: null,
          frozenEligibleRankingIds: [],
          tiebreaks: [],
          activeTiebreakDisplay: null,
          podiumRevealed: false,
          nextDeviceNumber: Math.max(prev.nextDeviceNumber, 101 + opts.count),
          participants: nextParticipants,
          lastAnnouncement: `Simulación de ${opts.count} participantes [SIM] lista. ${tieDesc}`,
        };
      });
    },
    [commit, config],
  );

  const finishGameInLab = useCallback(
    (gameKey: PlayV2GameKey) => {
      commit((prev) => ({
        ...prev,
        activeSpotlightGame: gameKey,
        triviaCursor:
          gameKey === 'trivia'
            ? { ...prev.triviaCursor, phase: 'finished' }
            : prev.triviaCursor,
        dilemmaCursor:
          gameKey === 'dilemma'
            ? { ...prev.dilemmaCursor, phase: 'finished' }
            : prev.dilemmaCursor,
        secretMessagePhase:
          gameKey === 'secret_message' ? 'revealed' : prev.secretMessagePhase,
        lastAnnouncement: `Juego "${PLAY_V2_GAME_META[gameKey].title}" finalizado desde el laboratorio.`,
      }));
    },
    [commit],
  );

  const resetSingleGameInLab = useCallback(
    (gameKey: PlayV2GameKey) => {
      commit((prev) => {
        const nextParticipants = { ...prev.participants };
        const myId = inMemory ? myParticipantId : getStoredParticipantId(slug);
        if (myId && nextParticipants[myId]) {
          const me = nextParticipants[myId];
          nextParticipants[myId] = recalculateParticipantPoints({
            ...me,
            triviaAnswers: gameKey === 'trivia' ? [] : me.triviaAnswers,
            triviaStreak: gameKey === 'trivia' ? 0 : me.triviaStreak,
            dilemmaVotes: gameKey === 'dilemma' ? [] : me.dilemmaVotes,
            moments: gameKey === 'four_moments' ? {} : me.moments,
            secretMessageAttempt: gameKey === 'secret_message' ? null : me.secretMessageAttempt,
          });
        }

        return {
          ...prev,
          status: 'running',
          startedAtMs: prev.startedAtMs ?? Date.now(),
          manualUnlockedGames: Array.from(new Set([...prev.manualUnlockedGames, gameKey])),
          activeSpotlightGame: gameKey,
          tvOverrideScene: 'auto',
          podiumRevealed: false,
          activeTiebreakDisplay: null,
          podiumFrozenAtMs: null,
          horaLocaActive: gameKey === 'four_moments' ? true : prev.horaLocaActive,
          horaLocaStartedAtMs:
            gameKey === 'four_moments' ? prev.horaLocaStartedAtMs ?? Date.now() : prev.horaLocaStartedAtMs,
          participants: nextParticipants,
          triviaCursor:
            gameKey === 'trivia'
              ? { questionIndex: 0, phase: 'open', openedAtMs: Date.now() }
              : prev.triviaCursor,
          dilemmaCursor:
            gameKey === 'dilemma'
              ? { dilemmaIndex: 0, phase: 'voting', openedAtMs: Date.now() }
              : prev.dilemmaCursor,
          secretMessagePhase: gameKey === 'secret_message' ? 'open' : prev.secretMessagePhase,
          secretMessageOpenedAtMs:
            gameKey === 'secret_message' ? Date.now() : prev.secretMessageOpenedAtMs,
          lastAnnouncement: `Juego "${PLAY_V2_GAME_META[gameKey].title}" reiniciado y listo para probar.`,
        };
      });
    },
    [commit, slug, inMemory, myParticipantId],
  );

  const simulateResponsesForCurrentRound = useCallback(() => {
    commit((prev) => {
      const nextParticipants: Record<string, PlayV2Participant> = { ...prev.participants };
      const activeGame = prev.activeSpotlightGame ?? 'trivia';
      const q = config.trivia.questions[prev.triviaCursor.questionIndex];
      const d = config.dilemma.items[prev.dilemmaCursor.dilemmaIndex];

      Object.values(nextParticipants).forEach((p, idx) => {
        if (!p.id.startsWith('sim-')) return;
        let updated = p;
        if (activeGame === 'trivia' && q && !p.triviaAnswers.some((a) => a.questionId === q.id)) {
          const isCorrect = idx % 3 !== 2;
          const selectedIndex: 0 | 1 | 2 | 3 = isCorrect
            ? q.correctIndex
            : (((q.correctIndex + 1) % 4) as 0 | 1 | 2 | 3);
          const { pointsAwarded, nextStreak } = computeTriviaPointsForAnswer({
            isCorrect,
            currentStreak: p.triviaStreak,
            isFinalQuestion: prev.triviaCursor.questionIndex === config.trivia.questions.length - 1,
          });
          updated = recalculateParticipantPoints({
            ...p,
            triviaStreak: nextStreak,
            triviaAnswers: [
              ...p.triviaAnswers,
              {
                questionId: q.id,
                selectedIndex,
                isCorrect,
                streakAfter: nextStreak,
                pointsAwarded,
                answeredAtMs: Date.now(),
              },
            ],
          });
        } else if (
          activeGame === 'dilemma' &&
          d &&
          !p.dilemmaVotes.some((v) => v.dilemmaId === d.id)
        ) {
          const isCorrect = idx % 2 === 0;
          const selectedIndex: 0 | 1 = isCorrect
            ? d.officialIndex
            : ((d.officialIndex === 0 ? 1 : 0) as 0 | 1);
          updated = recalculateParticipantPoints({
            ...p,
            dilemmaVotes: [
              ...p.dilemmaVotes,
              {
                dilemmaId: d.id,
                selectedIndex,
                isCorrect,
                pointsAwarded: isCorrect ? 500 : 0,
                votedAtMs: Date.now(),
              },
            ],
          });
        }
        nextParticipants[p.id] = updated;
      });

      return {
        ...prev,
        participants: nextParticipants,
        lastAnnouncement: 'Respuestas simuladas registradas para la ronda activa.',
      };
    });
  }, [commit, config]);

  const podiumEvaluation = useMemo(
    () => resolvePodiumWithTiebreaks(state, config),
    [state, config],
  );

  const leaderboard = useMemo(() => getGeneralLeaderboard(state), [state]);
  const eligibleLeaderboard = useMemo(
    () => getEligibleSortedLeaderboard(state, config),
    [state, config],
  );
  const tableLeaderboard = useMemo(() => getTableLeaderboard(state), [state]);

  const myProgress = useMemo(
    () => (myParticipant ? getParticipantGameProgress(myParticipant, config) : null),
    [myParticipant, config],
  );

  return {
    state,
    effectiveElapsedMs,
    unlockStatus,
    myParticipant,
    myProgress,
    leaderboard,
    eligibleLeaderboard,
    tableLeaderboard,
    podiumEvaluation,
    registerParticipant,
    startPlayV2,
    pausePlayV2,
    resumePlayV2,
    closeSessionSafely,
    unlockGameManually,
    triggerHoraLoca,
    setTriviaStep,
    submitTriviaAnswer,
    setDilemmaStep,
    submitDilemmaVote,
    submitMomentPhoto,
    validateMomentPhoto,
    setSecretMessagePhase,
    submitSecretMessageAttempt,
    evaluateAndPreparePodium,
    executeTiebreakDraw,
    setLocalSpeedMultiplier,
    jumpSimulatedMinutes,
    setDemoPreset,
    setDemoAutoApprovePhotos,
    setTvOverrideScene,
    logoutParticipant,
    seedTieScenarioDemo,
    simulateLabParticipants,
    finishGameInLab,
    resetSingleGameInLab,
    simulateResponsesForCurrentRound,
    resetPlayV2,
  };
}

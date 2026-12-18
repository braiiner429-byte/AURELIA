import type { PlayV2Config, PlayV2EngineState, PlayV2PreparationStatus } from './types';

export type PlayEditorSectionId =
  | 'overview'
  | 'general'
  | 'games'
  | 'bank'
  | 'schedule'
  | 'prizes'
  | 'preview'
  | 'delivery';

export type PlayGameEditorFocus =
  | 'hub'
  | 'trivia'
  | 'dilemma'
  | 'four_moments'
  | 'secret_message'
  | 'podium';

export interface PlayValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  message: string;
  targetSection: PlayEditorSectionId;
  targetGame?: PlayGameEditorFocus;
  itemIndex?: number;
}

export interface PlayChecklistItem {
  id: string;
  label: string;
  ready: boolean;
  detail: string;
  targetSection: PlayEditorSectionId;
  targetGame?: PlayGameEditorFocus;
}

export interface PlayValidationReport {
  issues: PlayValidationIssue[];
  criticalErrorsCount: number;
  warningsCount: number;
  checklist: PlayChecklistItem[];
  progressPercent: number;
  canMarkReady: boolean;
  effectiveStatus: PlayV2PreparationStatus;
}

export const PREPARATION_STATUS_LABELS: Record<
  PlayV2PreparationStatus,
  { label: string; badgeTone: 'slate' | 'amber' | 'emerald' | 'indigo' | 'gold' }
> = {
  draft: { label: 'Borrador', badgeTone: 'slate' },
  pending_review: { label: 'Pendiente de revisión', badgeTone: 'amber' },
  ready: { label: 'Preparado', badgeTone: 'emerald' },
  in_celebration: { label: 'En celebración', badgeTone: 'indigo' },
  finished: { label: 'Finalizado', badgeTone: 'gold' },
};

function hasDuplicateTexts(values: string[]): boolean {
  const normalized = values.map((v) => v.trim().toLowerCase()).filter(Boolean);
  return new Set(normalized).size !== normalized.length;
}

export function countPhraseWords(phrase: string): number {
  return phrase
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

/**
 * Validación automática real de Aurevia Play V2 (Fase 4 — Secciones 15 y 16).
 * Calcula progreso genuino sin estados completados ficticios.
 */
export function validatePlayV2Configuration(
  config: PlayV2Config,
  liveState?: PlayV2EngineState | null,
  slug?: string,
): PlayValidationReport {
  const issues: PlayValidationIssue[] = [];

  // 1. TRIVIA (¿Cuánto me conoces?)
  const triviaQuestions = config.trivia.questions;
  let triviaOk = triviaQuestions.length >= 1;
  if (triviaQuestions.length === 0) {
    triviaOk = false;
    issues.push({
      id: 'trivia-empty',
      severity: 'error',
      message: '¿Cuánto me conoces?: debes configurar al menos una pregunta sobre los protagonistas.',
      targetSection: 'games',
      targetGame: 'trivia',
    });
  }

  triviaQuestions.forEach((q, idx) => {
    const num = idx + 1;
    if (q.prompt.trim().length < 5) {
      triviaOk = false;
      issues.push({
        id: `trivia-prompt-${q.id}`,
        severity: 'error',
        message: `¿Cuánto me conoces?: falta escribir el enunciado de la pregunta ${num}.`,
        targetSection: 'games',
        targetGame: 'trivia',
        itemIndex: idx,
      });
    }
    const emptyOptIdx = q.options.findIndex((o) => o.trim().length === 0);
    if (emptyOptIdx >= 0) {
      triviaOk = false;
      issues.push({
        id: `trivia-opt-${q.id}`,
        severity: 'error',
        message: `¿Cuánto me conoces?: falta completar la opción ${['A', 'B', 'C', 'D'][emptyOptIdx]} en la pregunta ${num}.`,
        targetSection: 'games',
        targetGame: 'trivia',
        itemIndex: idx,
      });
    } else if (hasDuplicateTexts(q.options)) {
      triviaOk = false;
      issues.push({
        id: `trivia-dup-${q.id}`,
        severity: 'error',
        message: `¿Cuánto me conoces?: existen opciones duplicadas dentro de la pregunta ${num}.`,
        targetSection: 'games',
        targetGame: 'trivia',
        itemIndex: idx,
      });
    }
    if (q.correctConfirmed === false) {
      triviaOk = false;
      issues.push({
        id: `trivia-official-${q.id}`,
        severity: 'error',
        message: `¿Cuánto me conoces?: falta seleccionar la respuesta oficial de la pregunta ${num}.`,
        targetSection: 'games',
        targetGame: 'trivia',
        itemIndex: idx,
      });
    }
  });

  if (
    config.trivia.questionSeconds < 10 ||
    config.trivia.questionSeconds > 60 ||
    config.trivia.finalQuestionSeconds < 15 ||
    config.trivia.finalQuestionSeconds > 90
  ) {
    triviaOk = false;
    issues.push({
      id: 'trivia-timers',
      severity: 'error',
      message: '¿Cuánto me conoces?: los tiempos por pregunta están fuera del rango permitido.',
      targetSection: 'games',
      targetGame: 'trivia',
    });
  }

  // 2. EL GRAN DILEMA
  const dilemmaItems = config.dilemma.items;
  let dilemmaOk = dilemmaItems.length >= 1;
  if (dilemmaItems.length === 0) {
    dilemmaOk = false;
    issues.push({
      id: 'dilemma-empty',
      severity: 'error',
      message: 'El gran dilema: debes configurar al menos un duelo de predicción.',
      targetSection: 'games',
      targetGame: 'dilemma',
    });
  }

  dilemmaItems.forEach((d, idx) => {
    const num = idx + 1;
    if (d.prompt.trim().length < 5) {
      dilemmaOk = false;
      issues.push({
        id: `dilemma-prompt-${d.id}`,
        severity: 'error',
        message: `El gran dilema: falta escribir la pregunta del dilema ${num}.`,
        targetSection: 'games',
        targetGame: 'dilemma',
        itemIndex: idx,
      });
    }
    if (!d.optionALabel.trim() || !d.optionBLabel.trim()) {
      dilemmaOk = false;
      issues.push({
        id: `dilemma-opts-${d.id}`,
        severity: 'error',
        message: `El gran dilema: completa las opciones A y B en el dilema ${num}.`,
        targetSection: 'games',
        targetGame: 'dilemma',
        itemIndex: idx,
      });
    } else if (d.optionALabel.trim().toLowerCase() === d.optionBLabel.trim().toLowerCase()) {
      dilemmaOk = false;
      issues.push({
        id: `dilemma-dup-${d.id}`,
        severity: 'error',
        message: `El gran dilema: las dos opciones del dilema ${num} no pueden ser idénticas.`,
        targetSection: 'games',
        targetGame: 'dilemma',
        itemIndex: idx,
      });
    }
    if (d.officialConfirmed === false) {
      dilemmaOk = false;
      issues.push({
        id: `dilemma-official-${d.id}`,
        severity: 'error',
        message: `El gran dilema: falta seleccionar la respuesta oficial de la pregunta ${num}.`,
        targetSection: 'games',
        targetGame: 'dilemma',
        itemIndex: idx,
      });
    }
  });

  // 3. CUATRO MOMENTOS
  const missions = config.fourMoments.missions;
  let momentsOk = missions.length === 4;
  if (missions.length !== 4) {
    momentsOk = false;
    issues.push({
      id: 'moments-count',
      severity: 'error',
      message: 'Cuatro momentos: deben existir exactamente cuatro misiones fotográficas configuradas.',
      targetSection: 'games',
      targetGame: 'four_moments',
    });
  }
  missions.forEach((m, idx) => {
    if (!m.title.trim() || !m.description.trim()) {
      momentsOk = false;
      issues.push({
        id: `moment-empty-${m.key}`,
        severity: 'error',
        message: `Cuatro momentos: completa el título y descripción de la misión ${idx + 1}.`,
        targetSection: 'games',
        targetGame: 'four_moments',
      });
    }
  });
  if (!config.fourMoments.hasHoraLoca && !config.fourMoments.equivalentTitle.trim()) {
    momentsOk = false;
    issues.push({
      id: 'moment-equivalent',
      severity: 'error',
      message: 'Cuatro momentos: define el nombre del momento equivalente a la Hora Loca.',
      targetSection: 'games',
      targetGame: 'four_moments',
    });
  }

  // 4. EL MENSAJE SECRETO
  const wordCount = countPhraseWords(config.secretMessage.phrase);
  let secretOk = wordCount >= 2 && config.secretMessage.signature.trim().length >= 2;
  if (wordCount < 2) {
    secretOk = false;
    issues.push({
      id: 'secret-empty',
      severity: 'error',
      message: 'El mensaje secreto: escribe una frase de agradecimiento de al menos 2 palabras.',
      targetSection: 'games',
      targetGame: 'secret_message',
    });
  } else if (wordCount < 5 || wordCount > 10) {
    issues.push({
      id: 'secret-length-warn',
      severity: 'warning',
      message: `El mensaje secreto tiene ${wordCount} palabras (se recomienda entre 5 y 10 palabras para mejor ritmo en móvil).`,
      targetSection: 'games',
      targetGame: 'secret_message',
    });
  }
  if (config.secretMessage.signature.trim().length < 2) {
    secretOk = false;
    issues.push({
      id: 'secret-sig',
      severity: 'error',
      message: 'El mensaje secreto: agrega la firma de los organizadores o protagonistas.',
      targetSection: 'games',
      targetGame: 'secret_message',
    });
  }

  // 5. PREMIOS Y PODIO
  const requiredPrizes = config.podiumPrizesCount;
  let prizesOk = true;
  for (let r = 1; r <= requiredPrizes; r++) {
    const found = config.prizes.find((p) => p.rank === r);
    if (!found || found.prizeTitle.trim().length < 3) {
      prizesOk = false;
      issues.push({
        id: `prize-missing-${r}`,
        severity: 'error',
        message: `Premios y podio: define el premio oficial para el ${r}° puesto.`,
        targetSection: 'prizes',
        targetGame: 'podium',
      });
    }
  }

  // 6. HORARIOS Y DESBLOQUEOS
  const scheduleOk =
    config.unlockIntervalMinutes >= 5 &&
    config.unlockIntervalMinutes <= 180 &&
    Boolean(config.scheduledStartIso || !config.autoUnlockEnabled || config.unlockIntervalMinutes === 45);
  if (config.unlockIntervalMinutes < 5 || config.unlockIntervalMinutes > 180) {
    issues.push({
      id: 'schedule-interval',
      severity: 'error',
      message: 'Horarios: el intervalo de desbloqueo debe ubicarse entre 5 y 180 minutos.',
      targetSection: 'schedule',
    });
  }
  if (!config.scheduledStartIso) {
    issues.push({
      id: 'schedule-start-hint',
      severity: 'warning',
      message: 'Horarios: aún no se ha indicado hora estimada de apertura (se iniciará manualmente desde Play Control).',
      targetSection: 'schedule',
    });
  }

  // 7. ACCESOS PREPARADOS
  const hasSlug = !slug || slug.trim().length >= 3;
  const hasTokens = Boolean(
    config.accessControl?.clientToken && config.accessControl?.djToken && config.accessControl?.tvToken,
  );
  const accessOk = hasSlug && (hasTokens || config.accessControl === undefined);
  if (!hasSlug) {
    issues.push({
      id: 'access-slug',
      severity: 'error',
      message: 'Accesos: el enlace público del evento debe tener al menos 3 caracteres.',
      targetSection: 'delivery',
    });
  }

  const checklist: PlayChecklistItem[] = [
    {
      id: 'chk-trivia',
      label: 'Trivia configurada',
      ready: triviaOk,
      detail: `${triviaQuestions.filter((q) => q.correctConfirmed !== false && q.prompt.trim().length >= 5).length}/${triviaQuestions.length} preguntas verificadas`,
      targetSection: 'games',
      targetGame: 'trivia',
    },
    {
      id: 'chk-dilemma',
      label: 'El gran dilema configurado',
      ready: dilemmaOk,
      detail: `${dilemmaItems.filter((d) => d.officialConfirmed !== false && d.prompt.trim().length >= 5).length}/${dilemmaItems.length} dilemas verificados`,
      targetSection: 'games',
      targetGame: 'dilemma',
    },
    {
      id: 'chk-moments',
      label: 'Cuatro momentos configurado',
      ready: momentsOk,
      detail: `${missions.length}/4 misiones fotográficas definidas`,
      targetSection: 'games',
      targetGame: 'four_moments',
    },
    {
      id: 'chk-secret',
      label: 'Mensaje secreto configurado',
      ready: secretOk,
      detail: `${wordCount} palabras · Firma: ${config.secretMessage.signature || 'Pendiente'}`,
      targetSection: 'games',
      targetGame: 'secret_message',
    },
    {
      id: 'chk-prizes',
      label: 'Premios definidos',
      ready: prizesOk,
      detail: `${requiredPrizes} posición(es) premiadas en Gran Final`,
      targetSection: 'prizes',
      targetGame: 'podium',
    },
    {
      id: 'chk-schedule',
      label: 'Horarios configurados',
      ready: scheduleOk && Boolean(config.scheduledStartIso),
      detail: config.scheduledStartIso
        ? `Cada ${config.unlockIntervalMinutes} min · Hora definida`
        : `Cada ${config.unlockIntervalMinutes} min · Inicio manual`,
      targetSection: 'schedule',
    },
    {
      id: 'chk-access',
      label: 'Accesos preparados',
      ready: accessOk,
      detail: accessOk ? 'Enlaces públicos, cliente, DJ y QR listos' : 'Revisa enlace público',
      targetSection: 'delivery',
    },
  ];

  const completedChecklist = checklist.filter((c) => c.ready).length;
  const progressPercent = Math.round((completedChecklist / checklist.length) * 100);
  const criticalErrorsCount = issues.filter((i) => i.severity === 'error').length;
  const warningsCount = issues.filter((i) => i.severity === 'warning').length;

  let effectiveStatus: PlayV2PreparationStatus = config.preparationStatus ?? 'draft';
  if (liveState?.status === 'closed' || liveState?.podiumRevealed) {
    effectiveStatus = 'finished';
  } else if (liveState?.status === 'running' || liveState?.status === 'paused') {
    effectiveStatus = 'in_celebration';
  } else if (criticalErrorsCount > 0 && effectiveStatus === 'ready') {
    effectiveStatus = 'pending_review';
  }

  return {
    issues,
    criticalErrorsCount,
    warningsCount,
    checklist,
    progressPercent,
    canMarkReady: criticalErrorsCount === 0,
    effectiveStatus,
  };
}

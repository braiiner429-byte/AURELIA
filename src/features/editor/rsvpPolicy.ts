import type { InvitationConfig } from '@/types/template.types';

export const HARD_MAX_COMPANIONS = 8; // Límite seguro sincronizado con submit_simple_guest_rsvp (<= 8 acompañantes = 9 personas)

export interface ResolvedRsvpPolicy {
  mode: 'simple' | 'advanced';
  allowCompanions: boolean;
  requireCompanionNames: boolean;
  maxPeoplePerRsvp: number | null; // null = Cupo flexible
  maxCompanions: number;
  canAddCompanions: boolean;
  isFlexible: boolean;
  summaryLabel: string;
}

export function sanitizeMaxPeoplePerRsvp(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) return null;
  return Math.min(num, HARD_MAX_COMPANIONS + 1);
}

export function resolveRsvpPolicy(
  guestRsvp: InvitationConfig['guestRsvp'] | undefined,
): ResolvedRsvpPolicy {
  const mode = guestRsvp?.mode ?? 'advanced';
  const allowCompanions = guestRsvp?.allowCompanions ?? true;
  const requireCompanionNames = guestRsvp?.requireCompanionNames ?? true;
  const maxPeoplePerRsvp = sanitizeMaxPeoplePerRsvp(guestRsvp?.maxPeoplePerRsvp);

  if (!allowCompanions) {
    return {
      mode,
      allowCompanions: false,
      requireCompanionNames: false,
      maxPeoplePerRsvp: 1,
      maxCompanions: 0,
      canAddCompanions: false,
      isFlexible: false,
      summaryLabel: 'Solo invitado principal (acompañantes deshabilitados)',
    };
  }

  if (maxPeoplePerRsvp === null) {
    return {
      mode,
      allowCompanions: true,
      requireCompanionNames,
      maxPeoplePerRsvp: null,
      maxCompanions: HARD_MAX_COMPANIONS,
      canAddCompanions: true,
      isFlexible: true,
      summaryLabel: 'Cupo flexible',
    };
  }

  const maxCompanions = Math.max(0, maxPeoplePerRsvp - 1);
  return {
    mode,
    allowCompanions: true,
    requireCompanionNames,
    maxPeoplePerRsvp,
    maxCompanions,
    canAddCompanions: maxCompanions > 0,
    isFlexible: false,
    summaryLabel:
      maxPeoplePerRsvp === 1
        ? 'Cupo 1 · Solo invitado principal'
        : `Cupo ${maxPeoplePerRsvp} · Titular + hasta ${maxCompanions} ${maxCompanions === 1 ? 'acompañante' : 'acompañantes'}`,
  };
}

export function buildValidatedRsvpSubmission(params: {
  policy: ResolvedRsvpPolicy;
  name: string;
  decision: 'confirmed' | 'declined';
  companionNames: string[];
  companionCount: number;
  dataConsent: boolean;
}): { ok: true; name: string; decision: 'confirmed' | 'declined'; companions: string[]; dataConsent: boolean } | { ok: false; error: string } {
  const cleanName = params.name.trim().replace(/\s+/g, ' ');
  if (cleanName.length < 2) {
    return { ok: false, error: 'Escribe tu nombre completo.' };
  }
  if (!params.dataConsent) {
    return { ok: false, error: 'Autoriza el tratamiento de datos para confirmar.' };
  }

  if (params.decision === 'declined' || !params.policy.canAddCompanions) {
    return {
      ok: true,
      name: cleanName,
      decision: params.decision,
      companions: [],
      dataConsent: true,
    };
  }

  let finalCompanions: string[] = [];
  if (params.policy.requireCompanionNames) {
    finalCompanions = params.companionNames.map((v) => v.trim().replace(/\s+/g, ' '));
    if (finalCompanions.length > params.policy.maxCompanions) {
      return {
        ok: false,
        error: `Solo puedes registrar hasta ${params.policy.maxCompanions} ${params.policy.maxCompanions === 1 ? 'acompañante' : 'acompañantes'}.`,
      };
    }
    if (finalCompanions.some((v) => v.length < 2)) {
      return { ok: false, error: 'Completa el nombre de cada acompañante.' };
    }
    const unique = new Set([cleanName, ...finalCompanions].map((v) => v.toLocaleLowerCase('es-CO')));
    if (unique.size !== 1 + finalCompanions.length) {
      return { ok: false, error: 'Escribe un nombre diferente para cada persona.' };
    }
  } else {
    const safeCount = Math.trunc(params.companionCount);
    if (!Number.isInteger(safeCount) || safeCount < 0) {
      return { ok: false, error: 'La cantidad de acompañantes debe ser un número entero válido.' };
    }
    if (safeCount > params.policy.maxCompanions) {
      return {
        ok: false,
        error: `Solo puedes confirmar hasta ${params.policy.maxCompanions + 1} personas en total.`,
      };
    }
    const shortPrimary = cleanName.slice(0, 80);
    finalCompanions = Array.from(
      { length: safeCount },
      (_, idx) => `Acompañante ${idx + 1} de ${shortPrimary}`,
    );
  }

  if (params.policy.maxPeoplePerRsvp !== null && 1 + finalCompanions.length > params.policy.maxPeoplePerRsvp) {
    return {
      ok: false,
      error: `El cupo máximo autorizado es de ${params.policy.maxPeoplePerRsvp} ${params.policy.maxPeoplePerRsvp === 1 ? 'persona' : 'personas'}.`,
    };
  }

  return {
    ok: true,
    name: cleanName,
    decision: 'confirmed',
    companions: finalCompanions,
    dataConsent: true,
  };
}

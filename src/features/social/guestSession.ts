/**
 * Sesión unificada de invitado entre Invitación Digital, Aurevia Social y Aurevia Play V2.
 * Evita pedir nombre/mesa por duplicado cuando el invitado ya fue acreditado en el evento.
 */
import { useCallback, useEffect, useState } from 'react';

export interface UnifiedGuestIdentity {
  actorKey: string;
  displayName: string;
  tableLabel: string;
  updatedAtMs: number;
}

function identityStorageKey(slug: string): string {
  return `aurevia_guest_identity_${slug.trim().toLowerCase()}`;
}

function generateActorKey(): string {
  const bytes = new Uint8Array(10);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `gst_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

function tryReadPlayV2Participant(slug: string): { name: string; table: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const clean = slug.trim();
    const pid = window.localStorage.getItem(`aurevia_play_v2_participant_${clean}`);
    const rawState = window.localStorage.getItem(`aurevia_play_v2_state_${clean}`);
    if (!pid || !rawState) return null;
    const parsed = JSON.parse(rawState) as {
      participants?: Record<string, { displayName?: string; tableName?: string }>;
    };
    const found = parsed.participants?.[pid];
    if (found?.displayName) {
      return {
        name: found.displayName,
        table: found.tableName ?? '',
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function loadUnifiedGuestIdentity(
  slug: string,
  prefill?: { guestName?: string | null; tableLabel?: string | null },
): UnifiedGuestIdentity {
  const key = identityStorageKey(slug);
  let stored: Partial<UnifiedGuestIdentity> | null = null;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) stored = JSON.parse(raw) as Partial<UnifiedGuestIdentity>;
    } catch {
      stored = null;
    }
  }

  const actorKey = stored?.actorKey || generateActorKey();
  const playMatch = tryReadPlayV2Participant(slug);

  const displayName =
    prefill?.guestName?.trim() ||
    stored?.displayName?.trim() ||
    playMatch?.name?.trim() ||
    '';

  const tableLabel =
    prefill?.tableLabel?.trim() ||
    stored?.tableLabel?.trim() ||
    playMatch?.table?.trim() ||
    '';

  const next: UnifiedGuestIdentity = {
    actorKey,
    displayName,
    tableLabel,
    updatedAtMs: Date.now(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  return next;
}

export function saveUnifiedGuestIdentity(
  slug: string,
  patch: { displayName: string; tableLabel?: string },
): UnifiedGuestIdentity {
  const current = loadUnifiedGuestIdentity(slug);
  const updated: UnifiedGuestIdentity = {
    actorKey: current.actorKey,
    displayName: patch.displayName.trim(),
    tableLabel: (patch.tableLabel ?? current.tableLabel).trim(),
    updatedAtMs: Date.now(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(identityStorageKey(slug), JSON.stringify(updated));
    } catch {
      // ignore
    }
  }
  return updated;
}

export function useUnifiedGuestSession(
  slug: string,
  prefill?: { guestName?: string | null; tableLabel?: string | null },
) {
  const [identity, setIdentity] = useState<UnifiedGuestIdentity>(() =>
    loadUnifiedGuestIdentity(slug, prefill),
  );

  useEffect(() => {
    setIdentity(loadUnifiedGuestIdentity(slug, prefill));
  }, [slug, prefill?.guestName, prefill?.tableLabel]);

  const updateProfile = useCallback(
    (displayName: string, tableLabel?: string) => {
      const saved = saveUnifiedGuestIdentity(slug, { displayName, tableLabel });
      setIdentity(saved);
      return saved;
    },
    [slug],
  );

  return {
    identity,
    isIdentified: identity.displayName.trim().length >= 2,
    updateProfile,
  };
}

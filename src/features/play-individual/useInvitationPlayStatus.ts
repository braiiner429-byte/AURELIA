import { useEffect, useState } from 'react';
import { readInvitationPlayStatus, type InvitationPlayStatus } from './playIndividualApi';

/** Consulta únicamente el estado público; Supabase decide cuándo cambia a disponible. */
export function useInvitationPlayStatus(eventId: string | null, enabled: boolean) {
  const [status, setStatus] = useState<InvitationPlayStatus | null>(null);

  useEffect(() => {
    setStatus(null);
    if (!eventId || !enabled) return;
    let current = true;
    const refresh = async () => {
      try {
        const next = await readInvitationPlayStatus(eventId);
        if (current) setStatus(next);
      } catch {
        if (current) setStatus(null);
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15_000);
    return () => { current = false; window.clearInterval(timer); };
  }, [eventId, enabled]);

  return status;
}

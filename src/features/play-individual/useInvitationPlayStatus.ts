import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import { readInvitationPlayStatus, type InvitationPlayStatus } from './playIndividualApi';

/** Consulta únicamente el estado público; Supabase decide cuándo cambia a disponible. */
export function useInvitationPlayStatus(
  eventId: string | null,
  enabled: boolean,
  client?: SupabaseClient<Database>,
) {
  const [result, setResult] = useState<{
    eventId: string | null;
    status: InvitationPlayStatus | null | undefined;
  }>({ eventId: null, status: undefined });

  useEffect(() => {
    if (!eventId || !enabled) {
      setResult({ eventId, status: null });
      return;
    }
    let current = true;
    const refresh = async () => {
      try {
        const next = await readInvitationPlayStatus(eventId, client);
        if (current) setResult({ eventId, status: next });
      } catch {
        // Un fallo de red/RPC no confirma que Play esté deshabilitado. Mantenerlo
        // como pendiente permite reintentar sin expulsar al invitado de la ruta.
        if (current) setResult({ eventId, status: undefined });
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15_000);
    return () => { current = false; window.clearInterval(timer); };
  }, [eventId, enabled, client]);

  // No exponer el resultado del evento anterior durante el render anterior al efecto.
  // Así una respuesta null inicial no redirige Play antes de consultar el evento actual.
  return result.eventId === eventId ? result.status : undefined;
}

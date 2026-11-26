import { useEffect, useRef, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import type { LiveProgramState } from '@/types/live.types';

/**
 * Sincronización Realtime de AUREVIA LIVE con control de revisión optimista,
 * recuperación tras reconexión y estado de conectividad visible.
 */
export function useLiveRealtime(
  eventId: string | undefined,
  onProgramChange: (next: LiveProgramState) => void,
  onReconnectSync: () => void,
  onCommandEvent?: () => void,
) {
  const [connectionState, setConnectionState] = useState<'connecting' | 'online' | 'offline'>(
    'connecting',
  );
  const lastRevisionRef = useRef<number>(0);

  useEffect(() => {
    if (!eventId) return;
    const supabase = getSupabaseClient();

    const channel = supabase
      .channel(`aurevia-live-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'live_program_state',
          filter: `event_id=eq.${eventId}`,
        },
        (payload) => {
          const next = payload.new as LiveProgramState | undefined;
          if (!next) return;
          // Descarta eventos obsoletos si ya procesamos una revisión superior
          if (typeof next.revision === 'number' && next.revision < lastRevisionRef.current) {
            return;
          }
          if (typeof next.revision === 'number') {
            lastRevisionRef.current = next.revision;
          }
          onProgramChange(next);
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'activity_live_state',
          filter: `event_id=eq.${eventId}`,
        },
        () => {
          onReconnectSync();
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'live_commands',
          filter: `event_id=eq.${eventId}`,
        },
        () => {
          onCommandEvent?.();
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnectionState('online');
          onReconnectSync();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setConnectionState('offline');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [eventId]);

  return { connectionState };
}

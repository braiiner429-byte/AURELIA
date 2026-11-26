import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import type { ActivityLiveState } from '@/types/play.types';

/**
 * Suscripción controlada a Supabase Realtime por evento.
 * Escucha cambios en `activity_live_state` y opcionalmente `song_requests`
 * y gestiona la desuscripción limpia y recuperación de estado al reconectar.
 */
export function usePlayRealtime(
  eventId: string | undefined,
  onLiveStateChange: (next: ActivityLiveState) => void,
  onReconnectSync?: () => void,
) {
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'reconnecting'>(
    'connecting',
  );

  useEffect(() => {
    if (!eventId) return;
    const supabase = getSupabaseClient();

    const channel = supabase
      .channel(`aurevia-play-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'activity_live_state',
          filter: `event_id=eq.${eventId}`,
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            onLiveStateChange(payload.new as ActivityLiveState);
          }
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnectionStatus('connected');
          onReconnectSync?.();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnectionStatus('reconnecting');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [eventId]);

  return { connectionStatus };
}

/**
 * Temporizador sincronizado con referencia temporal del servidor (server_now + ends_at).
 */
export function useServerCountdown(endsAt: string | null | undefined, serverNowIso?: string | null) {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  useEffect(() => {
    if (!endsAt) {
      setRemainingSeconds(0);
      return;
    }
    const offsetMs = serverNowIso ? new Date(serverNowIso).getTime() - Date.now() : 0;
    const targetMs = new Date(endsAt).getTime();

    const update = () => {
      const estimatedServerNow = Date.now() + offsetMs;
      const diffSec = Math.max(0, Math.ceil((targetMs - estimatedServerNow) / 1000));
      setRemainingSeconds(diffSec);
    };

    update();
    const timer = window.setInterval(update, 500);
    return () => window.clearInterval(timer);
  }, [endsAt, serverNowIso]);

  return remainingSeconds;
}

import type { RealtimeChannel } from '@supabase/supabase-js';
import type { getSupabaseClient } from '@/lib/supabase';

type SupabaseClient = ReturnType<typeof getSupabaseClient>;
type Listener = () => void;
type SharedEntry = { channel: RealtimeChannel; listeners: Set<Listener>; closeTimer: number | null };

const registries = new WeakMap<SupabaseClient, Map<string, SharedEntry>>();

/** Una sola suscripción realtime por cliente/evento, compartida por Social y Aurevia Live. */
export function subscribeToEventSocialChanges(
  eventId: string,
  client: SupabaseClient,
  listener: Listener,
): () => void {
  let registry = registries.get(client);
  if (!registry) {
    registry = new Map();
    registries.set(client, registry);
  }

  let entry = registry.get(eventId);
  if (entry?.closeTimer !== null && entry?.closeTimer !== undefined) {
    window.clearTimeout(entry.closeTimer);
    entry.closeTimer = null;
  }
  if (!entry) {
    const notify = () => registry?.get(eventId)?.listeners.forEach((callback) => callback());
    const channel = client.channel(`aurevia-social-shared-${eventId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'media', filter: `event_id=eq.${eventId}` }, notify)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `event_id=eq.${eventId}` }, notify)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'events', filter: `id=eq.${eventId}` }, notify)
      .subscribe();
    entry = { channel, listeners: new Set(), closeTimer: null };
    registry.set(eventId, entry);
  }

  entry.listeners.add(listener);
  return () => {
    const active = registry?.get(eventId);
    if (!active) return;
    active.listeners.delete(listener);
    if (active.listeners.size === 0) {
      active.closeTimer = window.setTimeout(() => {
        if (registry?.get(eventId) !== active || active.listeners.size > 0) return;
        registry.delete(eventId);
        void client.removeChannel(active.channel);
      }, 0);
    }
  };
}

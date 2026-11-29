/**
 * Cliente de Sincronización LAN Local (exclusivo desarrollo `import.meta.env.DEV`).
 * Permite que PC, iPad y celular conectados a la misma red Wi-Fi compartan
 * la configuración editada en Studio/Lab y el estado en vivo de Aurevia Play V2
 * sin tocar Supabase de producción ni Netlify.
 */
import type { LocalManagedEvent } from './localEventStore';
import type { PlayV2EngineState } from './types';

export interface LocalLanInfo {
  ok: boolean;
  lanIps: string[];
  port: number;
}

let cachedLanInfo: LocalLanInfo | null = null;

export async function fetchLocalLanInfo(): Promise<LocalLanInfo> {
  if (!import.meta.env.DEV) {
    return { ok: false, lanIps: [], port: 5173 };
  }
  if (cachedLanInfo) return cachedLanInfo;
  try {
    const res = await fetch('/__aurevia_local_sync/info', { cache: 'no-store' });
    if (!res.ok) return { ok: false, lanIps: [], port: 5173 };
    const data = (await res.json()) as LocalLanInfo;
    cachedLanInfo = data;
    return data;
  } catch {
    return { ok: false, lanIps: [], port: 5173 };
  }
}

export function buildLanOrigin(lanInfo: LocalLanInfo | null): string {
  if (typeof window === 'undefined') return 'http://localhost:5173';
  const host = window.location.hostname;
  const isLocalhost = host === 'localhost' || host === '127.0.0.1';
  if (!isLocalhost) {
    return window.location.origin;
  }
  const lanIp = lanInfo?.lanIps?.[0];
  if (lanIp) {
    return `http://${lanIp}:${lanInfo.port || 5173}`;
  }
  return window.location.origin;
}

export async function pushLocalEventsToLan(events: LocalManagedEvent[]): Promise<void> {
  if (!import.meta.env.DEV) return;
  try {
    await fetch('/__aurevia_local_sync/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events }),
    });
  } catch {
    // ignore offline/dev errors
  }
}

export async function pullLocalEventsFromLan(): Promise<LocalManagedEvent[] | null> {
  if (!import.meta.env.DEV) return null;
  try {
    const res = await fetch('/__aurevia_local_sync/events', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { events?: LocalManagedEvent[] | null };
    return Array.isArray(data.events) ? data.events : null;
  } catch {
    return null;
  }
}

export async function pushSessionStateToLan(
  slug: string,
  state: PlayV2EngineState,
): Promise<void> {
  if (!import.meta.env.DEV) return;
  try {
    await fetch(`/__aurevia_local_sync/session/${encodeURIComponent(slug)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state }),
    });
  } catch {
    // ignore
  }
}

export async function pullSessionStateFromLan(
  slug: string,
): Promise<PlayV2EngineState | null> {
  if (!import.meta.env.DEV) return null;
  try {
    const res = await fetch(`/__aurevia_local_sync/session/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { state?: PlayV2EngineState | null };
    return data.state ?? null;
  } catch {
    return null;
  }
}

export async function clearLanSessionState(slug: string): Promise<void> {
  if (!import.meta.env.DEV) return;
  try {
    await fetch(`/__aurevia_local_sync/session/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
    });
  } catch {
    // ignore
  }
}

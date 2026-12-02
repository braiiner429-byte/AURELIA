import { useMemo, useSyncExternalStore } from 'react';
import type { SimpleGuestRsvp } from '@/features/guests/api/guestsApi';

export type DemoRsvpResponse = NonNullable<SimpleGuestRsvp['response']>;
type DemoRsvpInput = Omit<DemoRsvpResponse, 'submitted_at'> & { dataConsent: boolean };

const prefix = 'aurevia:demo-rsvp:v1:';
const change = 'aurevia:demo-rsvp-change';

function subscribe(notify: () => void) {
  window.addEventListener(change, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(change, notify);
    window.removeEventListener('storage', notify);
  };
}

export function readDemoRsvp(scope: string): DemoRsvpResponse | null {
  const snapshot = localStorage.getItem(prefix + scope);
  return snapshot ? JSON.parse(snapshot) as DemoRsvpResponse : null;
}

export function useDemoRsvp(scope?: string): DemoRsvpResponse | null {
  const snapshot = useSyncExternalStore(subscribe, () => {
    if (!scope) return null;
    try {
      return localStorage.getItem(prefix + scope);
    } catch {
      return null;
    }
  }, () => null);
  return useMemo(() => {
    try {
      return snapshot ? JSON.parse(snapshot) as DemoRsvpResponse : null;
    } catch {
      return null;
    }
  }, [snapshot]);
}

export function saveDemoRsvp(scope: string, { name, decision, companions, dataConsent }: DemoRsvpInput): DemoRsvpResponse {
  if (!dataConsent) throw new Error('Autoriza el tratamiento de datos para confirmar.');
  const existing = readDemoRsvp(scope);
  if (existing) return existing;
  const response = { name, decision, companions: decision === 'confirmed' ? companions : [], submitted_at: new Date().toISOString() };
  localStorage.setItem(prefix + scope, JSON.stringify(response));
  window.dispatchEvent(new Event(change));
  return response;
}

export function resetDemoRsvp(scope: string) {
  localStorage.removeItem(prefix + scope);
  window.dispatchEvent(new Event(change));
}

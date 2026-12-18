export type LivePace = 'tranquilo' | 'equilibrado' | 'dinamico';
export type LiveAutomationPhase = 'scheduled' | 'running' | 'finished';
export type LiveAutomationConfig = {
  startsAt: string | null;
  endsAt: string | null;
  pace: LivePace;
  content: { photos: boolean; dedications: boolean; qr: boolean; playResults: boolean };
};
export const DEFAULT_LIVE_AUTOMATION_CONFIG: LiveAutomationConfig;
export function normalizeLiveAutomationConfig(value: unknown): LiveAutomationConfig;
export function getLiveAutomationPhase(config: LiveAutomationConfig, now?: number): LiveAutomationPhase;
export function getLiveSceneIntervalMs(pace: LivePace): number;
export function selectAutomaticLiveScenes<T extends { id: string; photoIds?: string[]; requiresSocial?: boolean }>(
  scenes: T[], options: {
    liveEnabled: boolean; socialEnabled: boolean; playEnabled: boolean; phase: LiveAutomationPhase;
    content: LiveAutomationConfig['content'];
  },
): T[];
export function formatDateTimeInZone(value: string | null, timeZone: string): string;
export function parseDateTimeInZone(value: string, timeZone: string): string | null;

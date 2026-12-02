export function normalizeEventDate(value: unknown): string | null;
export function formatSafeEventDate(
  value: unknown,
  options?: Intl.DateTimeFormatOptions,
  locale?: string,
  timeZone?: string,
  fallback?: string,
): string;
export function toIsoEventDate(value: unknown): string | null;

import type { PhotoLiveAvailability } from './types';

export function isPhotoLiveAvailable(
  settings: { enabled?: boolean; availability?: PhotoLiveAvailability } | undefined,
  eventDate: string | null | undefined,
  timezone = 'America/Bogota',
  now = new Date(),
): boolean {
  if (settings?.enabled === false) return false;
  const availability = settings?.availability ?? 'always';
  if (availability === 'always') return true;
  const date = new Date(eventDate ?? '');
  if (!Number.isFinite(date.getTime())) return false;
  const eventDay = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const today = eventDay.format(now);
  const scheduled = eventDay.format(date);
  return availability === 'before' ? today < scheduled : availability === 'after' ? today > scheduled : today === scheduled;
}

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { formatSafeEventDate, normalizeEventDate } from './eventDate.mjs';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function formatEventDate(iso: string | null): string {
  return formatSafeEventDate(iso, { dateStyle: 'long', timeStyle: 'short' }, 'es-CO', 'America/Bogota', 'Fecha por definir');
}

export { formatSafeEventDate, normalizeEventDate };

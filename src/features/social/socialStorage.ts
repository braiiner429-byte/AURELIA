/**
 * Persistencia ligera en cliente (sin escrituras constantes en PostgreSQL ni duplicación en Storage)
 * para:
 * 1. Estado de historias vistas por evento, participante y fotografía.
 * 2. Colección privada de fotografías favoritas por participante.
 */
import { useCallback, useEffect, useState } from 'react';

function seenStorageKey(eventId: string, actorKey: string): string {
  return `aurevia_social_seen_${eventId}_${actorKey}`;
}

function favsStorageKey(eventId: string, actorKey: string): string {
  return `aurevia_social_favs_${eventId}_${actorKey}`;
}

function readIdSet(key: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, set: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    // Limitar a los últimos 1000 IDs para mantener ligero localStorage
    const arr = Array.from(set).slice(-1000);
    window.localStorage.setItem(key, JSON.stringify(arr));
  } catch {
    // ignore
  }
}

export function useSocialSeenStories(eventId: string, actorKey: string) {
  const key = seenStorageKey(eventId, actorKey);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => readIdSet(key));

  useEffect(() => {
    setSeenIds(readIdSet(key));
  }, [key]);

  const markPhotoSeen = useCallback(
    (photoId: string) => {
      if (!photoId) return;
      setSeenIds((prev) => {
        if (prev.has(photoId)) return prev;
        const next = new Set(prev);
        next.add(photoId);
        writeIdSet(key, next);
        return next;
      });
    },
    [key],
  );

  return { seenIds, markPhotoSeen };
}

export function useSocialFavorites(eventId: string, actorKey: string) {
  const key = favsStorageKey(eventId, actorKey);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => readIdSet(key));

  useEffect(() => {
    setFavoriteIds(readIdSet(key));
  }, [key]);

  const toggleFavorite = useCallback(
    (photoId: string) => {
      if (!photoId) return;
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (next.has(photoId)) next.delete(photoId);
        else next.add(photoId);
        writeIdSet(key, next);
        return next;
      });
    },
    [key],
  );

  return { favoriteIds, toggleFavorite };
}

/**
 * StoryViewer — Visor inmersivo a pantalla completa de historias de invitados.
 * - Avance automático cada 5 segundos por fotografía, pausa al mantener presionado o cuando la pestaña no es visible.
 * - Muestra fotografía completa (object-contain) sin recortar rostros ni deformar.
 * - Marca cada fotografía como vista únicamente cuando es visualizada.
 * - Sincroniza reacción de corazón y favoritos con el muro y la galería.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Heart, Pause, X } from 'lucide-react';
import { resolveSocialOriginalUrl, type ResolvedSocialEvent } from '../socialApi';
import type { SocialPhotoItem } from '../types';
import type { GuestStoryGroup } from './StoriesRow';

const STORY_DURATION_MS = 5000;

interface StoryViewerProps {
  event: ResolvedSocialEvent;
  groups: GuestStoryGroup[];
  initialGroupIndex: number;
  reactionsEnabled: boolean;
  favoritesEnabled: boolean;
  favoriteIds: Set<string>;
  onMarkSeen: (photoId: string) => void;
  onToggleHeart: (photo: SocialPhotoItem) => Promise<void> | void;
  onToggleFavorite: (photoId: string) => void;
  onClose: () => void;
  formatTime: (iso: string) => string;
  accentColor: string;
}

export function StoryViewer({
  event,
  groups,
  initialGroupIndex,
  reactionsEnabled,
  favoritesEnabled,
  favoriteIds,
  onMarkSeen,
  onToggleHeart,
  onToggleFavorite,
  onClose,
  formatTime,
  accentColor,
}: StoryViewerProps) {
  const [groupIndex, setGroupIndex] = useState(initialGroupIndex);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const [highResUrl, setHighResUrl] = useState<string | null>(null);

  const touchStartX = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const currentGroup = groups[groupIndex] ?? null;
  const currentPhoto = currentGroup?.photos[photoIndex] ?? null;

  // Pausar reproducción cuando la página no esté visible
  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Marcar únicamente la fotografía actualmente visible como vista
  useEffect(() => {
    if (currentPhoto?.id) {
      onMarkSeen(currentPhoto.id);
    }
  }, [currentPhoto?.id, onMarkSeen]);

  // Cargar alta resolución bajo demanda al mostrar cada historia y liberar al cambiar/cerrar
  useEffect(() => {
    let active = true;
    if (!currentPhoto) {
      setHighResUrl(null);
      return;
    }
    setHighResUrl(currentPhoto.thumbUrl);
    void resolveSocialOriginalUrl(event, currentPhoto)
      .then((url) => {
        if (active && url) setHighResUrl(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [currentPhoto, event]);

  const goNext = useCallback(() => {
    if (!currentGroup) {
      onClose();
      return;
    }
    if (photoIndex + 1 < currentGroup.photos.length) {
      setPhotoIndex((i) => i + 1);
    } else if (groupIndex + 1 < groups.length) {
      setGroupIndex((g) => g + 1);
      setPhotoIndex(0);
    } else {
      onClose();
    }
  }, [currentGroup, groupIndex, groups.length, onClose, photoIndex]);

  const goPrev = useCallback(() => {
    if (photoIndex > 0) {
      setPhotoIndex((i) => i - 1);
    } else if (groupIndex > 0) {
      const prevGroup = groups[groupIndex - 1];
      setGroupIndex((g) => g - 1);
      setPhotoIndex(Math.max(0, (prevGroup?.photos.length ?? 1) - 1));
    }
  }, [groupIndex, groups, photoIndex]);

  // Reiniciar progreso al cambiar de fotografía
  useEffect(() => {
    elapsedRef.current = 0;
    setProgressPct(0);
  }, [groupIndex, photoIndex]);

  // Temporizador de 5s con soporte de pausa
  useEffect(() => {
    if (!currentPhoto || isPaused || isTabHidden) return;
    let lastTick = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      elapsedRef.current += now - lastTick;
      lastTick = now;
      const pct = Math.min(100, (elapsedRef.current / STORY_DURATION_MS) * 100);
      setProgressPct(pct);
      if (elapsedRef.current >= STORY_DURATION_MS) {
        window.clearInterval(timer);
        goNext();
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [currentPhoto, goNext, isPaused, isTabHidden]);

  // Teclado: Escape, flechas
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, onClose]);

  if (!currentGroup || !currentPhoto) return null;

  const isFav = favoriteIds.has(currentPhoto.id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Historia de ${currentGroup.participantName}`}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#080808] text-white select-none"
      onPointerDown={() => setIsPaused(true)}
      onPointerUp={() => setIsPaused(false)}
      onPointerCancel={() => setIsPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        touchStartX.current = null;
        if (dx < -48) goNext();
        else if (dx > 48) goPrev();
      }}
    >
      {/* Fondo atmosférico inmersivo derivado de la misma fotografía */}
      {highResUrl && (
        <img
          src={highResUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-3xl transition-opacity duration-500"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/25 to-black/85"
      />

      {/* Barras de progreso superiores con soporte safe-area */}
      <div className="relative z-20 space-y-3 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
          {currentGroup.photos.map((p, idx) => {
            const width =
              idx < photoIndex ? '100%' : idx === photoIndex ? `${progressPct}%` : '0%';
            return (
              <div key={p.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-full rounded-full transition-[width] duration-75"
                  style={{ width, backgroundColor: accentColor }}
                />
              </div>
            );
          })}
        </div>

        {/* Cabecera del participante */}
        <div
          className="flex items-center justify-between"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold">{currentGroup.participantName}</p>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium">
                {photoIndex + 1} / {currentGroup.photos.length}
              </span>
              {isPaused && <Pause className="h-3 w-3 text-white/75" />}
            </div>
            <p className="text-[11px] text-white/65">{formatTime(currentPhoto.createdAt)}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/15 p-2 hover:bg-white/25"
            aria-label="Cerrar historias"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Fotografía protagonista respetando orientación original */}
      <div className="relative z-10 flex flex-1 items-center justify-center overflow-hidden px-2 py-2 sm:px-6">
        {highResUrl && (
          <img
            key={currentPhoto.id}
            src={highResUrl}
            alt={currentPhoto.caption || currentGroup.participantName}
            className="social-scene-enter max-h-[78dvh] max-w-full rounded-2xl object-contain shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
          />
        )}

        {/* Zonas táctiles invisible anterior / siguiente */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goPrev();
          }}
          aria-label="Historia anterior"
          className="absolute inset-y-0 left-0 w-1/3 cursor-pointer"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goNext();
          }}
          aria-label="Siguiente historia"
          className="absolute inset-y-0 right-0 w-2/3 cursor-pointer"
        />

        {/* Botones visibles en escritorio */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goPrev();
          }}
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2.5 text-white hover:bg-black/80"
          aria-label="Anterior"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goNext();
          }}
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2.5 text-white hover:bg-black/80"
          aria-label="Siguiente"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Pie con descripción, corazón sincronizado y favorito */}
      <div
        className="relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <p className="line-clamp-2 flex-1 text-xs text-white/90">
          {currentPhoto.caption || `${currentGroup.participantName} compartió este recuerdo.`}
        </p>

        <div className="flex shrink-0 items-center gap-2">
          {favoritesEnabled && (
            <button
              type="button"
              onClick={() => onToggleFavorite(currentPhoto.id)}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-xs font-semibold hover:bg-white/25"
              aria-label={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            >
              <Bookmark
                className={`h-4 w-4 ${isFav ? 'fill-amber-300 text-amber-300' : ''}`}
              />
            </button>
          )}

          {reactionsEnabled && (
            <button
              type="button"
              onClick={() => void onToggleHeart(currentPhoto)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold hover:bg-white/25"
              aria-label={currentPhoto.likedByMe ? 'Retirar corazón' : 'Reaccionar con corazón'}
            >
              <Heart
                className={`h-4 w-4 transition ${
                  currentPhoto.likedByMe ? 'fill-rose-500 text-rose-500 scale-110' : ''
                }`}
              />
              <span>{currentPhoto.reactionsCount}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

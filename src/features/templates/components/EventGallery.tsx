import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Images,
  Sparkles,
  X,
} from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

export interface EditorialGalleryItem {
  id: string;
  url: string;
  caption?: string;
  featured?: boolean;
  isExample?: boolean;
}

interface EventGalleryProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  slug?: string;
  guestToken?: string | null;
  livePhotos?: EditorialGalleryItem[];
  allowDownloads?: boolean;
  canUsePhotoLive?: boolean;
  onOpenCamera?: () => void;
  onExploreAll?: () => void;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

export function EventGallery({
  config,
  signedUrls,
  slug,
  guestToken,
  livePhotos,
  allowDownloads = true,
  canUsePhotoLive = true,
  onOpenCamera,
  onExploreAll,
}: EventGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const primaryTextContrast = isLightHex(config.theme.primaryColor) ? '#101412' : '#FAF8F3';

  const configItems: EditorialGalleryItem[] = config.galleryPhotos
    .map((p) => ({
      id: p.id,
      url: signedUrls[p.storagePath] || (p.storagePath.startsWith('/') ? p.storagePath : ''),
      caption: p.caption,
      featured: false,
    }))
    .filter((p) => Boolean(p.url));

  const merged = livePhotos && livePhotos.length > 0 ? [...livePhotos, ...configItems] : configItems;
  const seenIds = new Set<string>();
  const items = merged.filter((item) => {
    if (seenIds.has(item.id)) return false;
    seenIds.add(item.id);
    return true;
  });
  const visibleItems = items.slice(0, 9);
  const selectedItem = selectedIndex !== null ? visibleItems[selectedIndex] : null;

  const handleDownload = (item: EditorialGalleryItem) => {
    const a = document.createElement('a');
    a.href = item.url;
    a.download = `recuerdo-${item.id}.jpg`;
    a.click();
  };

  return (
    <section
      id="aurevia-gallery-section"
      className={`mx-4 my-6 rounded-3xl border p-5 shadow-sm sm:p-6 anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              En vivo
            </span>
            <span className="text-[11px] font-medium opacity-70">
              {items.length} {items.length === 1 ? 'fotografía' : 'fotografías'}
            </span>
          </div>
          <h2
            className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
            style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
          >
            NUESTRA NOCHE, TUS RECUERDOS.
          </h2>
          <p className="mt-1 text-xs opacity-80">
            Una historia contada a través de tus fotografías.
          </p>
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-champagne/40 px-6 py-10 text-center">
          <Camera className="mx-auto mb-3 h-7 w-7 opacity-70" style={{ color: 'var(--ev-accent)' }} />
          <p
            className="text-base font-semibold"
            style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
          >
            Los mejores recuerdos comienzan contigo.
          </p>
          <p className="mt-1 text-xs opacity-75">
            Sé el primero en compartir una fotografía de nuestra celebración.
          </p>
          {canUsePhotoLive && onOpenCamera && (
            <button
              type="button"
              onClick={onOpenCamera}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold tracking-wide shadow-sm transition hover:opacity-90"
              style={{ backgroundColor: 'var(--ev-primary)', color: primaryTextContrast }}
            >
              <Camera className="h-3.5 w-3.5" />
              Compartir mi primer recuerdo
            </button>
          )}
        </div>
      ) : (
        <div className="grid auto-rows-[120px] grid-cols-3 gap-2 sm:auto-rows-[145px] sm:gap-2.5">
          {visibleItems.map((photo, idx) => {
            const isHeroTile = idx === 0;
            const isWideTile = idx === 3 && (visibleItems.length === 7 || visibleItems.length === 8);
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`group relative overflow-hidden rounded-2xl border text-left ${
                  isHeroTile
                    ? 'col-span-2 row-span-2'
                    : isWideTile
                      ? 'col-span-2 row-span-1'
                      : 'col-span-1 row-span-1'
                }`}
                style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 32%, transparent)' }}
              >
                <img
                  src={photo.url}
                  alt={photo.caption || 'Recuerdo del evento'}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {photo.featured && (
                  <span
                    className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#14261F] shadow-sm"
                    style={{ backgroundColor: 'var(--ev-accent)' }}
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    Destacada
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 border-t border-champagne/25 pt-4">
        {canUsePhotoLive && onOpenCamera ? (
          <button
            type="button"
            onClick={onOpenCamera}
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold tracking-wide shadow-sm transition hover:opacity-90"
            style={{ backgroundColor: 'var(--ev-primary)', color: primaryTextContrast }}
          >
            <Camera className="h-3.5 w-3.5" />
            Comparte tu momento
          </button>
        ) : slug ? (
          <Link
            to={`/${slug}/fotos${guestToken ? `?t=${guestToken}` : ''}`}
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold tracking-wide shadow-sm transition hover:opacity-90"
            style={{ backgroundColor: 'var(--ev-primary)', color: primaryTextContrast }}
          >
            <Camera className="h-3.5 w-3.5" />
            Comparte tu momento
          </Link>
        ) : null}

        {onExploreAll ? (
          <button
            type="button"
            onClick={onExploreAll}
            className="inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-semibold transition hover:opacity-85"
            style={{ borderColor: 'var(--ev-accent)', color: 'var(--ev-primary)' }}
          >
            <Images className="h-3.5 w-3.5" />
            Explorar todos los recuerdos
          </button>
        ) : slug ? (
          <Link
            to={`/${slug}/recuerdos${guestToken ? `?t=${guestToken}` : ''}`}
            className="inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-semibold transition hover:opacity-85"
            style={{ borderColor: 'var(--ev-accent)', color: 'var(--ev-primary)' }}
          >
            <Images className="h-3.5 w-3.5" />
            Explorar todos los recuerdos
          </Link>
        ) : null}
      </div>

      {/* Visor de pantalla completa con navegación lateral */}
      {selectedItem && selectedIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={() => setSelectedIndex(null)}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-2xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex w-full items-center justify-between text-white">
              <span className="text-xs font-medium opacity-75">
                {selectedIndex + 1} / {visibleItems.length}
              </span>
              <div className="flex items-center gap-2">
                {allowDownloads && (
                  <button
                    type="button"
                    onClick={() => handleDownload(selectedItem)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Descargar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  className="rounded-full border border-white/25 bg-white/10 p-2 text-white hover:bg-white/20"
                  aria-label="Cerrar visor"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative flex w-full items-center justify-center">
              {visibleItems.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIndex((selectedIndex - 1 + visibleItems.length) % visibleItems.length)
                  }
                  className="absolute left-2 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-black"
                  aria-label="Anterior"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={selectedItem.url}
                alt={selectedItem.caption || 'Recuerdo'}
                className="max-h-[75vh] w-auto rounded-2xl object-contain shadow-2xl"
              />

              {visibleItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSelectedIndex((selectedIndex + 1) % visibleItems.length)}
                  className="absolute right-2 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-black"
                  aria-label="Siguiente"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {selectedItem.caption && (
              <p className="mt-3 text-center text-xs text-white/85">{selectedItem.caption}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

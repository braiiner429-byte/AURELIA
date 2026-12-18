/**
 * EventGallery — Galería Estática Exclusiva de Retratos de los Anfitriones.
 * - Muestra únicamente fotografías editoriales estáticas cargadas por el organizador (ej. sesión pre-boda / pre-XV).
 * - Si no existen retratos cargados por el organizador, retorna `null` sin dejar espacios vacíos.
 * - El lightbox se renderiza vía Portal sobre `document.body` (`z-[90]`) para evitar cualquier recorte
 *   o superposición con secciones contiguas (RSVP, barras sticky o ancestros con `transform`).
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

export interface EditorialGalleryItem {
  id: string;
  url: string;
  caption?: string;
}

interface EventGalleryProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
}

export function EventGallery({ config, signedUrls }: EventGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const items: EditorialGalleryItem[] = config.galleryPhotos
    .map((p) => ({
      id: p.id,
      url:
        signedUrls[p.storagePath] ||
        (p.storagePath.startsWith('/') || p.storagePath.startsWith('http')
          ? p.storagePath
          : ''),
      caption: p.caption,
    }))
    .filter((p) => Boolean(p.url));

  const visibleItems = items.slice(0, 9);
  const selectedItem = selectedIndex !== null ? visibleItems[selectedIndex] : null;

  useEffect(() => {
    if (selectedIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((i) => (i !== null && i > 0 ? i - 1 : i));
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((i) =>
          i !== null && i + 1 < visibleItems.length ? i + 1 : i,
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedIndex, visibleItems.length]);

  if (items.length === 0) return null;

  const lightbox =
    selectedItem && selectedIndex !== null && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedItem.caption || `Fotografía ${selectedIndex + 1}`}
            className="fixed inset-0 z-[90] flex flex-col justify-between bg-black/95 p-4 text-white backdrop-blur-md sm:p-6"
            onClick={() => setSelectedIndex(null)}
          >
            <div
              className="flex items-center justify-between gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-[0.18em] text-white/85">
                {selectedIndex + 1} / {visibleItems.length}
              </span>
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/25"
                aria-label="Cerrar imagen"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div
              className="relative my-auto flex min-h-0 flex-1 items-center justify-center py-4"
              onClick={(e) => e.stopPropagation()}
            >
              {selectedIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                  className="absolute left-1 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition hover:bg-black sm:left-3"
                  aria-label="Fotografía anterior"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={selectedItem.url}
                alt={selectedItem.caption || config.honorees}
                className="max-h-[80vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
              />

              {selectedIndex + 1 < visibleItems.length && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIndex((i) =>
                      i !== null && i + 1 < visibleItems.length ? i + 1 : i,
                    )
                  }
                  className="absolute right-1 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition hover:bg-black sm:right-3"
                  aria-label="Siguiente fotografía"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="min-h-[24px] pb-1 text-center text-xs tracking-wide text-white/85">
              {selectedItem.caption || config.honorees}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <section
      className={`mx-4 my-6 rounded-3xl border p-5 shadow-sm sm:p-6 anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 35%, transparent)',
      }}
    >
      <div
        className={`grid gap-2.5 ${
          visibleItems.length === 1
            ? 'grid-cols-1'
            : visibleItems.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-2 sm:grid-cols-3'
        }`}
      >
        {visibleItems.map((photo, idx) => (
          <button
            key={photo.id}
            data-anim-photo
            type="button"
            onClick={() => setSelectedIndex(idx)}
            className="group relative aspect-[4/5] overflow-hidden rounded-2xl border bg-black/5 text-left"
            style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 28%, transparent)' }}
          >
            <img
              src={photo.url}
              alt={photo.caption || config.honorees}
              loading="lazy"
              className="h-full w-full object-cover object-[50%_22%] transition duration-500 group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      {lightbox}
    </section>
  );
}

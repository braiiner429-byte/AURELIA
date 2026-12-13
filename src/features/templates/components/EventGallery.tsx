/**
 * EventGallery — Galería Estática Exclusiva de Retratos de los Anfitriones.
 * - Muestra únicamente fotografías editoriales estáticas cargadas por el organizador (ej. sesión pre-boda / pre-XV).
 * - Si no existen retratos cargados por el organizador, retorna `null` sin dejar espacios vacíos.
 * - Toda experiencia interactiva de invitados (cámara, historias, muro, gran galería y dedicatorias)
 *   vive exclusivamente dentro de Aurevia Social.
 */
import { useState } from 'react';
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

  if (items.length === 0) return null;

  const visibleItems = items.slice(0, 9);
  const selectedItem = selectedIndex !== null ? visibleItems[selectedIndex] : null;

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
            className="group relative aspect-[4/5] overflow-hidden rounded-2xl border text-left"
            style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 28%, transparent)' }}
          >
            <img
              src={photo.url}
              alt={photo.caption || config.honorees}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      {selectedItem && selectedIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 p-4 text-white backdrop-blur-md"
          onClick={() => setSelectedIndex(null)}
        >
          <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              className="rounded-full bg-white/15 p-2 hover:bg-white/25"
              aria-label="Cerrar imagen"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className="relative my-auto flex max-h-[78vh] items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedIndex > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                className="absolute left-2 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-black"
                aria-label="Anterior"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <img
              src={selectedItem.url}
              alt={selectedItem.caption || config.honorees}
              className="max-h-[76vh] max-w-full rounded-2xl object-contain"
            />

            {selectedIndex + 1 < visibleItems.length && (
              <button
                type="button"
                onClick={() =>
                  setSelectedIndex((i) =>
                    i !== null && i + 1 < visibleItems.length ? i + 1 : i,
                  )
                }
                className="absolute right-2 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-black"
                aria-label="Siguiente"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="pb-2 text-center text-xs text-white/80">
            {selectedItem.caption}
          </div>
        </div>
      )}
    </section>
  );
}

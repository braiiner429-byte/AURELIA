import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, X } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

interface EventGalleryProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  slug?: string;
  guestToken?: string | null;
}

export function EventGallery({ config, signedUrls, slug, guestToken }: EventGalleryProps) {
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
  const [selectedCaption, setSelectedCaption] = useState<string>('');

  const items = config.galleryPhotos
    .map((p) => ({
      ...p,
      url: signedUrls[p.storagePath],
    }))
    .filter((p) => Boolean(p.url));

  return (
    <section
      className={`mx-4 my-4 rounded-2xl border p-6 shadow-sm anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <div className="mb-4 text-center">
        <Camera className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent)' }} />
        <p
          className="text-[10px] font-bold uppercase tracking-[0.25em]"
          style={{ color: 'var(--ev-accent)' }}
        >
          Galería
        </p>
        <h2
          className="mt-1 text-2xl font-bold"
          style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
        >
          Nuestra Historia en Fotos
        </h2>
      </div>

      {items.length === 0 ? (
        <p className="text-center text-xs opacity-70">
          Carga fotografías en la pestaña de Recursos del Editor para mostrarlas aquí mediante URLs firmadas.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {items.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => {
                setSelectedUrl(photo.url!);
                setSelectedCaption(photo.caption);
              }}
              className="group relative aspect-square overflow-hidden rounded-xl border"
              style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 35%, transparent)' }}
            >
              <img
                src={photo.url}
                alt={photo.caption || 'Fotografía del evento'}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      )}

      {slug && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 border-t border-champagne/25 pt-4">
          <Link
            to={`/${slug}/fotos${guestToken ? `?t=${guestToken}` : ''}`}
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold tracking-wide text-white shadow-sm transition hover:opacity-90"
            style={{ backgroundColor: 'var(--ev-primary)' }}
          >
            <Camera className="h-3.5 w-3.5" />
            Comparte tus fotografías
          </Link>
          <Link
            to={`/${slug}/recuerdos${guestToken ? `?t=${guestToken}` : ''}`}
            className="inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-semibold transition hover:opacity-85"
            style={{ borderColor: 'var(--ev-accent)', color: 'var(--ev-primary)' }}
          >
            Revive nuestros mejores momentos
          </Link>
          <Link
            to={`/${slug}/juegos${guestToken ? `?t=${guestToken}` : ''}`}
            className="inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-semibold transition hover:opacity-85"
            style={{ borderColor: 'var(--ev-accent)', color: 'var(--ev-primary)' }}
          >
            Participa en los juegos
          </Link>
        </div>
      )}

      {selectedUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedUrl(null)}
        >
          <div className="relative max-h-[88vh] max-w-lg overflow-hidden rounded-2xl border border-champagne bg-black">
            <button
              type="button"
              onClick={() => setSelectedUrl(null)}
              className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black"
              aria-label="Cerrar imagen"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={selectedUrl} alt={selectedCaption} className="max-h-[78vh] w-full object-contain" />
            {selectedCaption && (
              <p className="p-3 text-center text-xs text-ivory">{selectedCaption}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

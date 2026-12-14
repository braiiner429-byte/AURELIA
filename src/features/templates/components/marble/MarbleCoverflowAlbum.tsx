import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

interface MarbleCoverflowAlbumProps {
  config: InvitationConfig;
  photos: Array<{ src: string; caption?: string }>;
}

/**
 * MarbleCoverflowAlbum — Álbum fotográfico 3D tipo coverflow con navegación táctil y lightbox.
 * Reutiliza las fotografías existentes del evento sin duplicar almacenamiento.
 */
export function MarbleCoverflowAlbum({ config, photos }: MarbleCoverflowAlbumProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  if (photos.length === 0) return null;

  const accent = config.theme.accentColor || '#B89146';
  const primary = config.theme.primaryColor || '#362D24';
  const surface = config.theme.surfaceColor || '#FFFDFA';
  const fontHeading = config.theme.fontHeading || 'Cormorant Garamond';

  const prev = () => setActiveIdx((i) => (i - 1 + photos.length) % photos.length);
  const next = () => setActiveIdx((i) => (i + 1) % photos.length);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  return (
    <section className="relative overflow-hidden px-4 py-12 text-center sm:px-6">
      <p
        className="text-[10px] font-semibold uppercase tracking-[0.32em]"
        style={{ color: accent }}
      >
        Álbum de la historia
      </p>
      <h2
        className="mt-2 font-serif text-3xl font-light sm:text-4xl"
        style={{ color: primary, fontFamily: `"${fontHeading}", Georgia, serif` }}
      >
        Galería de recuerdos
      </h2>

      {/* Escenario 3D Coverflow */}
      <div
        className="relative mx-auto mt-8 flex h-[340px] max-w-xl items-center justify-center sm:h-[400px]"
        style={{ perspective: '1100px' }}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          touchStartX.current = null;
          if (delta > 36) prev();
          else if (delta < -36) next();
        }}
      >
        {photos.map((photo, idx) => {
          let offset = idx - activeIdx;
          if (offset > photos.length / 2) offset -= photos.length;
          if (offset < -photos.length / 2) offset += photos.length;

          const abs = Math.abs(offset);
          if (abs > 2) return null;

          const isCenter = offset === 0;
          const translateX = offset * 120;
          const rotateY = offset * -28;
          const scale = isCenter ? 1 : abs === 1 ? 0.82 : 0.68;
          const opacity = isCenter ? 1 : abs === 1 ? 0.68 : 0.28;

          return (
            <button
              key={`${photo.src}-${idx}`}
              type="button"
              onClick={() => (isCenter ? setLightboxOpen(true) : setActiveIdx(idx))}
              aria-label={isCenter ? 'Ampliar fotografía' : `Ver fotografía ${idx + 1}`}
              style={{
                transform: `translate3d(${translateX}px, 0, ${isCenter ? 24 : -abs * 60}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex: 10 - abs,
                borderColor: isCenter ? accent : `${accent}45`,
                backgroundColor: surface,
              }}
              className="absolute h-[290px] w-[220px] overflow-hidden border-[1.5px] p-1.5 shadow-[0_24px_50px_-16px_rgba(0,0,0,0.35)] transition-all duration-500 ease-out sm:h-[340px] sm:w-[260px]"
            >
              <img
                src={photo.src}
                alt={photo.caption || `Recuerdo ${idx + 1}`}
                loading="lazy"
                className="h-full w-full object-cover object-top"
              />
            </button>
          );
        })}

        {/* Flechas circulares en escritorio */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Fotografía anterior"
              className="hidden h-10 w-10 items-center justify-center rounded-full border shadow-md backdrop-blur-sm transition hover:scale-105 sm:inline-flex sm:absolute sm:left-2 sm:z-20"
              style={{ borderColor: `${accent}70`, backgroundColor: `${surface}E6`, color: primary }}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Siguiente fotografía"
              className="hidden h-10 w-10 items-center justify-center rounded-full border shadow-md backdrop-blur-sm transition hover:scale-105 sm:inline-flex sm:absolute sm:right-2 sm:z-20"
              style={{ borderColor: `${accent}70`, backgroundColor: `${surface}E6`, color: primary }}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Contador + pie de foto */}
      <div className="mt-4 flex flex-col items-center gap-1">
        <p className="text-xs font-semibold tracking-[0.22em]" style={{ color: accent }}>
          {activeIdx + 1} / {photos.length}
        </p>
        {photos[activeIdx]?.caption && (
          <p className="text-xs italic opacity-75">{photos[activeIdx].caption}</p>
        )}
      </div>

      {/* Lightbox accesible */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Galería ampliada"
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Cerrar galería"
            className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#D7B879]"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="relative flex max-h-[75vh] w-full max-w-2xl items-center justify-center">
            <button
              type="button"
              onClick={prev}
              aria-label="Anterior"
              className="mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 text-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <img
              src={photos[activeIdx].src}
              alt={photos[activeIdx].caption || `Foto ${activeIdx + 1}`}
              className="max-h-[72vh] w-auto rounded-lg object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={next}
              aria-label="Siguiente"
              className="ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 text-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-3 text-xs font-semibold tracking-[0.22em] text-[#DFBF86]">
            {activeIdx + 1} / {photos.length}
          </p>
        </div>
      )}
    </section>
  );
}

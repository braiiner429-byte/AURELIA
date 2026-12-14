import { useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, X } from 'lucide-react';
import { EditorialPicture } from '../EditorialPicture';
import { CURVED_MEMORIES } from './memoriesCurvedData';
import type { AureviaFilmDeliverable } from './aureviaFilmMedia';

interface AureviaFilmPlayerProps {
  deliverable: AureviaFilmDeliverable;
  reducedMotion: boolean;
  className?: string;
}

export function AureviaFilmPlayer({
  deliverable,
  reducedMotion,
  className = '',
}: AureviaFilmPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const isVertical = deliverable.aspect === '9:16';
  const hasRealVideo = Boolean(deliverable.videoUrl);

  // Demostración fotográfica animada cuando aún no hay archivo de video definitivo
  useEffect(() => {
    if (!playing || hasRealVideo || reducedMotion) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % CURVED_MEMORIES.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [playing, hasRealVideo, reducedMotion]);

  const activePhoto =
    playing && !hasRealVideo
      ? CURVED_MEMORIES[slideIdx]
      : {
          src: deliverable.posterSrc,
          alt: deliverable.posterAlt,
          focus: deliverable.posterFocus,
        };

  const togglePlay = () => {
    if (hasRealVideo && videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play();
        setPlaying(true);
      } else {
        videoRef.current.pause();
        setPlaying(false);
      }
      return;
    }
    setPlaying((p) => !p);
  };

  const aspectClass = isVertical ? 'aspect-[9/16]' : 'aspect-video';

  return (
    <>
      <div className={`flex flex-col ${className}`}>
        <div
          className={`group relative w-full overflow-hidden border border-[#C5A572]/35 bg-[#120F0D] shadow-[0_28px_70px_-22px_rgba(0,0,0,0.75)] ${aspectClass}`}
        >
          {hasRealVideo && playing ? (
            <video
              ref={videoRef}
              src={deliverable.videoUrl ?? undefined}
              poster={deliverable.posterSrc}
              controls
              playsInline
              preload="metadata"
              onPause={() => setPlaying(false)}
              onPlay={() => setPlaying(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <EditorialPicture
              src={activePhoto.src}
              alt={activePhoto.alt}
              loading="lazy"
              style={{
                objectPosition: `${activePhoto.focus[0] * 100}% ${activePhoto.focus[1] * 100}%`,
              }}
              className={`h-full w-full object-cover transition-transform duration-[2200ms] ease-out ${
                playing && !reducedMotion ? 'scale-[1.06]' : 'scale-100 group-hover:scale-[1.02]'
              }`}
            />
          )}

          {/* Viñeta cinematográfica sutil */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0B09]/85 via-[#0D0B09]/20 to-[#0D0B09]/45"
          />

          {/* Indicador superior honesto */}
          <div className="absolute left-3 right-3 top-3 z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full border border-[#C5A572]/45 bg-[#161310]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#EAD9B7] backdrop-blur-sm">
              {hasRealVideo ? deliverable.eyebrow : `Demostración · ${deliverable.aspect}`}
            </span>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label={`Ampliar vista de ${deliverable.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#161310]/75 text-[#FAF7F2] transition hover:border-[#C5A572] hover:text-[#E5C58A]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Control central de reproducción voluntaria */}
          {(!hasRealVideo || !playing) && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={
                  playing
                    ? `Pausar demostración de ${deliverable.title}`
                    : `Reproducir demostración de ${deliverable.title}`
                }
                className="pointer-events-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#E5C58A]/70 bg-[#1B1612]/80 text-[#F7EAD2] shadow-[0_14px_34px_rgba(0,0,0,0.55)] backdrop-blur-md transition duration-300 hover:scale-105 hover:border-[#E5C58A] hover:bg-[#C5A572] hover:text-[#161310] sm:h-16 sm:w-16"
              >
                {playing ? (
                  <Pause className="h-5 w-5 sm:h-6 sm:w-6" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 sm:h-6 sm:w-6" />
                )}
              </button>
            </div>
          )}

          {/* Pie del reproductor */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#DFBF86]">
              {deliverable.title}
            </p>
            {!hasRealVideo && (
              <p className="mt-0.5 text-[11px] text-[#EDE2D2]/85">
                {playing
                  ? 'Reproduciendo secuencia demostrativa con fotografías reales'
                  : 'Pulsa para ver una demostración visual'}
              </p>
            )}
          </div>
        </div>

        {/* Descripción editorial concisa debajo del formato */}
        <div className="mt-3.5 space-y-1">
          <h3 className="font-serif text-lg font-medium tracking-[0.04em] text-[#FAF7F2] sm:text-xl">
            {deliverable.title}
          </h3>
          <p className="text-xs leading-relaxed text-[#E5D8C5]/88 sm:text-sm">
            {deliverable.description}
          </p>
          <p className="text-[11px] text-[#C5A572]/90">{deliverable.audienceNote}</p>
        </div>
      </div>

      {/* Reproducción ampliada accesible */}
      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={deliverable.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 backdrop-blur-md"
        >
          <div
            className={`relative w-full ${isVertical ? 'max-w-sm' : 'max-w-4xl'} border border-[#C5A572]/40 bg-[#120F0D] p-3 sm:p-4`}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#DFBF86]">
                {deliverable.title} · {deliverable.aspect}
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Cerrar vista ampliada"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-[#FAF7F2] hover:border-[#C5A572]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className={`relative w-full overflow-hidden bg-black ${aspectClass}`}>
              {hasRealVideo ? (
                <video
                  src={deliverable.videoUrl ?? undefined}
                  poster={deliverable.posterSrc}
                  controls
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
              ) : (
                <EditorialPicture
                  src={activePhoto.src}
                  alt={activePhoto.alt}
                  style={{
                    objectPosition: `${activePhoto.focus[0] * 100}% ${activePhoto.focus[1] * 100}%`,
                  }}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

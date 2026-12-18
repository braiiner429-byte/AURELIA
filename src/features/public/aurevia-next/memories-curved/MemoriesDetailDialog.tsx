import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import type { CurvedMemoryItem } from './memoriesCurvedData';

interface MemoriesDetailDialogProps {
  items: readonly CurvedMemoryItem[];
  activeIndex: number | null;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

/**
 * Vista ampliada cinematográfica con galería vertical cilíndrica en perspectiva 3D.
 * Mantiene la página principal sin bloqueo permanente de scroll y gestiona Escape + foco.
 */
export function MemoriesDetailDialog({
  items,
  activeIndex,
  onSelectIndex,
  onClose,
}: MemoriesDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeIndex !== null) {
      if (!dialog.open) {
        dialog.showModal();
      }
      closeBtnRef.current?.focus({ preventScroll: true });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [activeIndex]);

  if (activeIndex === null) {
    return <dialog ref={dialogRef} className="hidden" aria-hidden="true" />;
  }

  const total = items.length;
  const current = items[((activeIndex % total) + total) % total];
  const step = (delta: number) => {
    onSelectIndex((activeIndex + delta + total) % total);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="memories-detail-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90svh] w-[min(94vw,980px)] overflow-y-auto border border-[#D9C8B3] bg-[#FAF7F2] p-4 text-[#342D27] shadow-[0_36px_90px_rgba(52,45,39,0.28)] backdrop:bg-[#342D27]/55 backdrop:backdrop-blur-sm sm:p-8"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#EDE2D2] pb-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#876637]">
          {current.celebration}
        </p>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Cerrar recuerdo"
          className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D9C8B3] bg-[#FFFDFA] px-3.5 text-xs font-semibold text-[#342D27] transition hover:border-[#876637] hover:bg-[#EDE2D2]"
        >
          <span>Cerrar recuerdo</span>
          <X className="h-4 w-4 text-[#876637]" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-5 grid items-center gap-6 lg:grid-cols-12">
        {/* Fotografía protagonista ampliada (plana y nítida) */}
        <div className="lg:col-span-8">
          <div className="aspect-[4/3] w-full overflow-hidden border border-[#D9C8B3] bg-[#EDE2D2]">
            <img
              src={current.src}
              alt={current.alt}
              style={{ objectPosition: `${current.focus[0] * 100}% ${current.focus[1] * 100}%` }}
              onError={(e) => {
                if (e.currentTarget.getAttribute('src') !== current.fallbackSrc) {
                  e.currentTarget.src = current.fallbackSrc;
                }
              }}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3
                id="memories-detail-title"
                className="font-serif text-2xl font-normal text-[#342D27] sm:text-3xl"
              >
                {current.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#68574A] sm:text-sm">
                {current.caption}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Recuerdo anterior"
                className="inline-flex h-10 w-10 items-center justify-center border border-[#D9C8B3] bg-[#FFFDFA] text-[#342D27] transition hover:border-[#876637] hover:bg-[#EDE2D2]"
              >
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[44px] text-center font-mono text-xs text-[#68574A]">
                {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Siguiente recuerdo"
                className="inline-flex h-10 w-10 items-center justify-center border border-[#D9C8B3] bg-[#FFFDFA] text-[#342D27] transition hover:border-[#876637] hover:bg-[#EDE2D2]"
              >
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Galería vertical cilíndrica en perspectiva 3D */}
        <div
          aria-label="Galería vertical de recuerdos"
          className="hidden lg:col-span-4 lg:flex lg:flex-col lg:items-center lg:gap-2"
          style={{ perspective: '900px' }}
        >
          {[-1, 0, 1].map((offset) => {
            const idx = (activeIndex + offset + total) % total;
            const item = items[idx];
            const isCenter = offset === 0;
            const tiltX = offset * -22;
            const depthZ = isCenter ? 0 : -46;
            const scale = isCenter ? 1 : 0.86;
            const opacity = isCenter ? 1 : 0.58;

            return (
              <button
                key={`${item.id}-${offset}`}
                type="button"
                onClick={() => onSelectIndex(idx)}
                style={{
                  transform: `translate3d(0, 0, ${depthZ}px) rotateX(${tiltX}deg) scale(${scale})`,
                  opacity,
                }}
                className={`group w-full overflow-hidden border bg-[#FFFDFA] p-1.5 text-left transition-all duration-500 ${
                  isCenter
                    ? 'border-[#B99A65] shadow-[0_14px_30px_rgba(52,45,39,0.14)]'
                    : 'border-[#D9C8B3] hover:opacity-90'
                }`}
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#EDE2D2]">
                  <img
                    src={item.src}
                    alt={item.alt}
                    style={{ objectPosition: `${item.focus[0] * 100}% ${item.focus[1] * 100}%` }}
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-1 truncate px-1 font-serif text-sm text-[#342D27]">
                  {item.title}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}

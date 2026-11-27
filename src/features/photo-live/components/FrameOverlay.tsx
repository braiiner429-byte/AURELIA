import { useEffect, useRef } from 'react';
import { drawPresetFrameOverlay } from '@/features/photo-live/defaultFrames';
import { PHOTO_FORMATS, type PhotoFrameDefinition } from '@/features/photo-live/types';

/**
 * Dibuja la vista previa en vivo del marco seleccionado sobre el visor de cámara.
 */
export function FrameOverlay({
  frame,
  framePngUrl,
  theme,
}: {
  frame: PhotoFrameDefinition;
  framePngUrl?: string;
  theme: { primaryColor: string; accentColor: string };
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (framePngUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const spec = PHOTO_FORMATS[frame.format];
    canvas.width = spec.width;
    canvas.height = spec.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPresetFrameOverlay(ctx, canvas.width, canvas.height, frame, theme);
  }, [frame, framePngUrl, theme]);

  if (framePngUrl) {
    return (
      <img
        src={framePngUrl}
        alt={frame.name}
        className="pointer-events-none absolute inset-0 h-full w-full object-fill"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

export function FrameSelector({
  frames,
  selectedId,
  onSelect,
}: {
  frames: PhotoFrameDefinition[];
  selectedId: string;
  onSelect: (frame: PhotoFrameDefinition) => void;
}) {
  const activeFrames = frames.filter((f) => f.active).sort((a, b) => a.order - b.order);

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {activeFrames.map((f) => {
        const active = f.id === selectedId;
        return (
          <button
            key={f.id}
            type="button"
            onClick={() => onSelect(f)}
            className={`shrink-0 rounded-2xl border px-3.5 py-2 text-left text-xs transition ${
              active
                ? 'border-[#B99A61] bg-[#193B32] font-bold text-[#FAF8F3] shadow-sm'
                : 'border-[#EDE5D8] bg-white text-[#202320] hover:border-[#B99A61]'
            }`}
          >
            <p className="whitespace-nowrap">{f.name}</p>
            <p className="text-[10px] opacity-75">{PHOTO_FORMATS[f.format].label}</p>
          </button>
        );
      })}
    </div>
  );
}

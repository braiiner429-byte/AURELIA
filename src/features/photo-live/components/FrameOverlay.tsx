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

function FrameMiniPreview({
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
    const scale = 120 / Math.max(spec.width, spec.height);
    canvas.width = Math.max(48, Math.round(spec.width * scale));
    canvas.height = Math.max(48, Math.round(spec.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#182420';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawPresetFrameOverlay(ctx, canvas.width, canvas.height, frame, theme);
  }, [frame, framePngUrl, theme]);

  if (framePngUrl) {
    return (
      <img
        src={framePngUrl}
        alt={frame.name}
        className="h-12 w-10 rounded-lg bg-[#182420] object-cover"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-12 w-auto max-w-[54px] rounded-lg object-contain"
    />
  );
}

export function FrameSelector({
  frames,
  selectedId,
  onSelect,
  signedFrameUrls = {},
  theme = { primaryColor: '#68574A', accentColor: '#B99A61' },
  dark = false,
}: {
  frames: PhotoFrameDefinition[];
  selectedId: string;
  onSelect: (frame: PhotoFrameDefinition) => void;
  signedFrameUrls?: Record<string, string>;
  theme?: { primaryColor: string; accentColor: string };
  dark?: boolean;
}) {
  const activeFrames = frames.filter((f) => f.active).sort((a, b) => a.order - b.order);

  return (
    <div className="flex gap-2.5 overflow-x-auto pb-1">
      {activeFrames.map((f) => {
        const active = f.id === selectedId;
        const pngUrl = f.storagePath ? signedFrameUrls[f.storagePath] : undefined;
        return (
          <button
            key={f.id}
            type="button"
            onClick={() => onSelect(f)}
            className={`flex shrink-0 items-center gap-2.5 rounded-2xl border p-2 pr-3.5 text-left transition ${
              active
                ? dark
                  ? 'border-[#D4AF37] bg-white/15 text-white shadow-md'
                  : 'border-[#B99A61] bg-[#68574A] text-[#FAF8F3] shadow-sm'
                : dark
                  ? 'border-white/15 bg-white/5 text-white/80 hover:border-white/40'
                  : 'border-[#EDE5D8] bg-white text-[#202320] hover:border-[#B99A61]'
            }`}
          >
            <FrameMiniPreview frame={f} framePngUrl={pngUrl} theme={theme} />
            <div>
              <p className="whitespace-nowrap text-xs font-semibold">{f.name}</p>
              <p className="text-[10px] opacity-75">{PHOTO_FORMATS[f.format].label}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

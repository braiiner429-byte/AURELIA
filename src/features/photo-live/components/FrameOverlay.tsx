import { useEffect, useRef } from 'react';
import { Ban } from 'lucide-react';
import { drawPresetFrameOverlay } from '@/features/photo-live/defaultFrames';
import { getRequiredSlotCount } from '@/features/photo-live/socialFrameKit';
import { PHOTO_FORMATS, type PhotoFrameDefinition } from '@/features/photo-live/types';

export interface LiveSlotPreview {
  previewUrl: string;
}

/**
 * Dibuja la vista previa en vivo del marco seleccionado sobre el visor de cámara.
 * - Carga el PNG a resolución completa únicamente para el marco activo.
 * - En marcos multi-espacio muestra las tomas ya capturadas en sus respectivos huecos
 *   mientras deja libre el espacio activo para el lente en vivo.
 */
export function FrameOverlay({
  frame,
  framePngUrl,
  theme,
  capturedSlots = [],
  activeSlotIndex = 0,
}: {
  frame: PhotoFrameDefinition;
  framePngUrl?: string;
  theme: { primaryColor: string; accentColor: string };
  capturedSlots?: Array<LiveSlotPreview | null>;
  activeSlotIndex?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlaySrc = frame.isFrameless ? undefined : (frame.kitOverlayUrl || framePngUrl);

  useEffect(() => {
    if (frame.isFrameless || overlaySrc) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const spec = PHOTO_FORMATS[frame.format];
    canvas.width = spec.width;
    canvas.height = spec.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPresetFrameOverlay(ctx, canvas.width, canvas.height, frame, theme);
  }, [frame, overlaySrc, theme]);

  if (frame.isFrameless) {
    return null;
  }

  if (overlaySrc) {
    const holes = frame.kitHoles ?? [];
    const caption = frame.kitCaption;
    const baseW = frame.width || 1080;
    const baseH = frame.height || 1920;

    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{ containerType: 'inline-size' }}
      >
        {/* Tomas ya capturadas en marcos multi-espacio */}
        {holes.length > 1 &&
          holes.map(([x, y, w, h], idx) => {
            const captured = capturedSlots[idx];
            const isActiveSlot = idx === activeSlotIndex;
            const style = {
              left: `${(x / baseW) * 100}%`,
              top: `${(y / baseH) * 100}%`,
              width: `${(w / baseW) * 100}%`,
              height: `${(h / baseH) * 100}%`,
            };

            return (
              <div
                key={`${frame.id}-hole-${idx}`}
                style={style}
                className={`absolute overflow-hidden ${
                  isActiveSlot
                    ? 'ring-2 ring-inset ring-[#D9B66F]'
                    : captured
                      ? ''
                      : 'bg-black/45'
                }`}
              >
                {captured && !isActiveSlot && (
                  <img
                    src={captured.previewUrl}
                    alt={`Toma ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                )}
                {!captured && !isActiveSlot && (
                  <div className="flex h-full w-full items-center justify-center">
                    <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white/85">
                      {idx + 1}
                    </span>
                  </div>
                )}
              </div>
            );
          })}

        {/* PNG transparente oficial a resolución completa (solo marco activo) */}
        <img
          src={overlaySrc}
          alt={frame.name}
          className="absolute inset-0 h-full w-full object-fill"
        />

        {/* Texto del evento en vivo escalado proporcionalmente al contenedor del marco */}
        {caption && frame.editableText && (
          <div
            style={{
              left: `${(caption[0] / baseW) * 100}%`,
              top: `${(caption[1] / baseH) * 100}%`,
              maxWidth: `${(caption[5] / baseW) * 100}%`,
              color: caption[3],
              fontFamily:
                caption[4] === 'mono'
                  ? '"DejaVu Sans Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
                  : caption[4] === 'sans'
                    ? '"Manrope", Arial, Helvetica, sans-serif'
                    : 'Georgia, "Cormorant Garamond", "Times New Roman", serif',
              fontSize: `clamp(8px, ${(caption[2] / baseW) * 100}cqw, ${Math.round(caption[2] * 0.55)}px)`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 truncate whitespace-nowrap text-center leading-none"
          >
            {frame.editableText}
          </div>
        )}
      </div>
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
  const thumbSrc = frame.kitThumbUrl || framePngUrl;

  useEffect(() => {
    if (frame.isFrameless || thumbSrc) return;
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
  }, [frame, thumbSrc, theme]);

  if (frame.isFrameless) {
    return (
      <div className="flex h-10 w-8 shrink-0 items-center justify-center rounded-lg border border-dashed border-white/30 bg-white/5 text-white/75 sm:h-12 sm:w-9">
        <Ban className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
      </div>
    );
  }

  if (thumbSrc) {
    return (
      <img
        src={thumbSrc}
        alt={frame.name}
        loading="lazy"
        decoding="async"
        className="h-10 w-8 shrink-0 rounded-lg bg-[#23201D] object-contain sm:h-12 sm:w-9"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-10 w-auto max-w-[42px] shrink-0 rounded-lg object-contain sm:h-12 sm:max-w-[48px]"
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
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const el = itemRefs.current[selectedId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedId]);

  return (
    <div
      role="listbox"
      aria-label="Seleccionar marco de cámara"
      className="play-no-scrollbar flex snap-x snap-mandatory gap-1.5 overflow-x-auto pb-0.5 sm:gap-2 sm:pb-1"
    >
      {activeFrames.map((f) => {
        const active = f.id === selectedId;
        const pngUrl = f.storagePath ? signedFrameUrls[f.storagePath] : undefined;
        const slotCount = getRequiredSlotCount(f);
        return (
          <button
            key={f.id}
            ref={(el) => {
              itemRefs.current[f.id] = el;
            }}
            type="button"
            role="option"
            aria-selected={active}
            onClick={() => onSelect(f)}
            className={`flex min-h-[48px] shrink-0 snap-center items-center gap-2 rounded-xl border p-1 pr-2.5 text-left transition sm:rounded-2xl sm:p-1.5 sm:pr-3 ${
              active
                ? dark
                  ? 'border-[#D9B66F] bg-white/15 text-white shadow-md'
                  : 'border-[#B99A61] bg-[#68574A] text-[#FAF8F3] shadow-sm'
                : dark
                  ? 'border-white/15 bg-white/5 text-white/80 hover:border-white/40'
                  : 'border-[#EDE5D8] bg-white text-[#202320] hover:border-[#B99A61]'
            }`}
          >
            <FrameMiniPreview frame={f} framePngUrl={pngUrl} theme={theme} />
            <div className="min-w-0">
              <p className="whitespace-nowrap text-[11px] font-semibold leading-tight sm:text-xs">
                {f.name}
              </p>
              <p className="text-[10px] leading-tight opacity-75">
                {f.isFrameless
                  ? 'Foto limpia'
                  : slotCount > 1
                    ? `${slotCount} fotos`
                    : '1 foto'}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

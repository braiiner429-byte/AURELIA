import { useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  ImagePlus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { FrameSelector } from './FrameOverlay';
import type { ComposedPhotoResult } from '@/features/photo-live/photoComposer';
import {
  getRequiredSlotCount,
  type SocialKitPhotoFormat,
} from '@/features/photo-live/socialFrameKit';
import type { PhotoFrameDefinition } from '@/features/photo-live/types';

export interface PreviewSlotTransform {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

interface PhotoPreviewProps {
  composed: ComposedPhotoResult;
  frames: PhotoFrameDefinition[];
  selectedFrame: PhotoFrameDefinition;
  signedFrameUrls?: Record<string, string>;
  theme?: { primaryColor: string; accentColor: string };
  allowDownloads?: boolean;
  moderationRequired?: boolean;
  isSubmitting?: boolean;
  dark?: boolean;
  activeFormat?: SocialKitPhotoFormat;
  onChangeFormat?: (format: SocialKitPhotoFormat) => void;
  hideFormatToggleOnMobile?: boolean;
  fullHeight?: boolean;
  slotTransforms?: PreviewSlotTransform[];
  onChangeFrame: (frame: PhotoFrameDefinition) => void;
  onAdjustTransform: (
    zoom: number,
    offsetX: number,
    offsetY: number,
    slotIndex?: number,
  ) => void;
  onReplaceSlotCamera?: (slotIndex: number) => void;
  onReplaceSlotFile?: (slotIndex: number, file: File) => void;
  onRetake: () => void;
  onConfirmSend: (caption: string) => void;
}

export function PhotoPreview({
  composed,
  frames,
  selectedFrame,
  signedFrameUrls = {},
  theme = { primaryColor: '#193B32', accentColor: '#B99A61' },
  allowDownloads = true,
  moderationRequired = true,
  isSubmitting = false,
  dark = true,
  activeFormat,
  onChangeFormat,
  hideFormatToggleOnMobile = false,
  fullHeight = false,
  slotTransforms,
  onChangeFrame,
  onAdjustTransform,
  onReplaceSlotCamera,
  onReplaceSlotFile,
  onRetake,
  onConfirmSend,
}: PhotoPreviewProps) {
  const requiredSlots = getRequiredSlotCount(selectedFrame);
  const [activeSlotIdx, setActiveSlotIdx] = useState(0);
  const safeSlotIdx = Math.min(activeSlotIdx, Math.max(0, requiredSlots - 1));
  const currentTransform = slotTransforms?.[safeSlotIdx] ?? {
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  };

  const [showAdjust, setShowAdjust] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageBounds, setStageBounds] = useState<{ w: number; h: number }>({ w: 320, h: 460 });

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      if (w > 0 && h > 0) {
        setStageBounds((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const previewRatio =
    composed.width > 0 && composed.height > 0 ? composed.width / composed.height : 9 / 16;
  const maxStageW = Math.min(stageBounds.w, 380);
  const maxStageH = stageBounds.h;
  let boxW = maxStageW;
  let boxH = boxW / previewRatio;
  if (boxH > maxStageH) {
    boxH = maxStageH;
    boxW = boxH * previewRatio;
  }
  boxW = Math.max(140, Math.floor(boxW));
  boxH = Math.max(180, Math.floor(boxH));

  const handleDownload = () => {
    const url = URL.createObjectURL(composed.finalFile);
    const a = document.createElement('a');
    a.href = url;
    a.download = composed.finalFile.name;
    a.click();
    URL.revokeObjectURL(url);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleReplaceFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onReplaceSlotFile) return;
    onReplaceSlotFile(safeSlotIdx, file);
  };

  return (
    <div
      className={`mx-auto flex w-full max-w-lg flex-col items-center ${
        fullHeight
          ? 'min-h-0 flex-1 justify-between gap-2 md:gap-3.5'
          : 'gap-3.5'
      }`}
    >
      {/* Cambio de formato sin perder las fotos capturadas */}
      {activeFormat && onChangeFormat && (
        <div
          role="group"
          aria-label="Cambiar formato de composición"
          className={`shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/5 p-1 text-[11px] ${
            hideFormatToggleOnMobile ? 'hidden md:inline-flex' : 'inline-flex'
          }`}
        >
          <button
            type="button"
            onClick={() => onChangeFormat('vertical_9_16')}
            aria-pressed={activeFormat === 'vertical_9_16'}
            className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
              activeFormat === 'vertical_9_16'
                ? 'bg-[#D9B66F] text-[#141210]'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Historia · 9:16
          </button>
          <button
            type="button"
            onClick={() => onChangeFormat('portrait_3_4')}
            aria-pressed={activeFormat === 'portrait_3_4'}
            className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
              activeFormat === 'portrait_3_4'
                ? 'bg-[#D9B66F] text-[#141210]'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Retrato · 3:4
          </button>
        </div>
      )}

      {/* Resultado final exacto sin barras laterales ni distorsión */}
      <div
        ref={stageRef}
        className={`relative flex w-full items-center justify-center ${
          fullHeight
            ? 'min-h-[180px] flex-1 md:min-h-[420px] md:h-[52vh] md:flex-none'
            : 'h-[52vh] min-h-[280px] max-h-[540px]'
        }`}
      >
        <div
          style={{ width: `${boxW}px`, height: `${boxH}px` }}
          className="relative shrink-0 overflow-hidden rounded-[1.5rem] border border-white/20 bg-[#0C0E12] shadow-2xl sm:rounded-[1.75rem]"
        >
          <img
            src={composed.previewUrl}
            alt="Vista previa final con marco"
            className="h-full w-full object-cover"
          />
        </div>

        {/* Panel flotante de encuadre para no empujar los botones fuera de pantalla */}
        {showAdjust && (
          <div
            className={`absolute inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md space-y-2.5 rounded-2xl border p-3 text-xs shadow-2xl backdrop-blur-md ${
              dark
                ? 'border-[#D9B66F]/40 bg-[#101815]/95 text-white'
                : 'border-[#EDE5D8] bg-[#FAF8F3]/95 text-[#193B32]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D9B66F]">
                Ajustar encuadre
              </span>
              <button
                type="button"
                onClick={() => setShowAdjust(false)}
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                <X className="h-3 w-3" />
                Listo
              </button>
            </div>

            {requiredSlots > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap gap-1">
                  {Array.from({ length: requiredSlots }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlotIdx(idx)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        safeSlotIdx === idx
                          ? 'bg-[#D9B66F] text-[#141210]'
                          : 'border border-white/20 bg-white/5 text-white/80'
                      }`}
                    >
                      Foto {idx + 1}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  {onReplaceSlotCamera && (
                    <button
                      type="button"
                      onClick={() => onReplaceSlotCamera(safeSlotIdx)}
                      className="inline-flex items-center gap-1 rounded-full border border-white/25 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/15"
                    >
                      <Camera className="h-3 w-3" />
                      Repetir
                    </button>
                  )}
                  {onReplaceSlotFile && (
                    <button
                      type="button"
                      onClick={() => replaceInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-full border border-white/25 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/15"
                    >
                      <ImagePlus className="h-3 w-3" />
                      Galería
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-0.5 block text-[10px] font-medium opacity-85">
                  Escala ({currentTransform.zoom.toFixed(1)}x)
                </label>
                <input
                  type="range"
                  min={1}
                  max={2}
                  step={0.1}
                  value={currentTransform.zoom}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    onAdjustTransform(
                      v,
                      currentTransform.offsetX,
                      currentTransform.offsetY,
                      safeSlotIdx,
                    );
                  }}
                  className="w-full accent-[#D4AF37]"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-medium opacity-85">Horizontal</label>
                <input
                  type="range"
                  min={-0.3}
                  max={0.3}
                  step={0.05}
                  value={currentTransform.offsetX}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    onAdjustTransform(
                      currentTransform.zoom,
                      v,
                      currentTransform.offsetY,
                      safeSlotIdx,
                    );
                  }}
                  className="w-full accent-[#D4AF37]"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-medium opacity-85">Vertical</label>
                <input
                  type="range"
                  min={-0.3}
                  max={0.3}
                  step={0.05}
                  value={currentTransform.offsetY}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    onAdjustTransform(
                      currentTransform.zoom,
                      currentTransform.offsetX,
                      v,
                      safeSlotIdx,
                    );
                  }}
                  className="w-full accent-[#D4AF37]"
                />
              </div>
            </div>

            {onReplaceSlotFile && (
              <input
                ref={replaceInputRef}
                type="file"
                accept="image/*"
                onChange={handleReplaceFile}
                className="hidden"
              />
            )}
          </div>
        )}
      </div>

      {savedNotice && (
        <p className="shrink-0 rounded-full bg-emerald-500/20 px-3.5 py-1 text-[11px] font-medium text-emerald-200">
          Fotografía guardada en tu dispositivo.
        </p>
      )}

      {/* Dock inferior siempre visible en zona del pulgar: marcos + Repetir / Guardar / Publicar */}
      <div className="w-full shrink-0 space-y-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:pb-0">
        <div className="space-y-1">
          <div className="flex items-center justify-between px-0.5">
            <p
              className={`truncate text-[10px] font-semibold uppercase tracking-[0.15em] ${
                dark ? 'text-white/75' : 'text-[#826735]'
              }`}
            >
              Marco · {selectedFrame.name}
            </p>
            <button
              type="button"
              onClick={() => setShowAdjust((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                showAdjust
                  ? 'border-[#D9B66F] bg-[#D9B66F]/20 text-[#FAF8F3]'
                  : dark
                    ? 'border-white/20 text-white/85 hover:bg-white/10'
                    : 'border-[#EDE5D8] text-[#193B32]'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
              Encuadre
            </button>
          </div>

          <FrameSelector
            frames={frames}
            selectedId={selectedFrame.id}
            onSelect={onChangeFrame}
            signedFrameUrls={signedFrameUrls}
            theme={theme}
            dark={dark}
          />
        </div>

        {/* Acciones principales siempre visibles sin scroll */}
        <div className="flex w-full items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={onRetake}
            className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition active:scale-95 ${
              dark
                ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                : 'border-[#EDE5D8] bg-white text-[#585E58]'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Repetir</span>
          </button>

          {allowDownloads && (
            <button
              type="button"
              onClick={handleDownload}
              aria-label="Guardar fotografía en mi celular"
              title="Guardar en mi celular"
              className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition active:scale-95 ${
                dark
                  ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                  : 'border-[#193B32]/25 bg-white text-[#193B32]'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden min-[380px]:inline">Guardar</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={isSubmitting}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#D9B66F] px-4 text-xs font-bold uppercase tracking-wider text-[#14261F] shadow-lg transition active:scale-95 hover:bg-[#FAF8F3] disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">Confirmar y publicar</span>
          </button>
        </div>
      </div>

      {/* Modal centrado de confirmación explícita (siempre visible sin hacer scroll) */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar publicación de fotografía"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !isSubmitting && setConfirmOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm space-y-3.5 rounded-[1.75rem] border p-5 text-center shadow-2xl ${
              dark
                ? 'border-[#D9B66F]/55 bg-[#121C19] text-[#FAF8F3]'
                : 'border-[#B99A61] bg-[#FAF8F3] text-[#193B32]'
            }`}
          >
            <p className="font-serif text-xl font-semibold">
              ¿Publicar en la galería?
            </p>
            <p className={`text-xs leading-relaxed ${dark ? 'text-white/75' : 'text-[#585E58]'}`}>
              {moderationRequired
                ? 'Tu fotografía será revisada por los anfitriones y luego quedará visible para los invitados autorizados.'
                : 'Tu fotografía quedará visible de inmediato en la galería privada del evento.'}
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setConfirmOpen(false)}
                className={`min-h-[44px] flex-1 rounded-full border px-4 text-xs font-semibold transition ${
                  dark ? 'border-white/25 text-white hover:bg-white/10' : 'border-[#EDE5D8] text-[#585E58]'
                }`}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onConfirmSend('')}
                className="min-h-[44px] flex-1 rounded-full bg-[#D9B66F] px-4 text-xs font-bold text-[#14261F] shadow-md transition hover:bg-[#FAF8F3] disabled:opacity-50"
              >
                {isSubmitting ? 'Publicando...' : 'Sí, publicar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

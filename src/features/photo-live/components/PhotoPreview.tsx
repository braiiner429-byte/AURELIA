import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { FrameSelector } from './FrameOverlay';
import type { ComposedPhotoResult } from '@/features/photo-live/photoComposer';
import type { PhotoFrameDefinition } from '@/features/photo-live/types';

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
  onChangeFrame: (frame: PhotoFrameDefinition) => void;
  onAdjustTransform: (zoom: number, offsetX: number, offsetY: number) => void;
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
  onChangeFrame,
  onAdjustTransform,
  onRetake,
  onConfirmSend,
}: PhotoPreviewProps) {
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [showAdjust, setShowAdjust] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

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

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4">
      <div className="relative w-full max-w-[360px] overflow-hidden rounded-[1.75rem] border border-white/20 bg-[#0C0E12] shadow-2xl">
        <img
          src={composed.previewUrl}
          alt="Vista previa con marco"
          className="max-h-[54vh] w-full object-contain"
        />
      </div>

      {/* Cambiar marco */}
      <div className="w-full space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${dark ? 'text-white/75' : 'text-[#826735]'}`}>
            Cambiar marco
          </p>
          <button
            type="button"
            onClick={() => setShowAdjust((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium ${
              dark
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

      {showAdjust && (
        <div
          className={`grid w-full gap-3 rounded-2xl border p-3.5 text-xs sm:grid-cols-3 ${
            dark
              ? 'border-white/15 bg-white/10 text-white'
              : 'border-[#EDE5D8] bg-[#FAF8F3] text-[#193B32]'
          }`}
        >
          <div>
            <label className="mb-1 block font-medium">Escala ({zoom.toFixed(1)}x)</label>
            <input
              type="range"
              min={1}
              max={2}
              step={0.1}
              value={zoom}
              onChange={(e) => {
                const v = Number(e.target.value);
                setZoom(v);
                onAdjustTransform(v, offsetX, offsetY);
              }}
              className="w-full accent-[#D4AF37]"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Horizontal</label>
            <input
              type="range"
              min={-0.25}
              max={0.25}
              step={0.05}
              value={offsetX}
              onChange={(e) => {
                const v = Number(e.target.value);
                setOffsetX(v);
                onAdjustTransform(zoom, v, offsetY);
              }}
              className="w-full accent-[#D4AF37]"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Vertical</label>
            <input
              type="range"
              min={-0.25}
              max={0.25}
              step={0.05}
              value={offsetY}
              onChange={(e) => {
                const v = Number(e.target.value);
                setOffsetY(v);
                onAdjustTransform(zoom, offsetX, v);
              }}
              className="w-full accent-[#D4AF37]"
            />
          </div>
        </div>
      )}

      {/* Aviso claro antes de compartir */}
      <p className={`text-center text-[11px] leading-relaxed ${dark ? 'text-white/70' : 'text-[#585E58]'}`}>
        {moderationRequired
          ? 'Las fotografías compartidas serán revisadas por los anfitriones y luego podrán ser vistas por los invitados autorizados.'
          : 'Las fotografías compartidas podrán ser vistas por los invitados autorizados del evento.'}
      </p>

      {savedNotice && (
        <p className="rounded-full bg-emerald-500/20 px-4 py-1 text-xs font-medium text-emerald-200">
          Fotografía guardada en tu dispositivo.
        </p>
      )}

      {/* Acciones limpias */}
      <div className="flex w-full flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onRetake}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-3 text-xs font-semibold transition ${
            dark
              ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
              : 'border-[#EDE5D8] bg-white text-[#585E58]'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Repetir fotografía
        </button>

        {allowDownloads && (
          <button
            type="button"
            onClick={handleDownload}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-3 text-xs font-semibold transition ${
              dark
                ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                : 'border-[#193B32]/25 bg-white text-[#193B32]'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            Guardar en mi celular
          </button>
        )}

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#14261F] shadow-lg transition hover:bg-[#FAF8F3]"
        >
          <CheckCircle2 className="h-4 w-4" />
          Compartir en la galería
        </button>
      </div>

      {/* Confirmación explícita antes de subir */}
      {confirmOpen && (
        <div
          className={`w-full space-y-3 rounded-2xl border p-4 text-xs ${
            dark
              ? 'border-[#D4AF37]/50 bg-black/65 text-white backdrop-blur-md'
              : 'border-[#B99A61] bg-[#FAF8F3] text-[#193B32]'
          }`}
        >
          <p className="font-semibold">
            ¿Compartir esta fotografía en la galería del evento?
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onConfirmSend('')}
              className="rounded-full bg-[#D4AF37] px-5 py-2 font-bold text-[#14261F]"
            >
              {isSubmitting ? 'Guardando...' : 'Sí, compartir'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className={`rounded-full border px-4 py-2 font-semibold ${
                dark ? 'border-white/25 text-white' : 'border-[#EDE5D8] text-[#585E58]'
              }`}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Move,
  RotateCcw,
  Share2,
  ZoomIn,
} from 'lucide-react';
import { FrameSelector } from './FrameOverlay';
import type { ComposedPhotoResult } from '@/features/photo-live/photoComposer';
import type { PhotoFrameDefinition } from '@/features/photo-live/types';

interface PhotoPreviewProps {
  composed: ComposedPhotoResult;
  frames: PhotoFrameDefinition[];
  selectedFrame: PhotoFrameDefinition;
  allowDownloads?: boolean;
  moderationRequired?: boolean;
  isSubmitting?: boolean;
  onChangeFrame: (frame: PhotoFrameDefinition) => void;
  onAdjustTransform: (zoom: number, offsetX: number, offsetY: number) => void;
  onRetake: () => void;
  onConfirmSend: (caption: string) => void;
}

export function PhotoPreview({
  composed,
  frames,
  selectedFrame,
  allowDownloads = true,
  moderationRequired = true,
  isSubmitting = false,
  onChangeFrame,
  onAdjustTransform,
  onRetake,
  onConfirmSend,
}: PhotoPreviewProps) {
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [caption, setCaption] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleDownload = () => {
    const url = URL.createObjectURL(composed.finalFile);
    const a = document.createElement('a');
    a.href = url;
    a.download = composed.finalFile.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    if (navigator.canShare && navigator.canShare({ files: [composed.finalFile] })) {
      try {
        await navigator.share({
          files: [composed.finalFile],
          title: 'Recuerdo de la celebración',
        });
        return;
      } catch {
        // fallback to download
      }
    }
    handleDownload();
  };

  return (
    <div className="space-y-4">
      <div className="mx-auto max-w-sm overflow-hidden rounded-[2rem] border-2 border-[#B99A61]/60 bg-[#0C0E12] shadow-2xl">
        <img
          src={composed.previewUrl}
          alt="Vista previa con marco"
          className="h-auto w-full object-contain"
        />
      </div>

      {/* Cambiar marco */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#826735]">
          Cambiar marco
        </p>
        <FrameSelector
          frames={frames}
          selectedId={selectedFrame.id}
          onSelect={onChangeFrame}
        />
      </div>

      {/* Ajustar posición y escala */}
      <div className="grid gap-3 rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] p-4 text-xs sm:grid-cols-3">
        <div>
          <label className="mb-1 flex items-center gap-1 font-semibold text-[#193B32]">
            <ZoomIn className="h-3.5 w-3.5" /> Escala ({zoom.toFixed(1)}x)
          </label>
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
            className="w-full accent-[#193B32]"
          />
        </div>
        <div>
          <label className="mb-1 flex items-center gap-1 font-semibold text-[#193B32]">
            <Move className="h-3.5 w-3.5" /> Horizontal
          </label>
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
            className="w-full accent-[#193B32]"
          />
        </div>
        <div>
          <label className="mb-1 flex items-center gap-1 font-semibold text-[#193B32]">
            <Move className="h-3.5 w-3.5" /> Vertical
          </label>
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
            className="w-full accent-[#193B32]"
          />
        </div>
      </div>

      <input
        type="text"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder="Mensaje o pie de foto opcional..."
        className="w-full rounded-xl border border-[#EDE5D8] bg-white px-4 py-2.5 text-xs"
      />

      {/* Acciones principales */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onRetake}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE5D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#585E58]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Repetir
        </button>

        {allowDownloads && (
          <>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#193B32]/25 bg-white px-4 py-2.5 text-xs font-semibold text-[#193B32]"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#193B32]/25 bg-white px-4 py-2.5 text-xs font-semibold text-[#193B32]"
            >
              <Share2 className="h-3.5 w-3.5" />
              Compartir
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-full bg-[#193B32] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FAF8F3] shadow-md transition hover:bg-[#235044]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#B99A61]" />
          Compartir en la galería
        </button>
      </div>

      {/* Confirmación explícita antes de enviar */}
      {confirmOpen && (
        <div className="space-y-3 rounded-2xl border border-[#B99A61] bg-[#FAF8F3] p-4 text-xs">
          <p className="font-bold text-[#193B32]">
            ¿Confirmas enviar esta fotografía a la galería del evento?
          </p>
          <p className="text-[#585E58]">
            {moderationRequired
              ? 'Tu fotografía será revisada por los anfitriones antes de mostrarse a los demás invitados y en la pantalla gigante.'
              : 'Tu fotografía será visible para los invitados autorizados de esta celebración.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onConfirmSend(caption)}
              className="rounded-full bg-[#193B32] px-5 py-2 font-bold text-[#FAF8F3]"
            >
              {isSubmitting ? 'Subiendo...' : 'Sí, enviar fotografía'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="rounded-full border border-[#EDE5D8] bg-white px-4 py-2 font-semibold text-[#585E58]"
            >
              Seguir editando
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, type ChangeEvent } from 'react';
import { ArrowDown, ArrowUp, Camera, Check, Plus, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { uploadPrivatePhotoFrame } from '@/features/events/api/eventsApi';
import { getDefaultFramesForEvent } from '@/features/photo-live/defaultFrames';
import { validateTransparentPngFrame } from '@/features/photo-live/photoComposer';
import { PHOTO_FORMATS, type PhotoFormatId, type PhotoFrameDefinition } from '@/features/photo-live/types';
import type { InvitationConfig } from '@/types/template.types';

interface PhotoFrameEditorProps {
  eventId: string;
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
  onSignedUrlAdded: (path: string, url: string) => void;
}

export function PhotoFrameEditor({
  eventId,
  config,
  onChange,
  onSignedUrlAdded,
}: PhotoFrameEditorProps) {
  const settings = config.photoLive ?? {
    enabled: true,
    maxResolutionPx: 1920,
    allowFileFallback: true,
    allowDownloads: true,
    frames: [],
  };

  const frames: PhotoFrameDefinition[] =
    settings.frames.length > 0
      ? (settings.frames as PhotoFrameDefinition[])
      : getDefaultFramesForEvent(config.eventType, config.honorees);

  const [uploadFormat, setUploadFormat] = useState<PhotoFormatId>('portrait_3_4');
  const [uploadName, setUploadName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateSettings = (patch: Partial<typeof settings>) => {
    onChange({
      ...config,
      photoLive: { ...settings, ...patch },
    });
  };

  const handleUploadPng = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const info = await validateTransparentPngFrame(file);
      const uploaded = await uploadPrivatePhotoFrame(eventId, file);
      if (uploaded.signedUrl) {
        onSignedUrlAdded(uploaded.storagePath, uploaded.signedUrl);
      }
      const newFrame: PhotoFrameDefinition = {
        id: `frame-${Date.now()}`,
        name: uploadName.trim() || file.name.replace(/\.png$/i, ''),
        eventId,
        format: uploadFormat,
        width: info.width,
        height: info.height,
        storagePath: uploaded.storagePath,
        order: frames.length + 1,
        active: true,
        safeArea: { topPct: 6, rightPct: 6, bottomPct: 16, leftPct: 6 },
        editableText: config.honorees || config.title,
        version: 1,
      };
      updateSettings({ frames: [...frames, newFrame] });
      setUploadName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el marco PNG.');
    } finally {
      setUploading(false);
    }
  };

  const moveFrame = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= frames.length) return;
    const copy = [...frames];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    updateSettings({
      frames: copy.map((f, i) => ({ ...f, order: i + 1 })),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-2xl border border-champagne/35 bg-ivory-soft p-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold text-emeraldDeep">
            <Camera className="h-4 w-4 text-champagne-dark" />
            Cabina Fotográfica Digital (Photo Live)
          </p>
          <p className="text-[11px] text-graphite-muted">
            Permite a los invitados tomar fotos con marcos personalizados del evento desde su celular.
          </p>
        </div>
        <input
          type="checkbox"
          checked={settings.enabled}
          onChange={(e) => updateSettings({ enabled: e.target.checked })}
          className="h-4 w-4 accent-emeraldDeep"
        />
      </div>

      {/* Configuración general de captura */}
      <div className="grid gap-3 rounded-2xl border border-champagne/30 bg-white p-4 text-xs sm:grid-cols-2">
        <div>
          <label className="mb-1 block font-semibold text-emeraldDeep">
            Resolución máxima de exportación
          </label>
          <select
            value={settings.maxResolutionPx}
            onChange={(e) => updateSettings({ maxResolutionPx: Number(e.target.value) })}
            className="w-full rounded-xl border border-champagne/35 px-3 py-2"
          >
            <option value={1920}>1920 px (Recomendado móvil)</option>
            <option value={2560}>2560 px (Alta definición)</option>
          </select>
        </div>

        <div className="space-y-2 pt-1">
          <label className="flex cursor-pointer items-center gap-2 font-medium text-emeraldDeep">
            <input
              type="checkbox"
              checked={settings.allowDownloads}
              onChange={(e) => updateSettings({ allowDownloads: e.target.checked })}
              className="accent-emeraldDeep"
            />
            Permitir descarga/compartir con marco
          </label>
          <label className="flex cursor-pointer items-center gap-2 font-medium text-emeraldDeep">
            <input
              type="checkbox"
              checked={settings.allowFileFallback}
              onChange={(e) => updateSettings({ allowFileFallback: e.target.checked })}
              className="accent-emeraldDeep"
            />
            Permitir subir foto existente si falla cámara web
          </label>
        </div>
      </div>

      {/* Subir marco PNG transparente (ej. Canva) */}
      <div className="space-y-3 rounded-2xl border border-champagne/35 bg-ivory-soft p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
          Cargar marco PNG transparente (diseñado en Canva o Photoshop)
        </p>
        <div className="grid gap-2.5 sm:grid-cols-3">
          <input
            type="text"
            value={uploadName}
            onChange={(e) => setUploadName(e.target.value)}
            placeholder="Nombre del marco..."
            className="rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
          />
          <select
            value={uploadFormat}
            onChange={(e) => setUploadFormat(e.target.value as PhotoFormatId)}
            className="rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
          >
            {Object.values(PHOTO_FORMATS).map((fmt) => (
              <option key={fmt.id} value={fmt.id}>
                {fmt.label} ({fmt.width}×{fmt.height})
              </option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-semibold text-ivory hover:bg-emeraldDeep/90">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Validando PNG...' : 'Subir Marco PNG'}
            <input
              type="file"
              accept="image/png"
              onChange={(e) => void handleUploadPng(e)}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
        {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
      </div>

      {/* Lista de marcos del evento */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
            Marcos Configurados ({frames.length})
          </p>
          {settings.frames.length === 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => updateSettings({ frames })}
            >
              <Plus className="mr-1 h-3 w-3" /> Personalizar marcos base
            </Button>
          )}
        </div>

        {frames.map((f, idx) => (
          <div
            key={f.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-champagne/30 bg-white p-3 text-xs"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-emeraldDeep">{f.name}</span>
                <span className="rounded-full bg-ivory-muted px-2 py-0.5 text-[10px]">
                  {PHOTO_FORMATS[f.format].label}
                </span>
              </div>
              <input
                type="text"
                value={f.editableText}
                onChange={(e) =>
                  updateSettings({
                    frames: frames.map((item) =>
                      item.id === f.id ? { ...item, editableText: e.target.value } : item,
                    ),
                  })
                }
                placeholder="Texto del marco..."
                className="w-64 rounded-lg border border-champagne/30 px-2.5 py-1 text-[11px]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    frames: frames.map((item) =>
                      item.id === f.id ? { ...item, active: !item.active } : item,
                    ),
                  })
                }
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                  f.active
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {f.active && <Check className="h-3 w-3" />}
                {f.active ? 'Activo' : 'Inactivo'}
              </button>
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveFrame(idx, -1)}
                className="rounded-lg border border-champagne/30 p-1.5 disabled:opacity-35"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === frames.length - 1}
                onClick={() => moveFrame(idx, 1)}
                className="rounded-lg border border-champagne/30 p-1.5 disabled:opacity-35"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              {f.storagePath && (
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      frames: frames.filter((item) => item.id !== f.id),
                    })
                  }
                  className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

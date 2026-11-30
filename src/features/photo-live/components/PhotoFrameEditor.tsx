import { useEffect, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Copy,
  ImagePlus,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { uploadPrivatePhotoFrame } from '@/features/events/api/eventsApi';
import {
  listEventPhotoFrames,
  listReusablePhotoFrames,
  saveEventPhotoFrames,
  saveReusablePhotoFrame,
} from '@/features/photo-live/photoFramesApi';
import {
  FRAME_FAMILY_META,
  getDefaultFramesForEvent,
} from '@/features/photo-live/defaultFrames';
import { isSupabaseConfigured } from '@/lib/supabase';
import { validateTransparentPngFrame } from '@/features/photo-live/photoComposer';
import { FrameOverlay } from '@/features/photo-live/components/FrameOverlay';
import {
  PHOTO_FORMATS,
  type FrameFamily,
  type PhotoFormatId,
  type PhotoFrameDefinition,
  type PhotoLiveAvailability,
} from '@/features/photo-live/types';
import type { InvitationConfig } from '@/types/template.types';

interface PhotoFrameEditorProps {
  eventId: string;
  config: InvitationConfig;
  signedUrls?: Record<string, string>;
  onChange: (next: InvitationConfig) => void;
  onSignedUrlAdded: (path: string, url: string) => void;
}

export function PhotoFrameEditor({
  eventId,
  config,
  signedUrls = {},
  onChange,
  onSignedUrlAdded,
}: PhotoFrameEditorProps) {
  const settings = config.photoLive ?? {
    enabled: true,
    availability: 'always' as PhotoLiveAvailability,
    maxResolutionPx: 1920,
    allowFileFallback: true,
    allowDownloads: true,
    frames: [],
  };

  const defaultList = getDefaultFramesForEvent(config.eventType, config.honorees, {
    monogram: config.monogram,
    primaryColor: config.theme.primaryColor,
    accentColor: config.theme.accentColor,
  });

  const frames: PhotoFrameDefinition[] =
    settings.frames.length > 0
      ? (settings.frames as PhotoFrameDefinition[])
      : defaultList;

  const [selectedFrameId, setSelectedFrameId] = useState<string>(frames[0]?.id ?? '');
  const [testPhotoUrl, setTestPhotoUrl] = useState<string | null>(null);
  const [uploadFormat, setUploadFormat] = useState<PhotoFormatId>('portrait_3_4');
  const [uploadName, setUploadName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [savingDb, setSavingDb] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [reusableFrames, setReusableFrames] = useState<PhotoFrameDefinition[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isRealEvent = isSupabaseConfigured && Boolean(eventId) && !eventId.startsWith('demo-');

  useEffect(() => {
    if (!isRealEvent) return;
    let active = true;
    void Promise.all([
      listEventPhotoFrames(eventId).catch(() => []),
      listReusablePhotoFrames().catch(() => []),
    ]).then(([eventRows, reusableRows]) => {
      if (!active) return;
      setReusableFrames(reusableRows);
      if (eventRows.length > 0 && settings.frames.length === 0) {
        updateSettings({ frames: eventRows });
        setSelectedFrameId(eventRows[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, [eventId, isRealEvent]);

  const selectedFrame = frames.find((f) => f.id === selectedFrameId) ?? frames[0];

  useEffect(() => {
    return () => {
      if (testPhotoUrl && testPhotoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(testPhotoUrl);
      }
    };
  }, [testPhotoUrl]);

  const defaultSamplePhoto =
    testPhotoUrl ||
    (config.heroPhotoPath
      ? signedUrls[config.heroPhotoPath] ||
        (config.heroPhotoPath.startsWith('/') ? config.heroPhotoPath : undefined)
      : undefined) ||
    '/images/editorial/demo-xv-cover.jpg';

  const updateSettings = (patch: Partial<typeof settings>) => {
    onChange({
      ...config,
      photoLive: { ...settings, ...patch },
    });
  };

  const updateFrame = (id: string, patch: Partial<PhotoFrameDefinition>) => {
    updateSettings({
      frames: frames.map((item) => {
        if (item.id !== id) {
          return patch.isDefault ? { ...item, isDefault: false } : item;
        }
        const nextFormat = patch.format ?? item.format;
        const spec = PHOTO_FORMATS[nextFormat];
        return {
          ...item,
          ...patch,
          width: spec.width,
          height: spec.height,
        };
      }),
    });
  };

  const createNewFrame = (family: FrameFamily = 'signature') => {
    const newId = `frame-${Date.now()}`;
    const newFrame: PhotoFrameDefinition = {
      id: newId,
      name: `${FRAME_FAMILY_META[family].label} Nuevo`,
      format: 'portrait_3_4',
      width: PHOTO_FORMATS.portrait_3_4.width,
      height: PHOTO_FORMATS.portrait_3_4.height,
      storagePath: null,
      family,
      order: frames.length + 1,
      active: true,
      isDefault: false,
      safeArea: { topPct: 5, rightPct: 5, bottomPct: 12, leftPct: 5 },
      editableText: config.honorees || config.title,
      subtitleDate: 'Celebración',
      monogram: config.monogram || '',
      primaryColor: config.theme.primaryColor,
      accentColor: config.theme.accentColor,
      textPosition: 'bottom',
      version: 2,
    };
    updateSettings({ frames: [...frames, newFrame] });
    setSelectedFrameId(newId);
  };

  const duplicateFrame = (source: PhotoFrameDefinition) => {
    const newId = `frame-copy-${Date.now()}`;
    const copy: PhotoFrameDefinition = {
      ...source,
      id: newId,
      name: `${source.name} (Copia)`,
      isDefault: false,
      order: frames.length + 1,
    };
    updateSettings({ frames: [...frames, copy] });
    setSelectedFrameId(newId);
  };

  const handleTestPhotoPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (testPhotoUrl && testPhotoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(testPhotoUrl);
    }
    setTestPhotoUrl(URL.createObjectURL(file));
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
      const newId = `frame-${Date.now()}`;
      const newFrame: PhotoFrameDefinition = {
        id: newId,
        name: uploadName.trim() || file.name.replace(/\.png$/i, ''),
        eventId,
        format: uploadFormat,
        width: info.width,
        height: info.height,
        storagePath: uploaded.storagePath,
        order: frames.length + 1,
        active: true,
        isDefault: false,
        safeArea: { topPct: 5, rightPct: 5, bottomPct: 12, leftPct: 5 },
        editableText: config.honorees || config.title,
        version: 2,
      };
      updateSettings({ frames: [...frames, newFrame] });
      setSelectedFrameId(newId);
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

  const selectedSpec = PHOTO_FORMATS[selectedFrame.format];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-champagne/35 bg-ivory-soft p-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-emeraldDeep">
            <Camera className="h-4 w-4 text-champagne-dark" />
            Cámara personalizada y marcos de Aurevia Social
          </p>
          <p className="mt-0.5 text-[11px] text-graphite-muted">
            Personaliza las familias editoriales de tu evento o importa marcos PNG con fondo transparente.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-emeraldDeep">
          <input
            type="checkbox"
            checked={config.social?.cameraEnabled !== false && settings.enabled}
            onChange={(e) => {
              const checked = e.target.checked;
              onChange({
                ...config,
                photoLive: { ...settings, enabled: checked },
                social: config.social
                  ? { ...config.social, cameraEnabled: checked }
                  : config.social,
              });
            }}
            className="h-4 w-4 accent-emeraldDeep"
          />
          Habilitar cámara con marcos
        </label>
      </div>

      {/* Editor + Vista Previa con fotografía de prueba */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Lista y controles */}
        <div className="space-y-4 lg:col-span-7">
          {/* Disponibilidad y resolución */}
          <div className="grid gap-3 rounded-2xl border border-champagne/30 bg-white p-4 text-xs sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-emeraldDeep">
                Disponibilidad en invitación
              </label>
              <select
                value={settings.availability ?? 'always'}
                onChange={(e) =>
                  updateSettings({ availability: e.target.value as PhotoLiveAvailability })
                }
                className="w-full rounded-xl border border-champagne/35 px-3 py-2"
              >
                <option value="always">Antes, durante y después</option>
                <option value="before">Antes del evento</option>
                <option value="during">Solo durante el evento</option>
                <option value="after">Después del evento</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-emeraldDeep">
                Resolución de exportación
              </label>
              <select
                value={settings.maxResolutionPx}
                onChange={(e) => updateSettings({ maxResolutionPx: Number(e.target.value) })}
                className="w-full rounded-xl border border-champagne/35 px-3 py-2"
              >
                <option value={1920}>1920 px (Óptimo móvil)</option>
                <option value={2560}>2560 px (Alta definición)</option>
              </select>
            </div>
          </div>

          {/* Lista de marcos */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
                Marcos del evento ({frames.length})
              </p>
              <button
                type="button"
                onClick={() => createNewFrame('signature')}
                className="inline-flex items-center gap-1 rounded-full bg-emeraldDeep px-3.5 py-1.5 text-[11px] font-semibold text-ivory hover:bg-emeraldDeep/90"
              >
                <Plus className="h-3.5 w-3.5" />
                Nuevo marco
              </button>
            </div>

            {frames.map((f, idx) => {
              const selected = f.id === selectedFrame.id;
              return (
                <div
                  key={f.id}
                  onClick={() => setSelectedFrameId(f.id)}
                  className={`cursor-pointer rounded-2xl border p-3 text-xs transition ${
                    selected
                      ? 'border-emeraldDeep bg-emeraldDeep/5 shadow-sm'
                      : 'border-champagne/30 bg-white hover:border-champagne'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emeraldDeep">{f.name}</span>
                      <span className="rounded-full bg-ivory-muted px-2 py-0.5 text-[10px]">
                        {PHOTO_FORMATS[f.format].label}
                      </span>
                      {f.isDefault && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#B99A61]/25 px-2 py-0.5 text-[10px] font-bold text-[#826735]">
                          <Star className="h-2.5 w-2.5" /> Predeterminado
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateFrame(f.id, { active: !f.active });
                        }}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          f.active ? 'bg-emerald-100 text-emerald-900' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {f.active && <Check className="h-3 w-3" />}
                        {f.active ? 'Activo' : 'Oculto'}
                      </button>
                      <button
                        type="button"
                        title="Duplicar marco"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateFrame(f);
                        }}
                        className="rounded-lg border border-champagne/30 p-1.5 text-emeraldDeep hover:bg-ivory-soft"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveFrame(idx, -1);
                        }}
                        className="rounded-lg border border-champagne/30 p-1.5 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === frames.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveFrame(idx, 1);
                        }}
                        className="rounded-lg border border-champagne/30 p-1.5 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      {frames.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const remaining = frames.filter((item) => item.id !== f.id);
                            updateSettings({ frames: remaining });
                            if (selected && remaining[0]) setSelectedFrameId(remaining[0].id);
                          }}
                          className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Personalización del marco seleccionado */}
          {selectedFrame && !selectedFrame.storagePath && (
            <div className="grid gap-3 rounded-2xl border border-champagne/35 bg-white p-4 text-xs sm:grid-cols-2">
              <p className="font-bold uppercase tracking-wider text-emeraldDeep sm:col-span-2">
                Personalizar: {selectedFrame.name}
              </p>

              <div>
                <label className="mb-1 block font-semibold text-emeraldDeep">Familia</label>
                <select
                  value={selectedFrame.family ?? 'signature'}
                  onChange={(e) =>
                    updateFrame(selectedFrame.id, {
                      family: e.target.value as FrameFamily,
                      name: FRAME_FAMILY_META[e.target.value as FrameFamily].label,
                    })
                  }
                  className="w-full rounded-xl border border-champagne/35 px-3 py-2"
                >
                  {(Object.keys(FRAME_FAMILY_META) as FrameFamily[]).map((fam) => (
                    <option key={fam} value={fam}>
                      {FRAME_FAMILY_META[fam].label} — {FRAME_FAMILY_META[fam].badge}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-emeraldDeep">Formato</label>
                <select
                  value={selectedFrame.format}
                  onChange={(e) =>
                    updateFrame(selectedFrame.id, { format: e.target.value as PhotoFormatId })
                  }
                  className="w-full rounded-xl border border-champagne/35 px-3 py-2"
                >
                  {Object.values(PHOTO_FORMATS).map((fmt) => (
                    <option key={fmt.id} value={fmt.id}>
                      {fmt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-emeraldDeep">Nombre editable</label>
                <input
                  type="text"
                  value={selectedFrame.editableText}
                  onChange={(e) =>
                    updateFrame(selectedFrame.id, { editableText: e.target.value })
                  }
                  className="w-full rounded-xl border border-champagne/35 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-emeraldDeep">Fecha / Subtítulo</label>
                <input
                  type="text"
                  value={selectedFrame.subtitleDate ?? ''}
                  onChange={(e) =>
                    updateFrame(selectedFrame.id, { subtitleDate: e.target.value })
                  }
                  placeholder="14 de Febrero · 2026"
                  className="w-full rounded-xl border border-champagne/35 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-emeraldDeep">Monograma</label>
                <input
                  type="text"
                  value={selectedFrame.monogram ?? ''}
                  onChange={(e) =>
                    updateFrame(selectedFrame.id, { monogram: e.target.value })
                  }
                  placeholder="XV · I"
                  className="w-full rounded-xl border border-champagne/35 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-emeraldDeep">Posición de texto</label>
                <select
                  value={selectedFrame.textPosition ?? 'bottom'}
                  onChange={(e) =>
                    updateFrame(selectedFrame.id, {
                      textPosition: e.target.value as 'top' | 'bottom',
                    })
                  }
                  className="w-full rounded-xl border border-champagne/35 px-3 py-2"
                >
                  <option value="bottom">Inferior (Recomendado)</option>
                  <option value="top">Superior</option>
                </select>
              </div>

              <div className="flex items-center gap-4 sm:col-span-2">
                <label className="flex items-center gap-2 font-semibold text-emeraldDeep">
                  <span>Color acento</span>
                  <input
                    type="color"
                    value={selectedFrame.accentColor || config.theme.accentColor}
                    onChange={(e) =>
                      updateFrame(selectedFrame.id, { accentColor: e.target.value })
                    }
                    className="h-7 w-9 cursor-pointer rounded border border-champagne/40"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => updateFrame(selectedFrame.id, { isDefault: true })}
                  className="inline-flex items-center gap-1 rounded-full border border-champagne px-3 py-1.5 text-[11px] font-semibold text-emeraldDeep hover:bg-ivory-soft"
                >
                  <Star className="h-3 w-3" />
                  Usar como predeterminado
                </button>

                {isRealEvent && (
                  <button
                    type="button"
                    disabled={savingDb}
                    onClick={async () => {
                      setSavingDb(true);
                      setSaveFeedback(null);
                      try {
                        const saved = await saveReusablePhotoFrame(selectedFrame);
                        setReusableFrames((prev) => [saved, ...prev]);
                        setSaveFeedback(`"${saved.name}" guardado en marcos reutilizables.`);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'No se pudo guardar como reutilizable.');
                      } finally {
                        setSavingDb(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-emeraldDeep/25 px-3 py-1.5 text-[11px] font-semibold text-emeraldDeep hover:bg-ivory-soft"
                  >
                    <Copy className="h-3 w-3" />
                    Guardar como reutilizable
                  </button>
                )}
              </div>
            </div>
          )}

          {isRealEvent && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-champagne/35 bg-white p-3.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {reusableFrames.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const picked = reusableFrames.find((r) => r.id === e.target.value);
                      if (!picked) return;
                      const imported: PhotoFrameDefinition = {
                        ...picked,
                        id: `frame-imp-${Date.now()}`,
                        eventId,
                        order: frames.length + 1,
                        isDefault: false,
                      };
                      updateSettings({ frames: [...frames, imported] });
                      setSelectedFrameId(imported.id);
                      e.target.value = '';
                    }}
                    className="rounded-xl border border-champagne/35 bg-ivory-soft px-3 py-2 text-xs"
                  >
                    <option value="">Reutilizar marco de otro evento...</option>
                    {reusableFrames.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({PHOTO_FORMATS[r.format].label})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <button
                type="button"
                disabled={savingDb}
                onClick={async () => {
                  setSavingDb(true);
                  setSaveFeedback(null);
                  setError(null);
                  try {
                    const persisted = await saveEventPhotoFrames(eventId, frames);
                    updateSettings({ frames: persisted });
                    if (persisted[0]) setSelectedFrameId(persisted[0].id);
                    setSaveFeedback('Marcos guardados en PostgreSQL.');
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Error al guardar marcos.');
                  } finally {
                    setSavingDb(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-semibold text-ivory hover:bg-emeraldDeep/90 disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                {savingDb ? 'Guardando...' : 'Guardar marcos en base de datos'}
              </button>
            </div>
          )}

          {saveFeedback && (
            <p className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
              {saveFeedback}
            </p>
          )}

          {/* Cargar marco PNG transparente (Canva) */}
          <div className="space-y-3 rounded-2xl border border-champagne/35 bg-ivory-soft p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
              Cargar marco PNG transparente (Canva / Photoshop)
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
                    {fmt.label}
                  </option>
                ))}
              </select>
              <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-semibold text-ivory hover:bg-emeraldDeep/90">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Validando PNG...' : 'Subir PNG'}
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
        </div>

        {/* Columna derecha: Vista previa en tiempo real con fotografía de prueba */}
        <div className="space-y-3 lg:col-span-5">
          <div className="rounded-2xl border border-champagne/35 bg-[#0F201B] p-4 text-center text-[#FAF8F3]">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
              Vista previa del marco
            </p>
            <p className="mt-0.5 text-xs text-white/75">
              {selectedFrame.name} · {selectedSpec.label}
            </p>

            <div
              className="relative mx-auto mt-3 w-full max-w-[270px] overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl"
              style={{ aspectRatio: `${selectedSpec.width} / ${selectedSpec.height}` }}
            >
              <img
                src={defaultSamplePhoto}
                alt="Fotografía de prueba"
                className="h-full w-full object-cover"
              />
              <FrameOverlay
                frame={selectedFrame}
                framePngUrl={
                  selectedFrame.storagePath ? signedUrls[selectedFrame.storagePath] : undefined
                }
                theme={{
                  primaryColor: selectedFrame.primaryColor || config.theme.primaryColor,
                  accentColor: selectedFrame.accentColor || config.theme.accentColor,
                }}
              />
            </div>

            <label className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[11px] font-semibold text-white transition hover:bg-white/20">
              <ImagePlus className="h-3.5 w-3.5 text-[#D4AF37]" />
              Cargar fotografía de prueba (no se guarda en el álbum)
              <input
                type="file"
                accept="image/*"
                onChange={handleTestPhotoPick}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

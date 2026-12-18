import { useEffect, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Copy,
  ImagePlus,
  Layers,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { uploadPrivatePhotoFrame } from '@/features/events/api/eventsApi';
import {
  listEventPhotoFrames,
  listReusablePhotoFrames,
  saveEventPhotoFrames,
  assignPhotoFrameIds,
  saveReusablePhotoFrame,
} from '@/features/photo-live/photoFramesApi';
import { FRAME_FAMILY_META } from '@/features/photo-live/defaultFrames';
import {
  buildSocialKitFrames,
  getRequiredSlotCount,
  type SocialKitPhotoFormat,
} from '@/features/photo-live/socialFrameKit';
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
  onSaveDraft?: (config: InvitationConfig) => void | Promise<void>;
}

type EditorTabId = 'design' | 'customize' | 'format' | 'permissions';

const EDITOR_TABS: Array<{ id: EditorTabId; label: string; Icon: typeof Palette }> = [
  { id: 'design', label: 'Diseño', Icon: Layers },
  { id: 'customize', label: 'Personalización', Icon: Palette },
  { id: 'format', label: 'Formato', Icon: SlidersHorizontal },
  { id: 'permissions', label: 'Disponibilidad y permisos', Icon: ShieldCheck },
];

export function PhotoFrameEditor({
  eventId,
  config,
  signedUrls = {},
  onChange,
  onSignedUrlAdded,
  onSaveDraft,
}: PhotoFrameEditorProps) {
  const settings = config.photoLive ?? {
    enabled: true,
    availability: 'always' as PhotoLiveAvailability,
    maxResolutionPx: 1920,
    allowFileFallback: true,
    allowDownloads: true,
    frames: [],
  };

  const [kitFormat, setKitFormat] = useState<SocialKitPhotoFormat>('vertical_9_16');

  const officialKitFrames = buildSocialKitFrames(kitFormat, config.honorees || config.title, {
    primaryColor: config.theme.primaryColor,
    accentColor: config.theme.accentColor,
    includeNoFrame: false,
  });

  const savedFrames = (settings.frames ?? []) as PhotoFrameDefinition[];
  const savedById = new Map(savedFrames.map((f) => [f.id, f]));

  // Siempre incluir los 14 marcos oficiales del kit (aplicando overrides guardados por ID estable)
  // más cualquier marco personalizado o histórico del evento.
  const mergedKitFrames: PhotoFrameDefinition[] = officialKitFrames.map((kit) => {
    const saved = savedById.get(kit.id);
    if (!saved) return kit;
    return {
      ...kit,
      active: saved.active,
      isDefault: saved.isDefault,
      editableText: saved.editableText || kit.editableText,
    };
  });

  const kitIdSet = new Set(officialKitFrames.map((f) => f.id));
  const extraEventFrames = savedFrames.filter((f) => !kitIdSet.has(f.id));
  const frames: PhotoFrameDefinition[] = [...mergedKitFrames, ...extraEventFrames];

  const [activeTab, setActiveTab] = useState<EditorTabId>('design');
  const [selectedFrameId, setSelectedFrameId] = useState<string>(
    frames.find((f) => f.isDefault)?.id ?? frames[0]?.id ?? '',
  );
  const [testPhotoUrl, setTestPhotoUrl] = useState<string | null>(null);
  const [uploadFormat, setUploadFormat] = useState<PhotoFormatId>('portrait_3_4');
  const [uploadName, setUploadName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [savingDb, setSavingDb] = useState(false);
  const [hasPendingDbChanges, setHasPendingDbChanges] = useState(false);
  const [framesChanged, setFramesChanged] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [reusableFrames, setReusableFrames] = useState<PhotoFrameDefinition[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isRealEvent = isSupabaseConfigured && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(eventId);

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
        onChange({
          ...config,
          photoLive: { ...settings, frames: eventRows },
        });
        setSelectedFrameId(eventRows[0].id);
        setHasPendingDbChanges(false);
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
    setHasPendingDbChanges(true);
    if (patch.frames) setFramesChanged(true);
    setSaveFeedback(null);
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
      name: FRAME_FAMILY_META[family].label,
      format: family === 'photo_stories' ? 'vertical_9_16' : 'portrait_3_4',
      width: PHOTO_FORMATS[family === 'photo_stories' ? 'vertical_9_16' : 'portrait_3_4'].width,
      height: PHOTO_FORMATS[family === 'photo_stories' ? 'vertical_9_16' : 'portrait_3_4'].height,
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
      name: `${source.name.slice(0, 72)} (Copia)`,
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
        name: (uploadName.trim() || file.name.replace(/\.png$/i, '')).slice(0, 80),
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

  const selectedIndex = Math.max(0, frames.findIndex((f) => f.id === selectedFrame?.id));
  const selectedSpec = PHOTO_FORMATS[selectedFrame.format];

  return (
    <div className="space-y-5 pb-20">
      {/* Cabecera compacta + estado de cámara */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-champagne/35 bg-ivory-soft p-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-emeraldDeep">
            <Camera className="h-4 w-4 text-champagne-dark" aria-hidden="true" />
            Marcos y cámara de Aurevia Social
          </p>
          <p className="mt-0.5 text-[11px] text-graphite-muted">
            Heredan automáticamente los colores, monograma y tipografía de tu invitación.
          </p>
        </div>
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 rounded-full border border-champagne/40 bg-white px-4 py-1.5 text-xs font-semibold text-emeraldDeep">
          <input
            type="checkbox"
            checked={config.social?.cameraEnabled !== false && settings.enabled}
            onChange={(e) => {
              const checked = e.target.checked;
              setHasPendingDbChanges(true);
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
          Cámara activa
        </label>
      </div>

      {/* Carrusel visual rápido de marcos */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emeraldDeep">
              Marcos del evento ({frames.length})
            </p>
            <div className="inline-flex rounded-full border border-champagne/40 bg-ivory-soft p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setKitFormat('vertical_9_16')}
                className={`rounded-full px-2.5 py-0.5 font-semibold transition ${
                  kitFormat === 'vertical_9_16'
                    ? 'bg-emeraldDeep text-ivory'
                    : 'text-graphite-muted hover:text-emeraldDeep'
                }`}
              >
                Historia 9:16
              </button>
              <button
                type="button"
                onClick={() => setKitFormat('portrait_3_4')}
                className={`rounded-full px-2.5 py-0.5 font-semibold transition ${
                  kitFormat === 'portrait_3_4'
                    ? 'bg-emeraldDeep text-ivory'
                    : 'text-graphite-muted hover:text-emeraldDeep'
                }`}
              >
                Retrato 3:4
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => createNewFrame('signature')}
            className="inline-flex items-center gap-1 rounded-full bg-emeraldDeep px-3.5 py-1.5 text-[11px] font-semibold text-ivory transition hover:bg-emeraldDeep/90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Nuevo marco
          </button>
        </div>

        <div className="play-no-scrollbar flex items-stretch gap-2.5 overflow-x-auto pb-1">
          {frames.map((f) => {
            const selected = f.id === selectedFrame.id;
            const slotCount = getRequiredSlotCount(f);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedFrameId(f.id)}
                className={`flex min-w-[164px] shrink-0 items-center gap-2.5 rounded-2xl border p-2.5 text-left transition ${
                  selected
                    ? 'border-emeraldDeep bg-emeraldDeep text-ivory shadow-md'
                    : 'border-champagne/35 bg-white text-emeraldDeep hover:border-champagne'
                }`}
              >
                {f.kitThumbUrl && (
                  <img
                    src={f.kitThumbUrl}
                    alt={f.name}
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-10 shrink-0 rounded-lg bg-[#1A1816] object-contain"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        f.active ? 'bg-emerald-400' : 'bg-slate-300'
                      }`}
                      title={f.active ? 'Activo' : 'Oculto'}
                    />
                    {f.isDefault && (
                      <Star
                        className={`h-3 w-3 ${selected ? 'fill-[#E5C98B] text-[#E5C98B]' : 'fill-champagne text-champagne-dark'}`}
                        aria-label="Predeterminado"
                      />
                    )}
                  </div>
                  <p className="mt-1.5 truncate text-xs font-bold">{f.name}</p>
                  <p className={`text-[10px] ${selected ? 'text-ivory/75' : 'text-graphite-muted'}`}>
                    {f.kitFrameId
                      ? `${slotCount > 1 ? `${slotCount} fotos` : '1 foto'} · ${f.format === 'portrait_3_4' ? '3:4' : '9:16'}`
                      : PHOTO_FORMATS[f.format].label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Layout Mobile First: Vista previa siempre visible + Editor por pestañas */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Vista previa */}
        <div className="lg:order-2 lg:col-span-5">
          <div className="sticky top-4 rounded-3xl border border-champagne/35 bg-[#0F201B] p-4 text-center text-[#FAF8F3] shadow-lg">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
              Vista previa en vivo
            </p>
            <p className="mt-0.5 text-xs text-white/75">
              {selectedFrame.name} · {selectedSpec.label}
            </p>

            <div
              className="relative mx-auto mt-3 w-full max-w-[230px] overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl sm:max-w-[260px]"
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

            <label className="mt-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[11px] font-semibold text-white transition hover:bg-white/20">
              <ImagePlus className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
              Probar con otra foto
              <input
                type="file"
                accept="image/*"
                onChange={handleTestPhotoPick}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Pestañas compactas */}
        <div className="space-y-4 lg:order-1 lg:col-span-7">
          <div
            role="tablist"
            aria-label="Secciones del editor de marcos"
            className="play-no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-champagne/35 bg-ivory-soft p-1.5"
          >
            {EDITOR_TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-emeraldDeep text-ivory shadow-sm'
                      : 'text-emeraldDeep/80 hover:bg-white/70'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* ── PESTAÑA 1: DISEÑO ─────────────────────────────────────────────── */}
          {activeTab === 'design' && (
            <div className="space-y-4 rounded-2xl border border-champagne/35 bg-white p-4 text-xs sm:p-5">
              {/* Acciones rápidas del marco seleccionado */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-champagne/20 pb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateFrame(selectedFrame.id, { active: !selectedFrame.active })}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                      selectedFrame.active
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {selectedFrame.active && <Check className="h-3 w-3" />}
                    {selectedFrame.active ? 'Activo' : 'Oculto'}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateFrame(selectedFrame.id, { isDefault: true })}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
                      selectedFrame.isDefault
                        ? 'border-champagne bg-champagne/20 text-emeraldDeep'
                        : 'border-champagne/35 text-graphite-muted hover:text-emeraldDeep'
                    }`}
                  >
                    <Star className="h-3 w-3" />
                    {selectedFrame.isDefault ? 'Predeterminado' : 'Usar por defecto'}
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Duplicar"
                    onClick={() => duplicateFrame(selectedFrame)}
                    className="rounded-lg border border-champagne/30 p-2 text-emeraldDeep hover:bg-ivory-soft"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex === 0}
                    onClick={() => moveFrame(selectedIndex, -1)}
                    className="rounded-lg border border-champagne/30 p-2 disabled:opacity-35"
                    title="Mover antes"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex >= frames.length - 1}
                    onClick={() => moveFrame(selectedIndex, 1)}
                    className="rounded-lg border border-champagne/30 p-2 disabled:opacity-35"
                    title="Mover después"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  {frames.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const remaining = frames.filter((item) => item.id !== selectedFrame.id);
                        updateSettings({ frames: remaining });
                        if (remaining[0]) setSelectedFrameId(remaining[0].id);
                      }}
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                      title="Eliminar marco"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {!selectedFrame.storagePath ? (
                <div className="space-y-2.5">
                  <p className="font-bold uppercase tracking-wider text-emeraldDeep">
                    Familia editorial
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(Object.keys(FRAME_FAMILY_META) as FrameFamily[]).map((fam) => {
                      const meta = FRAME_FAMILY_META[fam];
                      const active = (selectedFrame.family ?? 'signature') === fam;
                      return (
                        <button
                          key={fam}
                          type="button"
                          onClick={() =>
                            updateFrame(selectedFrame.id, {
                              family: fam,
                              name: meta.label,
                            })
                          }
                          className={`rounded-2xl border p-3 text-left transition ${
                            active
                              ? 'border-emeraldDeep bg-emeraldDeep/5 shadow-sm'
                              : 'border-champagne/30 bg-ivory/40 hover:border-champagne'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-emeraldDeep">{meta.label}</span>
                            <span className="rounded-full bg-champagne/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-champagne-dark">
                              {meta.badge}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-graphite-muted">
                            {meta.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="rounded-xl bg-ivory-soft p-3 text-graphite-muted">
                  Este marco utiliza una plantilla PNG transparente importada. Puedes editar su nombre, formato o reemplazarlo desde Personalización.
                </p>
              )}
            </div>
          )}

          {/* ── PESTAÑA 2: PERSONALIZACIÓN ────────────────────────────────────── */}
          {activeTab === 'customize' && (
            <div className="space-y-4 rounded-2xl border border-champagne/35 bg-white p-4 text-xs sm:p-5">
              {!selectedFrame.storagePath && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-emeraldDeep">
                      Nombre del marco
                    </label>
                    <input
                      type="text"
                      value={selectedFrame.name}
                      maxLength={80}
                      onChange={(e) => updateFrame(selectedFrame.id, { name: e.target.value })}
                      className="w-full rounded-xl border border-champagne/35 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-emeraldDeep">
                      Posición del texto
                    </label>
                    <select
                      value={selectedFrame.textPosition ?? 'bottom'}
                      onChange={(e) =>
                        updateFrame(selectedFrame.id, {
                          textPosition: e.target.value as 'top' | 'bottom',
                        })
                      }
                      className="w-full rounded-xl border border-champagne/35 px-3 py-2"
                    >
                      <option value="bottom">Inferior (no cubre rostros)</option>
                      <option value="top">Superior</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-emeraldDeep">
                      Nombres / Título
                    </label>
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
                    <label className="mb-1 block font-semibold text-emeraldDeep">
                      Fecha / Subtítulo
                    </label>
                    <input
                      type="text"
                      value={selectedFrame.subtitleDate ?? ''}
                      onChange={(e) =>
                        updateFrame(selectedFrame.id, { subtitleDate: e.target.value })
                      }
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
                      className="w-full rounded-xl border border-champagne/35 px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <div>
                      <label className="mb-1 block font-semibold text-emeraldDeep">Principal</label>
                      <input
                        type="color"
                        value={selectedFrame.primaryColor || config.theme.primaryColor}
                        onChange={(e) =>
                          updateFrame(selectedFrame.id, { primaryColor: e.target.value })
                        }
                        className="h-9 w-14 cursor-pointer rounded-lg border border-champagne/35"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-emeraldDeep">Acento</label>
                      <input
                        type="color"
                        value={selectedFrame.accentColor || config.theme.accentColor}
                        onChange={(e) =>
                          updateFrame(selectedFrame.id, { accentColor: e.target.value })
                        }
                        className="h-9 w-14 cursor-pointer rounded-lg border border-champagne/35"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateFrame(selectedFrame.id, {
                          primaryColor: config.theme.primaryColor,
                          accentColor: config.theme.accentColor,
                        })
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-champagne/35 px-3 text-[11px] font-medium text-emeraldDeep hover:bg-ivory-soft"
                    >
                      <RotateCcw className="h-3 w-3" /> Heredar
                    </button>
                  </div>
                </div>
              )}

              {/* Importar PNG transparente Canva / Photoshop */}
              <div className="space-y-2.5 border-t border-champagne/20 pt-4">
                <p className="font-bold uppercase tracking-wider text-emeraldDeep">
                  Importar marco PNG transparente (Canva / Photoshop)
                </p>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    value={uploadName}
                    onChange={(e) => setUploadName(e.target.value)}
                    placeholder="Nombre del marco..."
                    className="rounded-xl border border-champagne/35 px-3 py-2"
                  />
                  <select
                    value={uploadFormat}
                    onChange={(e) => setUploadFormat(e.target.value as PhotoFormatId)}
                    className="rounded-xl border border-champagne/35 px-3 py-2"
                  >
                    {Object.values(PHOTO_FORMATS).map((fmt) => (
                      <option key={fmt.id} value={fmt.id}>
                        {fmt.label}
                      </option>
                    ))}
                  </select>
                  <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 font-semibold text-ivory hover:bg-emeraldDeep/90">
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
              </div>

              {isRealEvent && (
                <div className="flex flex-wrap items-center gap-2 border-t border-champagne/20 pt-3">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!selectedFrame) return;
                      try {
                        await saveReusablePhotoFrame(selectedFrame);
                        const rows = await listReusablePhotoFrames();
                        setReusableFrames(rows);
                        setSaveFeedback('Guardado en biblioteca reutilizable.');
                      } catch {
                        setError('No se pudo guardar en biblioteca reutilizable.');
                      }
                    }}
                    className="rounded-full border border-champagne/45 bg-ivory-soft px-3.5 py-2 font-semibold text-emeraldDeep hover:bg-ivory-muted"
                  >
                    Guardar en biblioteca reutilizable
                  </button>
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
                      className="rounded-xl border border-champagne/35 bg-ivory-soft px-3 py-2"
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
              )}
            </div>
          )}

          {/* ── PESTAÑA 3: FORMATO ────────────────────────────────────────────── */}
          {activeTab === 'format' && (
            <div className="space-y-4 rounded-2xl border border-champagne/35 bg-white p-4 text-xs sm:p-5">
              <div>
                <p className="mb-2 font-bold uppercase tracking-wider text-emeraldDeep">
                  Proporción del marco
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {Object.values(PHOTO_FORMATS).map((fmt) => {
                    const active = selectedFrame.format === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => updateFrame(selectedFrame.id, { format: fmt.id })}
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-emeraldDeep bg-emeraldDeep text-ivory'
                            : 'border-champagne/35 bg-ivory/40 text-emeraldDeep hover:border-champagne'
                        }`}
                      >
                        <p className="font-bold">{fmt.label}</p>
                        <p className={`text-[10px] ${active ? 'text-ivory/75' : 'text-graphite-muted'}`}>
                          {fmt.width} × {fmt.height} px
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-champagne/20 pt-4">
                <label className="mb-1.5 block font-semibold text-emeraldDeep">
                  Resolución de exportación
                </label>
                <select
                  value={settings.maxResolutionPx}
                  onChange={(e) => updateSettings({ maxResolutionPx: Number(e.target.value) })}
                  className="w-full rounded-xl border border-champagne/35 px-3 py-2.5"
                >
                  <option value={1920}>1920 px (Óptimo móvil)</option>
                  <option value={2560}>2560 px (Alta definición)</option>
                </select>
              </div>
            </div>
          )}

          {/* ── PESTAÑA 4: DISPONIBILIDAD Y PERMISOS ─────────────────────────── */}
          {activeTab === 'permissions' && (
            <div className="space-y-4 rounded-2xl border border-champagne/35 bg-white p-4 text-xs sm:p-5">
              <div>
                <label className="mb-1.5 block font-semibold text-emeraldDeep">
                  Disponibilidad en invitación
                </label>
                <select
                  value={settings.availability ?? 'always'}
                  onChange={(e) =>
                    updateSettings({ availability: e.target.value as PhotoLiveAvailability })
                  }
                  className="w-full rounded-xl border border-champagne/35 px-3 py-2.5"
                >
                  <option value="always">Antes, durante y después</option>
                  <option value="before">Antes del evento</option>
                  <option value="during">Solo el día del evento</option>
                  <option value="after">Después del evento</option>
                </select>
              </div>

              <div className="space-y-2.5 border-t border-champagne/20 pt-4">
                <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-champagne/25 bg-ivory/40 px-3.5 py-2">
                  <span className="font-medium text-emeraldDeep">
                    Permitir descarga de fotos con marco
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.allowDownloads !== false}
                    onChange={(e) => updateSettings({ allowDownloads: e.target.checked })}
                    className="h-4 w-4 accent-emeraldDeep"
                  />
                </label>
                <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-champagne/25 bg-ivory/40 px-3.5 py-2">
                  <span className="font-medium text-emeraldDeep">
                    Permitir elegir fotografía desde galería del teléfono
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.allowFileFallback !== false}
                    onChange={(e) => updateSettings({ allowFileFallback: e.target.checked })}
                    className="h-4 w-4 accent-emeraldDeep"
                  />
                </label>
              </div>
            </div>
          )}

          {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
          {saveFeedback && (
            <p className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
              {saveFeedback}
            </p>
          )}
        </div>
      </div>

      {/* Barra inferior persistente de guardado */}
      {onSaveDraft && (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9C8B3] bg-[#FFFDFA]/95 px-4 py-3 text-[#342D27] shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                hasPendingDbChanges ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              aria-hidden="true"
            />
            <span>
              {hasPendingDbChanges
                ? 'Cambios pendientes por guardar'
                : 'Marcos sincronizados'}
            </span>
          </div>
          <button
            type="button"
            disabled={savingDb || !hasPendingDbChanges}
            onClick={async () => {
              setSavingDb(true);
              setSaveFeedback(null);
              setError(null);
              try {
                let next = { ...config, photoLive: settings };
                if (isRealEvent && framesChanged) {
                  const withIds = assignPhotoFrameIds(frames);
                  const selectedIndex = frames.findIndex((frame) => frame.id === selectedFrameId);
                  if (withIds[selectedIndex]) setSelectedFrameId(withIds[selectedIndex].id);
                  next = { ...config, photoLive: { ...settings, frames: withIds } };
                  onChange(next);
                  const persisted = await saveEventPhotoFrames(eventId, withIds);
                  next = { ...config, photoLive: { ...settings, frames: persisted } };
                  onChange(next);
                  setFramesChanged(false);
                }
                await onSaveDraft(next);
                setHasPendingDbChanges(false);
                setSaveFeedback(isRealEvent ? 'Borrador guardado. Publica la invitación para aplicar los cambios a invitados.' : 'Cambios guardados en local.');
              } catch (err) {
                const detail = err as { code?: string; message?: string } | null;
                setError(detail?.message ? `${detail.code ? `[${detail.code}] ` : ''}${detail.message}` : 'Error al guardar marcos.');
              } finally {
                setSavingDb(false);
              }
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-champagne px-5 py-2 text-xs font-bold text-[#14261F] transition hover:brightness-105 disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {savingDb ? 'Guardando…' : 'Guardar marcos'}
          </button>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FolderOpen,
  ImagePlus,
  Monitor,
  Palette,
  Play,
  Plus,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  AudioStudioPanel,
  MotionStudioPanel,
  ReusableDesignsPanel,
  UniversalStylePanel,
} from '@/features/editor/CreativeStudioPanels';
import { LinkStudioPanel } from '@/features/editor/LinkStudioPanel';
import { MediaLibraryModal } from '@/features/editor/MediaLibraryModal';
import { PhotoFrameEditor } from '@/features/photo-live/components/PhotoFrameEditor';
import { PlayV2StudioPanel } from '@/features/play-v2/components/PlayV2StudioPanel';
import { AssistantAndRsvpEditor } from '@/features/editor/AssistantAndRsvpEditor';
import type { EnabledModules } from '@/types/event.types';
import {
  deletePrivateAssetByPath,
  listEventAssetsWithSignedUrls,
  uploadPrivateEventAsset,
} from '@/features/events/api/eventsApi';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import { slugify } from '@/lib/utils';
import {
  SECTION_LABELS,
  TEMPLATE_PRESETS,
  type AnimationStyle,
  type InvitationConfig,
  type SectionId,
  type TemplateId,
} from '@/types/template.types';

interface EventVisualEditorProps {
  eventId: string;
  userId: string;
  slug: string;
  onSlugChange: (nextSlug: string) => void;
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
  signedUrls: Record<string, string>;
  onSignedUrlAdded: (path: string, url: string) => void;
  onSignedUrlRemoved: (path: string) => void;
  enabledModules?: EnabledModules;
  focusPlayRequestTick?: number;
  isDirty?: boolean;
  onSaveDraft?: (nextConfig?: InvitationConfig, summary?: string) => void;
}

type EditorSubTab =
  | 'identity'
  | 'template'
  | 'motion'
  | 'audio'
  | 'photo_live'
  | 'play_v2'
  | 'assistant_rsvp'
  | 'links'
  | 'location'
  | 'schedule'
  | 'media'
  | 'sections'
  | 'designs';

const FONT_HEADING_OPTIONS = [
  'Cormorant Garamond',
  'Cinzel',
  'Playfair Display',
  'Georgia',
];

const FONT_BODY_OPTIONS = ['Montserrat', 'Inter', 'system-ui'];

export function EventVisualEditor({
  eventId,
  userId,
  slug,
  onSlugChange,
  config,
  onChange,
  signedUrls,
  onSignedUrlAdded,
  onSignedUrlRemoved,
  enabledModules = {
    rsvp: true,
    tables: true,
    gallery: true,
    guestbook: true,
    big_screen: true,
    games: false,
  },
  focusPlayRequestTick = 0,
  isDirty = false,
  onSaveDraft,
}: EventVisualEditorProps) {
  const [subTab, setSubTab] = useState<EditorSubTab>(() =>
    focusPlayRequestTick > 0 ? 'play_v2' : 'identity',
  );

  useEffect(() => {
    if (focusPlayRequestTick > 0) {
      setSubTab('play_v2');
    }
  }, [focusPlayRequestTick]);
  const [viewportMode, setViewportMode] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  const [forceShowIntro, setForceShowIntro] = useState(false);
  const [mediaLibOpen, setMediaLibOpen] = useState(false);
  const [mediaAssets, setMediaAssets] = useState<Awaited<ReturnType<typeof listEventAssetsWithSignedUrls>>>([]);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const openMediaLibrary = async () => {
    setMediaLibOpen(true);
    try {
      const list = await listEventAssetsWithSignedUrls(eventId);
      setMediaAssets(list);
    } catch {
      setMediaAssets([]);
    }
  };

  function applyTemplatePreset(templateId: TemplateId) {
    const preset = TEMPLATE_PRESETS[templateId];
    onChange({
      ...config,
      templateId,
      eventType: preset.suggestedEventType,
      theme: { ...preset.theme },
    });
  }

  async function handleAssetUpload(
    e: ChangeEvent<HTMLInputElement>,
    slot: 'hero_cover' | 'brand_logo' | 'gallery_image',
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMediaError(null);
    setUploadingSlot(slot);
    try {
      const uploaded = await uploadPrivateEventAsset(eventId, userId, file, slot);
      if (uploaded.signedUrl) {
        onSignedUrlAdded(uploaded.storage_path, uploaded.signedUrl);
      }

      if (slot === 'hero_cover') {
        if (config.heroPhotoPath) {
          await deletePrivateAssetByPath(eventId, config.heroPhotoPath).catch(() => undefined);
          onSignedUrlRemoved(config.heroPhotoPath);
        }
        onChange({ ...config, heroPhotoPath: uploaded.storage_path });
      } else if (slot === 'brand_logo') {
        if (config.logoPath) {
          await deletePrivateAssetByPath(eventId, config.logoPath).catch(() => undefined);
          onSignedUrlRemoved(config.logoPath);
        }
        onChange({ ...config, logoPath: uploaded.storage_path });
      } else if (slot === 'gallery_image') {
        if (config.galleryPhotos.length >= 12) {
          throw new Error('Máximo 12 fotografías en la galería de portada.');
        }
        onChange({
          ...config,
          galleryPhotos: [
            ...config.galleryPhotos,
            {
              id: crypto.randomUUID(),
              storagePath: uploaded.storage_path,
              caption: '',
            },
          ],
        });
      }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Error al procesar y subir imagen.');
    } finally {
      setUploadingSlot(null);
    }
  }

  async function removeHeroOrLogo(kind: 'hero' | 'logo') {
    const targetPath = kind === 'hero' ? config.heroPhotoPath : config.logoPath;
    if (!targetPath) return;
    await deletePrivateAssetByPath(eventId, targetPath).catch(() => undefined);
    onSignedUrlRemoved(targetPath);
    onChange({
      ...config,
      heroPhotoPath: kind === 'hero' ? null : config.heroPhotoPath,
      logoPath: kind === 'logo' ? null : config.logoPath,
    });
  }

  async function removeGalleryItem(photoId: string, storagePath: string) {
    await deletePrivateAssetByPath(eventId, storagePath).catch(() => undefined);
    onSignedUrlRemoved(storagePath);
    onChange({
      ...config,
      galleryPhotos: config.galleryPhotos.filter((p) => p.id !== photoId),
    });
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= config.sections.length) return;
    const copy = [...config.sections];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onChange({ ...config, sections: copy });
  }

  function toggleSection(id: SectionId) {
    onChange({
      ...config,
      sections: config.sections.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s,
      ),
    });
  }

  function addScheduleItem() {
    onChange({
      ...config,
      schedule: [
        ...config.schedule,
        { id: `sch-${Date.now()}`, time: '20:00', title: 'Nuevo Momento', description: '' },
      ],
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* PANEL DE CONFIGURACIÓN (SE EXPANDE A 12 COLUMNAS EN AUREVIA PLAY PARA NAVEGACIÓN LATERAL INTERNA) */}
      <div className={`space-y-4 ${subTab === 'play_v2' ? 'lg:col-span-12' : 'lg:col-span-7'}`}>
        <Card className="p-4 sm:p-6">
          <div className="mb-5 flex gap-1.5 overflow-x-auto border-b border-champagne/25 pb-3">
            {(
              [
                { id: 'identity', label: 'Identidad & Textos' },
                { id: 'template', label: 'Estilo & Colores' },
                { id: 'motion', label: 'Apertura & Movimiento' },
                { id: 'audio', label: 'Música & Sonido' },
                { id: 'photo_live', label: 'Marcos fotográficos' },
                { id: 'play_v2', label: 'Aurevia Play' },
                { id: 'assistant_rsvp', label: 'Asistente & RSVP' },
                { id: 'links', label: 'Enlaces & QR' },
                { id: 'media', label: 'Fotos & Recursos' },
                { id: 'location', label: 'Lugar & Regalos' },
                { id: 'schedule', label: 'Cronograma' },
                { id: 'sections', label: 'Secciones' },
                { id: 'designs', label: 'Plantillas' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                  subTab === t.id
                    ? 'bg-emeraldDeep text-ivory'
                    : 'bg-ivory-soft text-graphite-muted hover:text-emeraldDeep'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* SUBTAB 1: IDENTIDAD */}
          {subTab === 'identity' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Homenajeados *"
                  value={config.honorees}
                  onChange={(e) => onChange({ ...config, honorees: e.target.value })}
                  placeholder="Sofía & Sebastián"
                />
                <Input
                  label="Título del Evento *"
                  value={config.title}
                  onChange={(e) => onChange({ ...config, title: e.target.value })}
                  placeholder="Nuestra Boda"
                />
                <Input
                  label="Subtítulo"
                  value={config.subtitle}
                  onChange={(e) => onChange({ ...config, subtitle: e.target.value })}
                />
                <Input
                  label="Monograma / Iniciales"
                  value={config.monogram}
                  onChange={(e) => onChange({ ...config, monogram: e.target.value })}
                  placeholder="S & S"
                />
                <Input
                  label="Slug Público (URL)"
                  value={slug}
                  onChange={(e) => onSlugChange(slugify(e.target.value))}
                  hint={`Ruta pública: /e/${slug}`}
                />
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                    Categoría / Tipo de Evento
                  </label>
                  <select
                    value={config.templateCategory ?? config.eventType}
                    onChange={(e) => {
                      const val = e.target.value as NonNullable<InvitationConfig['templateCategory']>;
                      const dbType =
                        val === 'baby_shower' || val === 'graduation' ? 'other' : val;
                      onChange({
                        ...config,
                        templateCategory: val,
                        eventType: dbType,
                      });
                    }}
                    className="w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2.5 text-sm"
                  >
                    <option value="wedding">Boda</option>
                    <option value="quinceanera">XV Años</option>
                    <option value="birthday_vip">Cumpleaños VIP</option>
                    <option value="baby_shower">Baby Shower</option>
                    <option value="graduation">Graduación</option>
                    <option value="corporate">Corporativo</option>
                  </select>
                </div>
                {(config.templateCategory === 'baby_shower' ||
                  config.templateCategory === 'graduation' ||
                  config.templateCategory === 'corporate') && (
                  <div className="space-y-3 rounded-2xl border border-champagne/35 bg-ivory-soft p-4 sm:col-span-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
                      Detalles Editables de Categoría
                    </p>
                    {config.templateCategory === 'baby_shower' && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          label="Nombre del Bebé"
                          value={config.categoryMeta?.babyName ?? ''}
                          onChange={(e) =>
                            onChange({
                              ...config,
                              categoryMeta: { ...config.categoryMeta, babyName: e.target.value },
                            })
                          }
                        />
                        <Input
                          label="Padres o Anfitriones"
                          value={config.categoryMeta?.parentsNames ?? ''}
                          onChange={(e) =>
                            onChange({
                              ...config,
                              categoryMeta: { ...config.categoryMeta, parentsNames: e.target.value },
                            })
                          }
                        />
                        <div className="sm:col-span-2">
                          <Input
                            label="Actividades del Baby Shower"
                            value={config.categoryMeta?.activitiesNote ?? ''}
                            onChange={(e) =>
                              onChange({
                                ...config,
                                categoryMeta: { ...config.categoryMeta, activitiesNote: e.target.value },
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                    {config.templateCategory === 'graduation' && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          label="Carrera o Logro"
                          value={config.categoryMeta?.degreeOrAchievement ?? ''}
                          onChange={(e) =>
                            onChange({
                              ...config,
                              categoryMeta: {
                                ...config.categoryMeta,
                                degreeOrAchievement: e.target.value,
                              },
                            })
                          }
                        />
                        <Input
                          label="Institución"
                          value={config.categoryMeta?.institutionName ?? ''}
                          onChange={(e) =>
                            onChange({
                              ...config,
                              categoryMeta: {
                                ...config.categoryMeta,
                                institutionName: e.target.value,
                              },
                            })
                          }
                        />
                        <div className="sm:col-span-2">
                          <Input
                            label="Dedicatoria Familiar"
                            value={config.categoryMeta?.familyDedication ?? ''}
                            onChange={(e) =>
                              onChange({
                                ...config,
                                categoryMeta: {
                                  ...config.categoryMeta,
                                  familyDedication: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                    {config.templateCategory === 'corporate' && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          label="Empresa Organizadora"
                          value={config.categoryMeta?.companyName ?? ''}
                          onChange={(e) =>
                            onChange({
                              ...config,
                              categoryMeta: { ...config.categoryMeta, companyName: e.target.value },
                            })
                          }
                        />
                        <Input
                          label="Texto del Botón Principal (CTA)"
                          value={config.categoryMeta?.ctaLabel ?? ''}
                          onChange={(e) =>
                            onChange({
                              ...config,
                              categoryMeta: { ...config.categoryMeta, ctaLabel: e.target.value },
                            })
                          }
                        />
                        <Input
                          label="Correo de Contacto"
                          value={config.categoryMeta?.contactEmail ?? ''}
                          onChange={(e) =>
                            onChange({
                              ...config,
                              categoryMeta: { ...config.categoryMeta, contactEmail: e.target.value },
                            })
                          }
                        />
                        <Input
                          label="Sitio Web Oficial"
                          value={config.categoryMeta?.officialWebsite ?? ''}
                          onChange={(e) =>
                            onChange({
                              ...config,
                              categoryMeta: {
                                ...config.categoryMeta,
                                officialWebsite: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    )}
                  </div>
                )}
                <Input
                  label="Fecha y Hora"
                  type="datetime-local"
                  value={config.eventDate ? config.eventDate.slice(0, 16) : ''}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      eventDate: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                />
                <Input
                  label="Zona Horaria"
                  value={config.timezone}
                  onChange={(e) => onChange({ ...config, timezone: e.target.value })}
                />
              </div>

              <div className="space-y-3 border-t border-champagne/25 pt-4">
                <Input
                  label="Título Mensaje de Bienvenida"
                  value={config.customMessages.welcomeTitle}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      customMessages: { ...config.customMessages, welcomeTitle: e.target.value },
                    })
                  }
                />
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                    Mensaje / Descripción Personalizada
                  </label>
                  <textarea
                    rows={3}
                    value={config.customMessages.welcomeBody}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        customMessages: { ...config.customMessages, welcomeBody: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3.5 py-2.5 text-sm focus:border-champagne focus:outline-none"
                  />
                </div>
                <Input
                  label="Nota de Cierre (Footer)"
                  value={config.customMessages.footerNote}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      customMessages: { ...config.customMessages, footerNote: e.target.value },
                    })
                  }
                />
              </div>
            </div>
          )}

          {/* SUBTAB 2: PLANTILLA & DISEÑO */}
          {subTab === 'template' && (
            <div className="space-y-6">
              <UniversalStylePanel config={config} onChange={onChange} />
              <div className="border-t border-champagne/25 pt-4">
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-emeraldDeep">
                  Ajuste Fino de Plantilla Base, Colores y Tipografía
                </p>
              </div>
              <div>
                <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
                  <Palette className="h-3.5 w-3.5 text-champagne-dark" />
                  Seleccionar Plantilla Base
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {(['luxury_classic', 'royal_emerald', 'golden_night', 'xv_glam'] as const).map((tid) => {
                    const preset = TEMPLATE_PRESETS[tid];
                    const active = config.templateId === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => applyTemplatePreset(tid)}
                        className={`rounded-2xl border p-3.5 text-left transition ${
                          active
                            ? 'border-champagne bg-champagne-light/40 ring-2 ring-champagne/30'
                            : 'border-champagne/30 bg-ivory-soft hover:border-champagne'
                        }`}
                      >
                        <div className="mb-2 flex gap-1">
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: preset.theme.backgroundColor }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: preset.theme.primaryColor }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: preset.theme.accentColor }}
                          />
                        </div>
                        <p className="text-xs font-bold text-emeraldDeep">{preset.name}</p>
                        <p className="text-[10px] font-semibold text-champagne-dark">
                          {preset.occasion}
                        </p>
                        <p className="mt-1 text-[10px] leading-snug text-graphite-muted">
                          {preset.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-champagne/25 pt-4 sm:grid-cols-3">
                {(
                  [
                    { key: 'primaryColor', label: 'Color Principal' },
                    { key: 'secondaryColor', label: 'Color Secundario' },
                    { key: 'accentColor', label: 'Acento / Dorado' },
                    { key: 'backgroundColor', label: 'Fondo General' },
                    { key: 'surfaceColor', label: 'Fondo Tarjetas' },
                    { key: 'textColor', label: 'Color Textos' },
                  ] as const
                ).map((c) => (
                  <label
                    key={c.key}
                    className="flex items-center justify-between rounded-xl border border-champagne/35 bg-ivory-soft px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-emeraldDeep">{c.label}</span>
                    <input
                      type="color"
                      value={config.theme[c.key]}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          theme: { ...config.theme, [c.key]: e.target.value },
                        })
                      }
                      className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>
                ))}
              </div>

              <div className="grid gap-3 border-t border-champagne/25 pt-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                    Tipografía Títulos
                  </label>
                  <select
                    value={config.theme.fontHeading}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        theme: { ...config.theme, fontHeading: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2 text-xs"
                  >
                    {FONT_HEADING_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                    Tipografía Textos
                  </label>
                  <select
                    value={config.theme.fontBody}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        theme: { ...config.theme, fontBody: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2 text-xs"
                  >
                    {FONT_BODY_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                    Animación
                  </label>
                  <select
                    value={config.animationStyle}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        animationStyle: e.target.value as AnimationStyle,
                      })
                    }
                    className="w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2 text-xs"
                  >
                    <option value="subtle_fade">Desvanecimiento Sutil</option>
                    <option value="editorial_reveal">Revelado Editorial</option>
                    <option value="gold_shimmer">Brillo Dorado Sutil</option>
                    <option value="none">Sin Animación</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 3: LUGAR, VESTIMENTA & REGALOS */}
          {subTab === 'location' && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Nombre del Salón / Lugar"
                  value={config.location.venueName}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      location: { ...config.location, venueName: e.target.value },
                    })
                  }
                />
                <Input
                  label="Dirección"
                  value={config.location.address}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      location: { ...config.location, address: e.target.value },
                    })
                  }
                />
                <Input
                  label="URL Google Maps"
                  value={config.location.googleMapsUrl}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      location: { ...config.location, googleMapsUrl: e.target.value },
                    })
                  }
                  placeholder="https://maps.google.com/..."
                />
                <Input
                  label="URL Waze"
                  value={config.location.wazeUrl}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      location: { ...config.location, wazeUrl: e.target.value },
                    })
                  }
                  placeholder="https://waze.com/..."
                />
              </div>

              <div className="grid gap-3 border-t border-champagne/25 pt-4 sm:grid-cols-2">
                <Input
                  label="Código de Vestimenta (Título)"
                  value={config.dressCode.title}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      dressCode: { ...config.dressCode, title: e.target.value },
                    })
                  }
                />
                <Input
                  label="Colores Sugeridos / Reservados"
                  value={config.dressCode.paletteNotes}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      dressCode: { ...config.dressCode, paletteNotes: e.target.value },
                    })
                  }
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Descripción Dress Code"
                    value={config.dressCode.description}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        dressCode: { ...config.dressCode, description: e.target.value },
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid gap-3 border-t border-champagne/25 pt-4 sm:grid-cols-2">
                <Input
                  label="Título Regalos / Sobres"
                  value={config.giftInfo.title}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      giftInfo: { ...config.giftInfo, title: e.target.value },
                    })
                  }
                />
                <Input
                  label="Nota Adicional (Cuenta / Cofre)"
                  value={config.giftInfo.note}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      giftInfo: { ...config.giftInfo, note: e.target.value },
                    })
                  }
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Descripción de Regalos"
                    value={config.giftInfo.description}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        giftInfo: { ...config.giftInfo, description: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 4: CRONOGRAMA */}
          {subTab === 'schedule' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-graphite-muted">
                  Define el itinerario oficial de tu evento:
                </p>
                <Button variant="outline" size="sm" onClick={addScheduleItem}>
                  <Plus className="h-3.5 w-3.5" />
                  Agregar Hito
                </Button>
              </div>

              {config.schedule.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid gap-2.5 rounded-xl border border-champagne/35 bg-ivory-soft p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-3">
                    <Input
                      label="Hora"
                      value={item.time}
                      onChange={(e) => {
                        const next = [...config.schedule];
                        next[idx] = { ...item, time: e.target.value };
                        onChange({ ...config, schedule: next });
                      }}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      label="Actividad"
                      value={item.title}
                      onChange={(e) => {
                        const next = [...config.schedule];
                        next[idx] = { ...item, title: e.target.value };
                        onChange({ ...config, schedule: next });
                      }}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      label="Detalle"
                      value={item.description}
                      onChange={(e) => {
                        const next = [...config.schedule];
                        next[idx] = { ...item, description: e.target.value };
                        onChange({ ...config, schedule: next });
                      }}
                    />
                  </div>
                  <div className="flex items-end justify-end sm:col-span-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        onChange({
                          ...config,
                          schedule: config.schedule.filter((s) => s.id !== item.id),
                        })
                      }
                      className="text-red-700 hover:bg-red-50"
                      title="Eliminar"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SUBTAB 5: FOTOS & RECURSOS EN STORAGE PRIVADO */}
          {subTab === 'media' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-champagne/35 bg-ivory-soft p-3.5">
                <div>
                  <p className="text-xs font-bold text-emeraldDeep">
                    Biblioteca Centralizada de Recursos
                  </p>
                  <p className="text-[11px] text-graphite-muted">
                    Explora los archivos privados del evento y el catálogo editorial.
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => void openMediaLibrary()}>
                  <FolderOpen className="mr-1.5 h-3.5 w-3.5" />
                  Abrir Media Library
                </Button>
              </div>
              <div className="rounded-xl border border-champagne/40 bg-ivory-soft p-3 text-xs text-graphite-muted">
                Todas las imágenes se optimizan automáticamente en el navegador para móviles y se guardan en el bucket privado{' '}
                <code className="font-mono font-semibold">aurevia-private</code> (acceso mediante URLs firmadas).
              </div>

              {mediaError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                  {mediaError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Portada Hero */}
                <div className="rounded-2xl border border-champagne/35 bg-white p-4">
                  <p className="text-xs font-bold text-emeraldDeep">Fotografía de Portada</p>
                  <div className="my-3 aspect-[4/3] overflow-hidden rounded-xl border border-champagne/30 bg-ivory-soft">
                    {config.heroPhotoPath && signedUrls[config.heroPhotoPath] ? (
                      <img
                        src={signedUrls[config.heroPhotoPath]}
                        alt="Portada"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[11px] text-graphite-muted">
                        Sin fotografía cargada
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emeraldDeep px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-ivory hover:bg-emeraldDeep-soft">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {uploadingSlot === 'hero_cover' ? 'Optimizando...' : 'Cargar / Reemplazar'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleAssetUpload(e, 'hero_cover')}
                        className="hidden"
                      />
                    </label>
                    {config.heroPhotoPath && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void removeHeroOrLogo('hero')}
                        className="text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Logotipo / Monograma */}
                <div className="rounded-2xl border border-champagne/35 bg-white p-4">
                  <p className="text-xs font-bold text-emeraldDeep">Logotipo / Monograma (Imagen)</p>
                  <div className="my-3 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-champagne/30 bg-ivory-soft p-3">
                    {config.logoPath && signedUrls[config.logoPath] ? (
                      <img
                        src={signedUrls[config.logoPath]}
                        alt="Logotipo"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[11px] text-graphite-muted">
                        Usando monograma de texto ({config.monogram || '—'})
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emeraldDeep px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-ivory hover:bg-emeraldDeep-soft">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {uploadingSlot === 'brand_logo' ? 'Optimizando...' : 'Cargar Logo'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleAssetUpload(e, 'brand_logo')}
                        className="hidden"
                      />
                    </label>
                    {config.logoPath && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void removeHeroOrLogo('logo')}
                        className="text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Galería de Invitación */}
              <div className="border-t border-champagne/25 pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-bold text-emeraldDeep">
                    Galería de Portada ({config.galleryPhotos.length}/12)
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-champagne bg-white px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-emeraldDeep hover:bg-ivory-muted">
                    <ImagePlus className="h-3.5 w-3.5" />
                    {uploadingSlot === 'gallery_image' ? 'Subiendo...' : 'Añadir Foto'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleAssetUpload(e, 'gallery_image')}
                      className="hidden"
                    />
                  </label>
                </div>

                {config.galleryPhotos.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {config.galleryPhotos.map((item) => (
                      <div
                        key={item.id}
                        className="overflow-hidden rounded-xl border border-champagne/35 bg-ivory-soft"
                      >
                        <div className="aspect-square bg-stone-200">
                          {signedUrls[item.storagePath] && (
                            <img
                              src={signedUrls[item.storagePath]}
                              alt={item.caption}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-1 p-2">
                          <input
                            type="text"
                            placeholder="Pie de foto..."
                            value={item.caption}
                            onChange={(e) =>
                              onChange({
                                ...config,
                                galleryPhotos: config.galleryPhotos.map((g) =>
                                  g.id === item.id ? { ...g, caption: e.target.value } : g,
                                ),
                              })
                            }
                            className="w-full rounded border border-champagne/30 bg-white px-2 py-1 text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => void removeGalleryItem(item.id, item.storagePath)}
                            className="p-1 text-red-700 hover:text-red-900"
                            title="Eliminar foto"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUBTAB: MOTION STUDIO */}
          {subTab === 'motion' && (
            <MotionStudioPanel
              config={config}
              onChange={onChange}
              onReplayIntro={() => setForceShowIntro(true)}
            />
          )}

          {/* SUBTAB: AUDIO STUDIO */}
          {subTab === 'audio' && (
            <AudioStudioPanel
              eventId={eventId}
              config={config}
              signedUrls={signedUrls}
              onSignedUrlAdded={onSignedUrlAdded}
              onChange={onChange}
            />
          )}

          {/* SUBTAB: PHOTO LIVE & MARCOS */}
          {subTab === 'photo_live' && (
            <PhotoFrameEditor
              eventId={eventId}
              config={config}
              onChange={onChange}
              onSignedUrlAdded={onSignedUrlAdded}
            />
          )}

          {/* SUBTAB: ASISTENTE, NAVEGACIÓN Y RSVP */}
          {subTab === 'assistant_rsvp' && (
            <AssistantAndRsvpEditor config={config} onChange={onChange} />
          )}

          {/* SUBTAB: LINK STUDIO */}
          {subTab === 'links' && (
            <LinkStudioPanel
              eventId={eventId}
              userId={userId}
              slug={slug}
              onSlugChange={onSlugChange}
              config={config}
              onChange={onChange}
              enabledModules={enabledModules}
              signedUrls={signedUrls}
              onSignedUrlAdded={onSignedUrlAdded}
            />
          )}

          {/* SUBTAB: PLANTILLAS REUTILIZABLES */}
          {subTab === 'designs' && (
            <ReusableDesignsPanel config={config} onChange={onChange} />
          )}

          {/* SUBTAB 6: SECCIONES Y ORDEN */}
          {subTab === 'sections' && (
            <div className="space-y-2.5">
              <p className="mb-3 flex items-center gap-1.5 text-xs text-graphite-muted">
                <Sparkles className="h-3.5 w-3.5 text-champagne-dark" />
                Activa, desactiva y ordena las secciones visibles en tu invitación:
              </p>
              {config.sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="flex items-center justify-between rounded-xl border border-champagne/35 bg-ivory-soft px-3.5 py-2.5"
                >
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={() => toggleSection(sec.id)}
                      className="h-4 w-4 accent-emeraldDeep"
                    />
                    <span className="text-xs font-bold text-emeraldDeep">
                      {SECTION_LABELS[sec.id]}
                    </span>
                  </label>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className="rounded-lg border border-champagne/30 bg-white p-1.5 text-emeraldDeep disabled:opacity-35"
                      title="Subir"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === config.sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className="rounded-lg border border-champagne/30 bg-white p-1.5 text-emeraldDeep disabled:opacity-35"
                      title="Bajar"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SUBTAB: AUREVIA PLAY SIGNATURE EXPERIENCE */}
          {subTab === 'play_v2' && (
            <PlayV2StudioPanel
              config={config}
              onChange={onChange}
              mode="studio"
              slug={slug}
              enabledModules={enabledModules}
              isDirty={isDirty}
              onSaveDraft={onSaveDraft}
            />
          )}
        </Card>
      </div>

      {/* VISTA PREVIA EN TIEMPO REAL DE INVITACIÓN (SE OCULTA EN PLAY V2 PORQUE TIENE SU PROPIO PREVIEW INTERNO) */}
      {subTab !== 'play_v2' && (
      <div className="lg:col-span-5">
        <div className="sticky top-20 rounded-3xl border border-champagne/40 bg-white p-4 shadow-luxury">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-champagne/25 pb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
              Preview Studio
            </span>

            <div className="flex items-center gap-2">
              {config.motion?.introType && config.motion.introType !== 'none' && (
                <button
                  type="button"
                  onClick={() => setForceShowIntro(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-champagne/50 bg-ivory-soft px-2.5 py-1 text-[10px] font-bold text-emeraldDeep hover:bg-ivory-muted"
                >
                  <Play className="h-3 w-3 text-champagne-dark" />
                  Apertura
                </button>
              )}

              <div className="flex rounded-full bg-ivory-muted p-0.5">
                <button
                  type="button"
                  onClick={() => setViewportMode('mobile')}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold transition ${
                    viewportMode === 'mobile'
                      ? 'bg-emeraldDeep text-ivory'
                      : 'text-graphite-muted'
                  }`}
                >
                  <Smartphone className="h-3 w-3" />
                  Móvil
                </button>
                <button
                  type="button"
                  onClick={() => setViewportMode('tablet')}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold transition ${
                    viewportMode === 'tablet'
                      ? 'bg-emeraldDeep text-ivory'
                      : 'text-graphite-muted'
                  }`}
                >
                  <Tablet className="h-3 w-3" />
                  iPad
                </button>
                <button
                  type="button"
                  onClick={() => setViewportMode('desktop')}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold transition ${
                    viewportMode === 'desktop'
                      ? 'bg-emeraldDeep text-ivory'
                      : 'text-graphite-muted'
                  }`}
                >
                  <Monitor className="h-3 w-3" />
                  PC
                </button>
              </div>
            </div>
          </div>

          <div
            className={`mx-auto max-h-[75vh] overflow-y-auto rounded-[28px] border-4 border-graphite shadow-inner transition-all ${
              viewportMode === 'mobile'
                ? 'max-w-[375px]'
                : viewportMode === 'tablet'
                  ? 'max-w-[540px]'
                  : 'w-full'
            }`}
          >
            <UniversalInvitationRenderer
              config={config}
              signedUrls={signedUrls}
              viewportMode={viewportMode === 'mobile' ? 'mobile' : 'desktop'}
              isDraftPreview
              forceShowIntro={forceShowIntro}
              onIntroDismissed={() => setForceShowIntro(false)}
            />
          </div>
        </div>
      </div>
      )}

      <MediaLibraryModal
        open={mediaLibOpen}
        onClose={() => setMediaLibOpen(false)}
        privateAssets={mediaAssets}
        referencedPaths={[
          config.heroPhotoPath ?? '',
          config.logoPath ?? '',
          ...config.galleryPhotos.map((g) => g.storagePath),
        ].filter(Boolean)}
        onSelectPrivateAsset={(path) => onChange({ ...config, heroPhotoPath: path })}
      />
    </div>
  );
}

import { useState, type ChangeEvent } from 'react';
import {
  Check,
  Download,
  Music,
  Palette,
  Play,
  Sparkles,
  Square,
  Upload,
  Wand2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { uploadPrivateAudioAsset } from '@/features/events/api/eventsApi';
import { INTRO_CATALOG } from '@/features/templates/components/EventIntroOverlay';
import { audioManager } from '@/lib/audioManager';
import {
  getPresetsByCategory,
  STYLE_CATEGORY_LABELS,
  type StyleCategoryGroup,
  type StylePresetId,
  UNIVERSAL_STYLE_LIST,
} from '@/lib/stylePresets';
import { getShowcaseByPreset } from '@/features/templates/data/newCategoryTemplates';
import type { InvitationConfig } from '@/types/template.types';

/* ─────────────────────────────────────────────────────────────────────────────
 * 1. PANEL DE ESTILOS UNIVERSALES E IDENTIDAD VISUAL
 * ───────────────────────────────────────────────────────────────────────────── */
export function UniversalStylePanel({
  config,
  onChange,
}: {
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
}) {
  const identity = config.identity ?? {
    buttonStyle: 'pill',
    cardStyle: 'elevated',
    texture: 'none',
    ornamentStyle: 'classic',
    backgroundPattern: 'solid',
  };

  const [selectedCategory, setSelectedCategory] = useState<StyleCategoryGroup>(() => {
    const current = UNIVERSAL_STYLE_LIST.find((p) => p.id === config.stylePresetId);
    return current?.categoryGroup ?? 'baby_shower';
  });

  const categoryPresets = getPresetsByCategory(selectedCategory);

  const applyPreset = (presetId: StylePresetId) => {
    const preset = UNIVERSAL_STYLE_LIST.find((p) => p.id === presetId);
    if (!preset) return;
    const showcase = getShowcaseByPreset(presetId);
    onChange({
      ...config,
      stylePresetId: preset.id,
      templateId: preset.baseTemplateId,
      templateCategory: preset.templateCategory,
      categoryMeta: config.categoryMeta ?? showcase?.config.categoryMeta,
      theme: { ...preset.theme },
      identity: { ...preset.identity },
      motion: {
        ...(config.motion ?? {
          introFirstVisitOnly: true,
          introDurationMs: 2800,
          introHeadline: '',
          titleReveal: 'fade',
          photoMotion: 'soft_zoom',
          particlesEnabled: true,
          particlesDensity: 'low',
          lightingIntensity: 'soft',
          sectionTransition: 'fade',
          buttonAnimation: 'lift',
          confettiEnabled: true,
          parallaxEnabled: false,
        }),
        introType: preset.recommendedMotion.introType,
        particlesType: preset.recommendedMotion.particlesType,
        particlesEnabled: preset.recommendedMotion.particlesType !== 'none',
        lightingEffect: preset.recommendedMotion.lightingEffect,
        lightingColor: preset.recommendedMotion.lightingColor,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emeraldDeep">
          <Palette className="h-3.5 w-3.5 text-champagne-dark" />
          Estilos y Plantillas por Categoría ({UNIVERSAL_STYLE_LIST.length} Colecciones)
        </p>

        <div className="flex flex-wrap gap-1.5">
          {(['baby_shower', 'graduation', 'corporate', 'wedding_xv'] as const).map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setSelectedCategory(group)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
                selectedCategory === group
                  ? 'bg-emeraldDeep text-ivory shadow-sm'
                  : 'border border-champagne/35 bg-ivory-soft text-emeraldDeep hover:border-champagne'
              }`}
            >
              {STYLE_CATEGORY_LABELS[group]}
            </button>
          ))}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {categoryPresets.map((preset) => {
            const active = config.stylePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`flex items-start justify-between gap-2 rounded-2xl border p-3 text-left transition ${
                  active
                    ? 'border-emeraldDeep bg-emeraldDeep/5 shadow-sm'
                    : 'border-champagne/30 bg-ivory-soft hover:border-champagne'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.theme.backgroundColor }}
                    />
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: preset.theme.primaryColor }}
                    />
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: preset.theme.accentColor }}
                    />
                    <span className="text-xs font-bold text-emeraldDeep">{preset.name}</span>
                  </div>
                  <p className="text-[11px] leading-snug text-graphite-muted">{preset.subtitle}</p>
                  <p className="text-[10px] font-semibold text-champagne-dark">
                    {preset.occasionHint}
                  </p>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-emeraldDeep" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Personalización fina de acabado visual */}
      <div className="grid gap-3 rounded-2xl border border-champagne/30 bg-ivory-soft p-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
            Estilo de botones
          </label>
          <select
            value={identity.buttonStyle}
            onChange={(e) =>
              onChange({
                ...config,
                identity: {
                  ...identity,
                  buttonStyle: e.target.value as 'pill' | 'editorial' | 'outline_gold',
                },
              })
            }
            className="w-full rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
          >
            <option value="pill">Redondeado suave (Pill)</option>
            <option value="editorial">Editorial clásico</option>
            <option value="outline_gold">Borde dorado elegante</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
            Estilo de tarjetas
          </label>
          <select
            value={identity.cardStyle}
            onChange={(e) =>
              onChange({
                ...config,
                identity: {
                  ...identity,
                  cardStyle: e.target.value as 'elevated' | 'bordered' | 'glass',
                },
              })
            }
            className="w-full rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
          >
            <option value="elevated">Elevada con sombra suave</option>
            <option value="bordered">Marco fino editorial</option>
            <option value="glass">Translúcida (Glass)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
            Textura de fondo
          </label>
          <select
            value={identity.texture}
            onChange={(e) =>
              onChange({
                ...config,
                identity: {
                  ...identity,
                  texture: e.target.value as 'none' | 'linen' | 'silk' | 'marble',
                },
              })
            }
            className="w-full rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
          >
            <option value="none">Liso limpio</option>
            <option value="silk">Seda suave</option>
            <option value="linen">Lino artesanal</option>
            <option value="marble">Mármol sutil</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
            Ornamentos decorativos
          </label>
          <select
            value={identity.ornamentStyle}
            onChange={(e) =>
              onChange({
                ...config,
                identity: {
                  ...identity,
                  ornamentStyle: e.target.value as 'classic' | 'botanical' | 'geometric' | 'minimal',
                },
              })
            }
            className="w-full rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
          >
            <option value="classic">Clásico marfil y oro</option>
            <option value="botanical">Botánico sutil</option>
            <option value="geometric">Geométrico de gala</option>
            <option value="minimal">Minimalista sin ornamentos</option>
          </select>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 2. MOTION STUDIO PANEL (APERTURAS + PARTÍCULAS + ILUMINACIÓN)
 * ───────────────────────────────────────────────────────────────────────────── */
export function MotionStudioPanel({
  config,
  onChange,
  onReplayIntro,
}: {
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
  onReplayIntro: () => void;
}) {
  const motion = config.motion ?? {
    introType: 'none',
    introFirstVisitOnly: true,
    introDurationMs: 2800,
    introHeadline: '',
    titleReveal: 'fade',
    photoMotion: 'soft_zoom',
    particlesEnabled: false,
    particlesType: 'none',
    particlesDensity: 'low',
    lightingEffect: 'ambient_glow',
    lightingColor: '#B99A61',
    lightingIntensity: 'soft',
    sectionTransition: 'fade',
    buttonAnimation: 'lift',
    confettiEnabled: true,
    parallaxEnabled: false,
  };

  const patchMotion = (patch: Partial<typeof motion>) => {
    onChange({ ...config, motion: { ...motion, ...patch } });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emeraldDeep">
            <Wand2 className="h-3.5 w-3.5 text-champagne-dark" />
            Apertura Cinematográfica
          </p>
          <p className="text-[11px] text-graphite-muted">
            Elige cómo se presenta la invitación al abrir el enlace. Siempre incluye botón para omitir.
          </p>
        </div>
        {motion.introType !== 'none' && (
          <Button type="button" size="sm" variant="outline" onClick={onReplayIntro}>
            <Play className="mr-1 h-3 w-3" />
            Probar apertura
          </Button>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {INTRO_CATALOG.map((item) => {
          const active = motion.introType === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => patchMotion({ introType: item.id })}
              className={`rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-emeraldDeep bg-emeraldDeep/5'
                  : 'border-champagne/30 bg-ivory-soft hover:border-champagne'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emeraldDeep">
                  {item.code !== '—' ? `${item.code}. ` : ''}
                  {item.label}
                </span>
                {active && <Check className="h-3.5 w-3.5 text-emeraldDeep" />}
              </div>
              <p className="mt-1 text-[11px] leading-snug text-graphite-muted">
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      {motion.introType !== 'none' && (
        <div className="grid gap-3 rounded-2xl border border-champagne/30 bg-ivory-soft p-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
              Texto de apertura (opcional)
            </label>
            <input
              type="text"
              value={motion.introHeadline}
              onChange={(e) => patchMotion({ introHeadline: e.target.value })}
              placeholder={config.honorees || 'Ej. Valeria & Alejandro'}
              className="w-full rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
              Duración: {(motion.introDurationMs / 1000).toFixed(1)}s
            </label>
            <input
              type="range"
              min={1200}
              max={6000}
              step={200}
              value={motion.introDurationMs}
              onChange={(e) => patchMotion({ introDurationMs: Number(e.target.value) })}
              className="w-full accent-emeraldDeep"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-emeraldDeep sm:col-span-2">
            <input
              type="checkbox"
              checked={motion.introFirstVisitOnly}
              onChange={(e) => patchMotion({ introFirstVisitOnly: e.target.checked })}
              className="h-4 w-4 accent-emeraldDeep"
            />
            Mostrar la apertura únicamente en la primera visita del invitado
          </label>
        </div>
      )}

      {/* Iluminación y Partículas */}
      <div className="space-y-3 rounded-2xl border border-champagne/30 bg-ivory-soft p-4">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emeraldDeep">
          <Sparkles className="h-3.5 w-3.5 text-champagne-dark" />
          Iluminación y Partículas
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
              Iluminación ambiental
            </label>
            <select
              value={motion.lightingEffect}
              onChange={(e) =>
                patchMotion({
                  lightingEffect: e.target.value as typeof motion.lightingEffect,
                })
              }
              className="w-full rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
            >
              <option value="none">Sin iluminación extra</option>
              <option value="ambient_glow">Resplandor cálido (Ambient Glow)</option>
              <option value="cinematic_light">Haces de luz (Cinematic Light)</option>
              <option value="silk_motion">Movimiento de seda (Silk Motion)</option>
              <option value="crystal_light">Reflejos cristalinos (Crystal Light)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
              Partículas flotantes
            </label>
            <select
              value={motion.particlesEnabled ? motion.particlesType : 'none'}
              onChange={(e) => {
                const val = e.target.value as typeof motion.particlesType;
                patchMotion({
                  particlesEnabled: val !== 'none',
                  particlesType: val,
                });
              }}
              className="w-full rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
            >
              <option value="none">Desactivadas</option>
              <option value="golden_dust">Polvo dorado (Golden Dust)</option>
              <option value="petals">Pétalos blancos (Petal Flow)</option>
              <option value="bokeh">Luces desenfocadas (Golden Bokeh)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
              Transición entre secciones
            </label>
            <select
              value={motion.sectionTransition}
              onChange={(e) =>
                patchMotion({
                  sectionTransition: e.target.value as typeof motion.sectionTransition,
                })
              }
              className="w-full rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
            >
              <option value="fade">Aparición suave (Fade)</option>
              <option value="slide">Deslizamiento editorial</option>
              <option value="scale">Acercamiento sutil</option>
              <option value="none">Sin animación</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
              Cantidad de partículas
            </label>
            <select
              value={motion.particlesDensity}
              onChange={(e) =>
                patchMotion({
                  particlesDensity: e.target.value as 'low' | 'medium' | 'high',
                })
              }
              className="w-full rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
            >
              <option value="low">Discreta (Recomendado móvil)</option>
              <option value="medium">Equilibrada</option>
              <option value="high">Intensa</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 3. AUDIO STUDIO PANEL (MÚSICA + SUBIDA A SUPABASE STORAGE + PREVIEW)
 * ───────────────────────────────────────────────────────────────────────────── */
export function AudioStudioPanel({
  eventId,
  config,
  signedUrls,
  onSignedUrlAdded,
  onChange,
}: {
  eventId: string;
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  onSignedUrlAdded: (path: string, url: string) => void;
  onChange: (next: InvitationConfig) => void;
}) {
  const audio = config.audio ?? {
    enabled: false,
    trackId: null,
    customTrackPath: null,
    customTrackName: null,
    volume: 0.35,
    loop: true,
    fadeIn: true,
    fadeOut: true,
    introSoundEnabled: true,
    awardSoundEnabled: true,
    countdownSoundEnabled: true,
  };

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);

  const patchAudio = (patch: Partial<typeof audio>) => {
    onChange({ ...config, audio: { ...audio, ...patch } });
  };

  const handleAudioUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const res = await uploadPrivateAudioAsset(eventId, file);
      if (res.signedUrl) onSignedUrlAdded(res.storagePath, res.signedUrl);
      patchAudio({
        enabled: true,
        customTrackPath: res.storagePath,
        customTrackName: res.fileName,
        trackId: null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir el archivo de audio.');
    } finally {
      setUploading(false);
    }
  };

  const previewUrl = audio.customTrackPath ? signedUrls[audio.customTrackPath] : undefined;

  const togglePreview = async () => {
    if (!previewUrl) return;
    if (previewPlaying) {
      audioManager.pause(true);
      setPreviewPlaying(false);
    } else {
      const ok = await audioManager.play(previewUrl, {
        volume: audio.volume,
        loop: audio.loop,
        fadeIn: audio.fadeIn,
      });
      setPreviewPlaying(ok);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-champagne/35 bg-ivory-soft p-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold text-emeraldDeep">
            <Music className="h-4 w-4 text-champagne-dark" />
            Música Ambiental en la Invitación
          </p>
          <p className="text-[11px] text-graphite-muted">
            Nunca suena automáticamente sin interacción del invitado. Siempre incluye botón de silenciar.
          </p>
        </div>
        <input
          type="checkbox"
          checked={audio.enabled}
          onChange={(e) => patchAudio({ enabled: e.target.checked })}
          className="h-4 w-4 accent-emeraldDeep"
        />
      </div>

      <div className="space-y-3 rounded-2xl border border-champagne/35 bg-white p-4">
        <p className="text-xs font-bold text-emeraldDeep">
          Subir pista musical autorizada (MP3, OGG o WAV · máx. 8 MB)
        </p>
        <p className="text-[11px] text-graphite-muted">
          El archivo se guarda de forma privada y segura en Supabase Storage para este evento.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-semibold text-ivory hover:bg-emeraldDeep/90">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Subiendo audio...' : 'Elegir archivo de audio'}
            <input
              type="file"
              accept="audio/mpeg,audio/mp3,audio/ogg,audio/wav"
              onChange={(e) => void handleAudioUpload(e)}
              disabled={uploading}
              className="hidden"
            />
          </label>

          {audio.customTrackName && (
            <span className="rounded-full bg-ivory-muted px-3 py-1 text-xs font-semibold text-emeraldDeep">
              {audio.customTrackName}
            </span>
          )}

          {previewUrl && (
            <Button type="button" size="sm" variant="outline" onClick={() => void togglePreview()}>
              {previewPlaying ? (
                <>
                  <Square className="mr-1 h-3 w-3" /> Detener
                </>
              ) : (
                <>
                  <Play className="mr-1 h-3 w-3" /> Escuchar vista previa
                </>
              )}
            </Button>
          )}
        </div>

        {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
      </div>

      <div className="grid gap-3 rounded-2xl border border-champagne/35 bg-ivory-soft p-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
            Volumen inicial: {Math.round(audio.volume * 100)}%
          </label>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={audio.volume}
            onChange={(e) => patchAudio({ volume: Number(e.target.value) })}
            className="w-full accent-emeraldDeep"
          />
        </div>

        <div className="space-y-2 text-xs text-emeraldDeep">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={audio.loop}
              onChange={(e) => patchAudio({ loop: e.target.checked })}
              className="h-4 w-4 accent-emeraldDeep"
            />
            Repetición continua suave
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={audio.fadeIn}
              onChange={(e) => patchAudio({ fadeIn: e.target.checked })}
              className="h-4 w-4 accent-emeraldDeep"
            />
            Entrada y salida gradual (Fade)
          </label>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 4. PLANTILLAS REUTILIZABLES (GUARDAR / APLICAR / EXPORTAR SIN DATOS PRIVADOS)
 * ───────────────────────────────────────────────────────────────────────────── */
const SAVED_DESIGNS_KEY = 'aurevia_saved_style_templates_v1';

interface SavedDesignTemplate {
  id: string;
  name: string;
  createdAt: string;
  stylePresetId?: InvitationConfig['stylePresetId'];
  templateId: InvitationConfig['templateId'];
  theme: InvitationConfig['theme'];
  identity?: InvitationConfig['identity'];
  motion?: InvitationConfig['motion'];
}

export function ReusableDesignsPanel({
  config,
  onChange,
}: {
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
}) {
  const [designName, setDesignName] = useState('');
  const [designs, setDesigns] = useState<SavedDesignTemplate[]>(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_DESIGNS_KEY);
      return raw ? (JSON.parse(raw) as SavedDesignTemplate[]) : [];
    } catch {
      return [];
    }
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  const persist = (next: SavedDesignTemplate[]) => {
    setDesigns(next);
    try {
      window.localStorage.setItem(SAVED_DESIGNS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const saveCurrentDesign = () => {
    const cleanName = designName.trim() || `Diseño ${config.stylePresetId || config.templateId}`;
    const tpl: SavedDesignTemplate = {
      id: `tpl-${Date.now()}`,
      name: cleanName,
      createdAt: new Date().toLocaleDateString(),
      stylePresetId: config.stylePresetId,
      templateId: config.templateId,
      theme: { ...config.theme },
      identity: config.identity ? { ...config.identity } : undefined,
      motion: config.motion ? { ...config.motion, introHeadline: '' } : undefined,
    };
    persist([tpl, ...designs]);
    setDesignName('');
    setFeedback('Estilo guardado sin datos personales ni fotografías privadas. Ya puedes reutilizarlo en cualquier evento.');
  };

  const applyDesign = (tpl: SavedDesignTemplate) => {
    onChange({
      ...config,
      stylePresetId: tpl.stylePresetId,
      templateId: tpl.templateId,
      theme: { ...tpl.theme },
      identity: tpl.identity ? { ...tpl.identity } : config.identity,
      motion: tpl.motion ? { ...tpl.motion } : config.motion,
    });
    setFeedback(`Estilo "${tpl.name}" aplicado a este borrador.`);
  };

  const exportJson = () => {
    const payload: SavedDesignTemplate = {
      id: `export-${Date.now()}`,
      name: config.title || 'Diseño AUREVIA',
      createdAt: new Date().toISOString(),
      stylePresetId: config.stylePresetId,
      templateId: config.templateId,
      theme: config.theme,
      identity: config.identity,
      motion: config.motion ? { ...config.motion, introHeadline: '' } : undefined,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurevia-estilo-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-champagne/35 bg-ivory-soft p-4 space-y-3">
        <p className="text-xs font-bold text-emeraldDeep">
          Guardar diseño actual como plantilla reutilizable
        </p>
        <p className="text-[11px] text-graphite-muted">
          Guarda colores, tipografías, texturas, apertura y animaciones. Nunca copia invitados, fotos privadas ni resultados.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={designName}
            onChange={(e) => setDesignName(e.target.value)}
            placeholder="Ej. XV Esmeralda Gala"
            className="flex-1 rounded-xl border border-champagne/35 bg-white px-3 py-2 text-xs"
          />
          <Button type="button" size="sm" onClick={saveCurrentDesign}>
            Guardar estilo
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={exportJson}>
            <Download className="mr-1 h-3.5 w-3.5" />
            Exportar JSON
          </Button>
        </div>
        {feedback && <p className="text-xs font-semibold text-emeraldDeep">{feedback}</p>}
      </div>

      {designs.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
            Mis Estilos Guardados ({designs.length})
          </p>
          {designs.map((d) => (
            <div
              key={d.id}
              className="flex items-center justify-between rounded-xl border border-champagne/30 bg-white px-4 py-2.5 text-xs"
            >
              <div>
                <p className="font-bold text-emeraldDeep">{d.name}</p>
                <p className="text-[10px] text-graphite-muted">Guardado el {d.createdAt}</p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => applyDesign(d)}>
                Aplicar a este evento
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

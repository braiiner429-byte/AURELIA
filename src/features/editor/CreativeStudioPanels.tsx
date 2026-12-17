import { useEffect, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  Eye,
  Music,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import {
  AMBIENT_EFFECT_CATALOG, AmbientSceneLayer, resolveEffectiveAmbientEffects,
} from '@/components/cinematic/AmbientSceneLayer';
import { Button } from '@/components/ui/Button';
import {
  deletePrivateAudioAsset,
  uploadPrivateAudioAsset,
} from '@/features/events/api/eventsApi';
import { OPENING_COLLECTION, isCollectionOpening } from '@/features/templates/components/openings/openingCatalog';
import { SignatureSceneControls } from './SignatureSceneControls';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import { audioManager } from '@/lib/audioManager';
import {
  COLLECTION_CATEGORY_LABELS,
  COLLECTION_STYLE_TAGS,
  getCollectionsByCategory,
  type CollectionCategory,
  type CollectionStyleTag,
  type StylePresetId,
  UNIVERSAL_STYLE_LIST,
  UNIVERSAL_STYLE_PRESETS,
  type UniversalStylePreset,
} from '@/lib/stylePresets';
import { getShowcaseByPreset } from '@/features/templates/data/newCategoryTemplates';
import {
  motionConfigSchema,
  createDefaultInvitationConfig,
  type AmbientEffectId,
  type InvitationConfig,
} from '@/types/template.types';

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

  const [selectedCategory, setSelectedCategory] = useState<CollectionCategory | 'all'>(() => {
    const current = UNIVERSAL_STYLE_LIST.find((p) => p.id === config.stylePresetId);
    return current?.category ?? 'wedding';
  });
  const [selectedStyleTag, setSelectedStyleTag] = useState<CollectionStyleTag | 'all'>('all');
  const [previewPreset, setPreviewPreset] = useState<UniversalStylePreset | null>(null);

  const categoryPresets = getCollectionsByCategory(selectedCategory, selectedStyleTag);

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
        ambientPrimaryEffect: preset.recommendedMotion.ambientPrimaryEffect,
        ambientSecondaryEffect: preset.recommendedMotion.ambientSecondaryEffect ?? 'none',
      },
    });
  };

  const previewConfig: InvitationConfig | null = previewPreset
    ? createDefaultInvitationConfig(previewPreset.baseTemplateId, {
        title: config.title || previewPreset.name,
        subtitle: config.subtitle || previewPreset.subtitle,
        honorees: config.honorees || 'Valeria & Alejandro',
        monogram: config.monogram || 'A · V',
        heroPhotoPath: previewPreset.previewPhotoUrl,
        stylePresetId: previewPreset.id,
        templateCategory: previewPreset.templateCategory,
        theme: { ...previewPreset.theme },
        identity: { ...previewPreset.identity },
        motion: {
          introType: 'none',
          introFirstVisitOnly: true,
          introDurationMs: 2600,
          introHeadline: '',
          titleReveal: 'fade',
          photoMotion: 'soft_zoom',
          particlesEnabled: previewPreset.recommendedMotion.particlesType !== 'none',
          particlesType: previewPreset.recommendedMotion.particlesType,
          particlesDensity: 'low',
          lightingEffect: previewPreset.recommendedMotion.lightingEffect,
          lightingColor: previewPreset.recommendedMotion.lightingColor,
          lightingIntensity: 'soft',
          sectionTransition: 'fade',
          buttonAnimation: 'lift',
          confettiEnabled: true,
          parallaxEnabled: false,
          ambientPrimaryEffect: previewPreset.recommendedMotion.ambientPrimaryEffect,
          ambientSecondaryEffect: previewPreset.recommendedMotion.ambientSecondaryEffect,
        },
      })
    : null;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#342D27]">
            <Palette className="h-3.5 w-3.5 text-[#876637]" />
            Catálogo Visual de Colecciones ({UNIVERSAL_STYLE_LIST.length})
          </p>
          <span className="text-[11px] font-medium text-[#716457]">
            {categoryPresets.length} mostradas
          </span>
        </div>

        {/* Filtro por categoría (6 categorías separadas + Todas) */}
        <div className="flex flex-wrap gap-1.5">
          {(['wedding', 'quinceanera', 'birthday', 'baby_shower', 'graduation', 'corporate', 'all'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
                  selectedCategory === cat
                    ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#342D27] shadow-sm'
                    : 'border border-[#E5D8C5] bg-[#FFFDFA] text-[#68574A] hover:border-[#B99A65]'
                }`}
              >
                {cat === 'all' ? 'Todas' : COLLECTION_CATEGORY_LABELS[cat]}
              </button>
            ),
          )}
        </div>

        {/* Filtro por estilo */}
        <div className="play-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedStyleTag('all')}
            className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
              selectedStyleTag === 'all'
                ? 'bg-[#68574A] text-[#FFFDFA]'
                : 'border border-[#E5D8C5] bg-[#FAF7F2] text-[#716457] hover:border-[#B99A65]'
            }`}
          >
            Todos los estilos
          </button>
          {COLLECTION_STYLE_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedStyleTag(tag)}
              className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
                selectedStyleTag === tag
                  ? 'bg-[#68574A] text-[#FFFDFA]'
                  : 'border border-[#E5D8C5] bg-[#FAF7F2] text-[#716457] hover:border-[#B99A65]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Tarjetas visuales con miniatura real, paleta, previsualizar y aplicar */}
        <div className="grid gap-3 sm:grid-cols-2">
          {categoryPresets.map((preset) => {
            const active = config.stylePresetId === preset.id;
            return (
              <div
                key={preset.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border transition ${
                  active
                    ? 'border-[#B99A65] bg-[#FAF7F2] shadow-md ring-1 ring-[#B99A65]/45'
                    : 'border-[#E5D8C5] bg-[#FFFDFA] hover:border-[#B99A65]/75'
                }`}
              >
                <div>
                  {/* Miniatura visual fiel de la invitación */}
                  <div
                    className="relative flex h-28 items-center gap-3 overflow-hidden border-b border-[#E5D8C5] px-3.5 py-2.5"
                    style={{ backgroundColor: preset.theme.backgroundColor }}
                  >
                    <img
                      src={preset.previewPhotoUrl}
                      alt={preset.name}
                      loading="lazy"
                      className="h-20 w-16 shrink-0 rounded-xl border border-black/10 object-cover shadow-sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-[9px] font-bold uppercase tracking-[0.2em]"
                        style={{ color: preset.theme.accentColor }}
                      >
                        {COLLECTION_CATEGORY_LABELS[preset.category]}
                      </p>
                      <p
                        className="truncate text-lg font-semibold leading-tight"
                        style={{
                          color: preset.theme.primaryColor,
                          fontFamily: `"${preset.theme.fontHeading}", Georgia, serif`,
                        }}
                      >
                        {preset.name}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1">
                        {[
                          preset.theme.backgroundColor,
                          preset.theme.secondaryColor,
                          preset.theme.primaryColor,
                          preset.theme.accentColor,
                        ].map((hex, i) => (
                          <span
                            key={`${preset.id}-sw-${i}`}
                            className="h-3 w-3 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                        <span className="ml-1 truncate text-[10px] opacity-75" style={{ color: preset.theme.textColor }}>
                          {preset.theme.fontHeading}
                        </span>
                      </div>
                    </div>
                    {active && (
                      <span className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#B99A65] text-[#FFFDFA] shadow-sm">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 pb-2">
                    <div className="mb-1 flex flex-wrap gap-1">
                      {preset.styleTags.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-[#EDE2D2]/70 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#876637]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] leading-snug text-[#716457]">{preset.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 px-3.5 pb-3.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setPreviewPreset(preset)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-[#E5D8C5] bg-[#FFFDFA] px-3 py-1.5 text-[11px] font-semibold text-[#68574A] transition hover:border-[#B99A65]"
                  >
                    <Eye className="h-3 w-3 text-[#B99A65]" />
                    Previsualizar
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                      active
                        ? 'bg-[#B99A65] text-[#FFFDFA]'
                        : 'border border-[#B99A65] bg-[#EDE2D2] text-[#342D27] hover:brightness-95'
                    }`}
                  >
                    {active ? 'Aplicado' : 'Aplicar estilo'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal de previsualización fiel de la colección */}
      {previewPreset && previewConfig && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setPreviewPreset(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E5D8C5] bg-[#FAF7F2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5D8C5] bg-[#FFFDFA] px-5 py-3.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#876637]">
                  {COLLECTION_CATEGORY_LABELS[previewPreset.category]} · Vista previa real
                </p>
                <p className="font-serif text-xl font-bold text-[#342D27]">{previewPreset.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    applyPreset(previewPreset.id);
                    setPreviewPreset(null);
                  }}
                >
                  <Check className="h-3.5 w-3.5" />
                  Aplicar estilo
                </Button>
                <button
                  type="button"
                  onClick={() => setPreviewPreset(null)}
                  className="rounded-full border border-[#E5D8C5] p-1.5 text-[#68574A] hover:bg-[#EDE2D2]"
                  aria-label="Cerrar vista previa"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <UniversalInvitationRenderer
                config={previewConfig}
                signedUrls={{}}
                viewportMode="mobile"
                isDraftPreview
                playVisibilitySource="draft"
              />
            </div>
          </div>
        </div>
      )}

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
export function AmbientControls({config,onChange}:{config:InvitationConfig;onChange:(next:InvitationConfig)=>void}){
  const [preview,setPreview]=useState<AmbientEffectId>();
    const motion = config.motion ?? motionConfigSchema.parse({});

  const patchMotion = (patch: Partial<typeof motion>) => {
    onChange({ ...config, motion: { ...motion, ...patch } });
  };


  const {primary:activePrimary,secondary:activeSecondary,color,opacity}=resolveEffectiveAmbientEffects(config);
  const animationsDisabled=activePrimary==='none' && activeSecondary==='none';
  const restoreCollectionAmbiance = () => {
    const preset =
      (config.stylePresetId && UNIVERSAL_STYLE_PRESETS[config.stylePresetId as StylePresetId]) ||
      UNIVERSAL_STYLE_PRESETS.romantic_ivory;
    patchMotion({
      ambientAutoColor: true,
      particlesType: preset.recommendedMotion.particlesType,
      particlesEnabled: preset.recommendedMotion.particlesType !== 'none',
      lightingEffect: preset.recommendedMotion.lightingEffect,
      lightingColor: preset.recommendedMotion.lightingColor,
      ambientPrimaryEffect: preset.recommendedMotion.ambientPrimaryEffect,
      ambientSecondaryEffect: preset.recommendedMotion.ambientSecondaryEffect ?? 'none',
      ambientSpeed: 'balanced',
      ambientOpacity: 0.48,
      ambientParticleSize: 'md',
      ambientDirection: 'up',
      ambientDepth: 'layered',
    });
  };


  return (
      <div className="[&_button]:scroll-mt-56 space-y-4 rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#342D27]">
              <Sparkles className="h-3.5 w-3.5 text-[#876637]" />
              AMBIENTACIÓN VISUAL · Motor de Efectos
            </p>
            <p className="text-[11px] text-[#716457]">
              Selecciona el efecto protagonista y un complemento opcional con vista previa en vivo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={restoreCollectionAmbiance}
              className="inline-flex items-center gap-1 rounded-full border border-[#E5D8C5] bg-[#FFFDFA] px-3 py-1.5 text-[11px] font-semibold text-[#68574A] transition hover:border-[#B99A65]"
            >
              <RotateCcw className="h-3 w-3 text-[#876637]" />
              Restaurar original
            </button>
            <button
              type="button"
              onClick={() =>
                patchMotion(
                  animationsDisabled
                    ? {
                        ambientPrimaryEffect: 'champagne_lights',
                        lightingEffect: 'ambient_glow',
                      }
                    : {
                        ambientPrimaryEffect: 'none',
                        ambientSecondaryEffect: 'none',
                        particlesEnabled: false,
                        particlesType: 'none',
                        lightingEffect: 'none',
                      },
                )
              }
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                animationsDisabled
                  ? 'border border-[#E5D8C5] bg-[#FFFDFA] text-[#716457]'
                  : 'border border-[#B99A65] bg-[#EDE2D2] text-[#342D27]'
              }`}
            >
              {animationsDisabled ? 'Activar' : 'Desactivar'}
            </button>
          </div>
        </div>


        <button type="button" onClick={()=>document.querySelector('[data-invitation-preview-scroll]')?.scrollIntoView({block:'center'})}
          className="w-full rounded-xl bg-[#193B32] px-3 py-3 text-sm font-semibold text-white">
          Vista previa de ambientación · Ver invitación
        </button>
        <div className="flex flex-wrap gap-1">
          {(['flat','layered','cinematic'] as const).map((level,i)=>
            <button type="button" key={level} aria-pressed={(motion.ambientDepth??'layered')===level}
              className="flex-1 rounded-lg border border-[#CCBBA6] p-2 text-xs font-bold text-[#554538] aria-pressed:bg-[#193B32] aria-pressed:text-white"
              onClick={()=>patchMotion({ambientDepth:level,ambientOpacity:[.36,.65,.91][i],ambientSpeed:i===0?'slow':'balanced',particlesDensity:i===0?'low':'medium'})}>
              {['Sutil','Elegante','Deslumbrante'][i]}</button>)}
        </div>
        <div>
          <p className="mb-2 text-xs font-bold text-[#68574A]">Efecto principal</p>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,132px),1fr))',gap:8}}>
          {AMBIENT_EFFECT_CATALOG.map(eff=>{
            const selected=activePrimary===eff.id;
            return <button type="button" key={eff.id} data-effect={eff.id} aria-pressed={selected}
              onPointerEnter={()=>setPreview(eff.id)} onPointerLeave={()=>setPreview(undefined)}
              onFocus={()=>setPreview(eff.id)} onBlur={()=>setPreview(undefined)}
              onClick={()=>patchMotion({ambientPrimaryEffect:eff.id,
                ...(eff.id==='floating_petals'?{ambientDirection:'down'}:{}),
                ambientSecondaryEffect:eff.id==='none'||eff.id===activeSecondary?'none':activeSecondary,
                ...(eff.id==='none'?{particlesEnabled:false,lightingEffect:'none'}:{})})}
              className="relative flex flex-col gap-1 overflow-hidden rounded-xl border border-[#D7CAB9] bg-white p-1.5 text-left text-[#382E28] aria-pressed:ring-2 aria-pressed:ring-[#206150]">
              <span className="block h-20 w-full overflow-hidden rounded-lg" style={{background:'linear-gradient(130deg,#162826,#504348)'}}>
                {eff.id==='none'?<span className="grid h-full place-items-center text-2xl text-white">∅</span>:
                  <AmbientSceneLayer config={config} thumbnail={eff.id} active={preview?preview===eff.id:selected}/>}
              </span>
              {selected&&<Check className="absolute right-2 top-2 h-5 w-5 rounded-full bg-white p-0.5 text-[#193B32]"/>}
              <strong className="px-1 text-xs">{eff.label}</strong>
              <span className="px-1 pb-1 text-[11px] leading-snug">{eff.subtitle}</span>
            </button>
          })}
          </div>
        </div>
        {/* Efecto complementario opcional */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
              Efecto complementario (opcional)
            </label>
            <select
              aria-label="Efecto complementario" disabled={activePrimary==="none"} value={activeSecondary}
              onChange={(e) =>
                patchMotion({ ambientSecondaryEffect: e.target.value as AmbientEffectId })
              }
              className="w-full rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] px-3 py-2 text-xs text-[#342D27]"
            >
              {AMBIENT_EFFECT_CATALOG.filter(eff=>eff.id!==activePrimary||eff.id==="none").map((eff) => (
                <option key={eff.id} value={eff.id}>
                  {eff.id === 'none' ? 'Ninguno (solo efecto principal)' : eff.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
              Color del efecto
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                aria-label="Color del efecto" type="color"
                value={color}
                onChange={(e) => patchMotion({ ambientAutoColor:false, lightingColor: e.target.value })}
                className="h-9 w-12 cursor-pointer rounded-lg border border-[#E5D8C5] bg-[#FFFDFA]"
              />
              <span className="font-mono text-xs text-[#716457]">
                {color}
              </span><button type="button" className="text-xs font-bold text-[#193B32] underline" onClick={()=>patchMotion({ambientAutoColor:true,lightingColor:config.theme.accentColor})}>Paleta</button>
            </div>
          </div>
        </div>

        {/* Opciones avanzadas colapsables */}
        <details className="rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] p-3">
          <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#68574A]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#876637]" />
            Opciones avanzadas de movimiento, densidad y opacidad
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Velocidad
              </label>
              <select
                value={motion.ambientSpeed ?? 'balanced'}
                onChange={(e) =>
                  patchMotion({ ambientSpeed: e.target.value as 'slow' | 'balanced' | 'lively' })
                }
                className="w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="slow">Lenta y serena</option>
                <option value="balanced">Equilibrada</option>
                <option value="lively">Dinámica</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Densidad de partículas
              </label>
              <select
                value={motion.particlesDensity}
                onChange={(e) =>
                  patchMotion({
                    particlesDensity: e.target.value as 'low' | 'medium' | 'high',
                  })
                }
                className="w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="low">Discreta (Recomendado móvil)</option>
                <option value="medium">Equilibrada</option>
                <option value="high">Intensa</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Opacidad: {Math.round(opacity * 100)}%
              </label>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.01}
                value={opacity}
                onChange={(e) => patchMotion({ ambientOpacity: Number(e.target.value) })}
                className="w-full accent-[#876637]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Tamaño de partículas
              </label>
              <select
                value={motion.ambientParticleSize ?? 'md'}
                onChange={(e) =>
                  patchMotion({ ambientParticleSize: e.target.value as 'sm' | 'md' | 'lg' })
                }
                className="w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="sm">Fino</option>
                <option value="md">Medio</option>
                <option value="lg">Amplio</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Dirección del movimiento
              </label>
              <select
                value={motion.ambientDirection ?? 'up'}
                onChange={(e) =>
                  patchMotion({
                    ambientDirection: e.target.value as 'up' | 'down' | 'diagonal' | 'radial',
                  })
                }
                className="w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="up">Ascendente suave</option>
                <option value="down">Caída orgánica</option>
                <option value="diagonal">Diagonal editorial</option>
                <option value="radial">Radial expansiva</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Profundidad visual
              </label>
              <select
                value={motion.ambientDepth ?? 'layered'}
                onChange={(e) =>
                  patchMotion({ ambientDepth: e.target.value as 'flat' | 'layered' | 'cinematic' })
                }
                className="w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="flat">Plano sutil</option>
                <option value="layered">Capas con profundidad</option>
                <option value="cinematic">Cinematográfica</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Perfil Aurevia Signature Motion
              </label>
              <select
                value={motion.signatureMotionProfile ?? ''}
                onChange={(e) =>
                  patchMotion({
                    signatureMotionProfile: (e.target.value || undefined) as typeof motion.signatureMotionProfile,
                  })
                }
                className="w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="">Automático según diseño y celebración</option>
                <option value="classic_romance">Classic Romance (Bodas y romántico)</option>
                <option value="royal_gold">Royal Gold (XV Años y gala dorada)</option>
                <option value="soft_celebration">Soft Celebration (Baby Shower y cálido)</option>
                <option value="modern_party">Modern Party (Cumpleaños y fiesta)</option>
                <option value="editorial_luxury">Editorial Luxury (Minimal y sofisticado)</option>
                <option value="corporate_elegance">Corporate Elegance (Corporativo y grados)</option>
              </select>
            </div>

            <div className="sm:col-span-2 flex items-center justify-between rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3 py-2">
              <div>
                <p className="text-[11px] font-semibold text-[#342D27]">Reflejos dorados en monograma y portada</p>
                <p className="text-[10px] text-[#716457]">Destello metálico puntual (Golden Light Sweep)</p>
              </div>
              <input
                type="checkbox"
                checked={motion.goldSweepEnabled !== false}
                onChange={(e) => patchMotion({ goldSweepEnabled: e.target.checked })}
                className="h-4 w-4 accent-[#876637]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Transición entre secciones
              </label>
              <select
                value={motion.sectionTransition}
                onChange={(e) =>
                  patchMotion({
                    sectionTransition: e.target.value as typeof motion.sectionTransition,
                  })
                }
                className="w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="fade">Aparición suave (Fade)</option>
                <option value="slide">Deslizamiento editorial</option>
                <option value="scale">Acercamiento sutil</option>
                <option value="none">Sin animación</option>
              </select>
            </div>
          </div>
        </details>
      </div>


  );
}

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
    <div className="space-y-6">
      <SignatureSceneControls config={config} onChange={onChange} onReplay={onReplayIntro} />
      <AmbientControls config={config} onChange={onChange}/>
      {/* 2. APERTURA CINEMATOGRÁFICA */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#342D27]">
              <Wand2 className="h-3.5 w-3.5 text-[#876637]" />
              Apertura de la Invitación
            </p>
            <p className="text-[11px] text-[#716457]">
              Elige cómo se presenta la invitación al abrir el enlace. Siempre incluye botón para omitir.
            </p>
          </div>
          {motion.introType !== 'none' && (
            <Button type="button" size="sm" variant="outline" onClick={onReplayIntro}>
              <Play className="mr-1 h-3 w-3 text-[#876637]" />
              Probar apertura
            </Button>
          )}
        </div>

        {/* Biblioteca Visual · Aurevia Opening Collection 2026–2027 */}
        <div className="space-y-2.5 rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#876637]">
                Colección de Aperturas 2026–2027 (10 estilos)
              </p>
              <p className="text-[11px] text-[#716457]">
                Heredan automáticamente la paleta, tipografía, monograma y fotografías del evento.
              </p>
            </div>
            <a
              href="/demo/openings"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-3 py-1 text-[10px] font-semibold text-[#68574A] hover:border-[#876637]"
            >
              Comparar las 10 aperturas
            </a>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {/* Opción genérica: Sin apertura */}
            <button
              type="button"
              onClick={() => patchMotion({ introType: 'none' })}
              className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all duration-150 ${
                motion.introType === 'none'
                  ? 'border-[#C5A572] bg-[#FAF4EA] text-[#202227] shadow-sm ring-1 ring-[#C5A572]/40'
                  : 'border-[#E3E5E9] bg-white text-[#4A4F59] hover:border-[#C5A572]'
              }`}
            >
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#C5A572]/70 bg-[#FAF7F2] text-xs font-bold text-[#7D5E30]"
              >
                00
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-bold text-[#202227]">
                    Sin apertura
                  </span>
                  {motion.introType === 'none' && <Check className="h-3.5 w-3.5 shrink-0 text-[#876637]" />}
                </div>
                <p className="line-clamp-2 text-[11px] text-[#545963]">
                  Mostrar directamente la invitación, sin una pantalla de apertura previa.
                </p>
              </div>
            </button>

            {OPENING_COLLECTION.map((item) => {
              const active =
                motion.introType === item.id ||
                (item.id === 'envelope_seal' && motion.introType === 'signature_gommage');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    patchMotion({
                      introType: item.id,
                      introDurationMs: item.defaultDurationMs,
                    })
                  }
                  className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all duration-150 ${
                    active
                      ? 'border-[#C5A572] bg-[#FAF4EA] text-[#202227] shadow-sm ring-1 ring-[#C5A572]/40'
                      : 'border-[#E3E5E9] bg-white text-[#4A4F59] hover:border-[#C5A572]'
                  }`}
                >
                  <span
                    className="h-10 w-10 shrink-0 rounded-lg border border-black/10"
                    style={{ background: item.swatchStyle }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-bold text-[#202227]">
                        {item.number} · {item.label}
                      </span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#876637]" />}
                    </div>
                    <p className="truncate text-[11px] text-[#545963]">{item.tagline}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {motion.introType !== 'none' && (
          <div className="grid gap-3 rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] p-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Texto de apertura (opcional)
              </label>
              <input
                type="text"
                value={motion.introHeadline}
                onChange={(e) => patchMotion({ introHeadline: e.target.value })}
                placeholder={config.honorees || 'Ej. Valeria & Alejandro'}
                className="w-full rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] px-3 py-2 text-xs text-[#342D27]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                Duración: {(motion.introDurationMs / 1000).toFixed(1)}s
              </label>
              <input
                type="range"
                min={1200}
                max={6000}
                step={200}
                value={motion.introDurationMs}
                onChange={(e) => patchMotion({ introDurationMs: Number(e.target.value) })}
                className="w-full accent-[#876637]"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#68574A] sm:col-span-2">
              <input
                type="checkbox"
                checked={motion.introFirstVisitOnly}
                onChange={(e) => patchMotion({ introFirstVisitOnly: e.target.checked })}
                className="h-4 w-4 accent-[#876637]"
              />
              Mostrar la apertura únicamente en la primera visita del invitado
            </label>

            {isCollectionOpening(motion.introType) && (
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#68574A]">
                  Intensidad de la apertura
                </label>
                <select
                  value={motion.gommageIntensity ?? 'elegante'}
                  onChange={(e) =>
                    patchMotion({
                      gommageIntensity: e.target.value as 'sutil' | 'elegante' | 'deslumbrante',
                    })
                  }
                  className="w-full rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] px-3 py-2 text-xs text-[#342D27]"
                >
                  <option value="sutil">Sutil</option>
                  <option value="elegante">Elegante</option>
                  <option value="deslumbrante">Deslumbrante</option>
                </select>
              </div>
            )}
          </div>
        )}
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
  onSignedUrlRemoved,
  onChange,
}: {
  eventId: string;
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  onSignedUrlAdded: (path: string, url: string) => void;
  onSignedUrlRemoved?: (path: string) => void;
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
  const [uploadProgress, setUploadProgress] = useState(0);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);

  const previewUrl = audio.customTrackPath ? signedUrls[audio.customTrackPath] : undefined;

  useEffect(() => {
    const unsub = audioManager.subscribe((st) => {
      setPreviewPlaying(Boolean(previewUrl && st.src === previewUrl && st.isPlaying));
    });
    return () => {
      unsub();
    };
  }, [previewUrl]);

  const patchAudio = (patch: Partial<typeof audio>) => {
    onChange({ ...config, audio: { ...audio, ...patch } });
  };

  const handleAudioUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    setUploading(true);
    setUploadProgress(5);
    const previousPath = audio.customTrackPath;

    try {
      const res = await uploadPrivateAudioAsset(eventId, file, {
        onProgress: (pct) => setUploadProgress(pct),
      });
      audioManager.stopImmediate();
      if (res.signedUrl) onSignedUrlAdded(res.storagePath, res.signedUrl);
      patchAudio({
        enabled: true,
        customTrackPath: res.storagePath,
        customTrackName: res.fileName,
        trackId: null,
      });

      if (previousPath && previousPath !== res.storagePath) {
        onSignedUrlRemoved?.(previousPath);
        void deletePrivateAudioAsset(previousPath).catch(() => {});
      }

      const mb = (res.fileSize / (1024 * 1024)).toFixed(2);
      setSuccessMsg(
        `Pista "${res.fileName}" (${mb} MB) cargada correctamente. Pulsa «Guardar» para conservar los cambios.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir el archivo de audio.');
    } finally {
      setUploading(false);
      window.setTimeout(() => setUploadProgress(0), 700);
    }
  };

  const handleRemoveTrack = async () => {
    if (!audio.customTrackPath) return;
    setError(null);
    setSuccessMsg(null);
    setRemoving(true);
    const targetPath = audio.customTrackPath;
    try {
      audioManager.stopImmediate();
      await deletePrivateAudioAsset(targetPath).catch(() => {});
      onSignedUrlRemoved?.(targetPath);
      patchAudio({
        enabled: false,
        customTrackPath: null,
        customTrackName: null,
      });
      setSuccessMsg('Pista eliminada. Pulsa «Guardar» para actualizar el evento.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la pista musical.');
    } finally {
      setRemoving(false);
    }
  };

  const togglePreview = async () => {
    if (!previewUrl) return;
    if (previewPlaying) {
      audioManager.pause(audio.fadeOut ?? true);
    } else {
      const ok = await audioManager.play(previewUrl, {
        volume: audio.volume,
        loop: audio.loop,
        fadeIn: audio.fadeIn,
      });
      if (!ok) {
        setError('El navegador bloqueó la vista previa o el archivo no pudo reproducirse.');
      }
    }
  };

  const hasTrack = Boolean(audio.customTrackPath);

  return (
    <div className="space-y-4 text-[#1F232A]">
      {/* Encabezado y activación general */}
      <div className="flex items-center justify-between gap-4 rounded-xl border border-[#D0D5DD] bg-[#F2F4F7] p-4">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-sm font-bold text-[#1F232A]">
            <Music className="h-4 w-4 text-[#9B7A47]" />
            Música Ambiental en la Invitación
          </p>
          <p className="text-[13px] font-medium leading-snug text-[#474D59]">
            Comienza al pulsar «Abrir invitación» con entrada gradual e incluye botón discreto para silenciar.
          </p>
        </div>
        <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-[#D0D5DD] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#1F232A] shadow-xs">
          <input
            type="checkbox"
            checked={audio.enabled}
            onChange={(e) => patchAudio({ enabled: e.target.checked })}
            className="h-4 w-4 accent-[#202227]"
          />
          <span>{audio.enabled ? 'Activada' : 'Desactivada'}</span>
        </label>
      </div>

      {/* Carga, estado de pista y previsualización */}
      <div className="space-y-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFFFF] p-4">
        <div>
          <p className="text-sm font-bold text-[#1F232A]">
            Pista musical autorizada (MP3, OGG o WAV · máx. 8 MB)
          </p>
          <p className="mt-1 text-[13px] font-medium leading-snug text-[#474D59]">
            Almacenamiento privado y seguro en Supabase Storage exclusivo para este evento.
          </p>
        </div>

        {/* Pista cargada actualmente */}
        {hasTrack && (
          <div className="rounded-lg border border-[#D0D5DD] bg-[#F2F4F7] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D0D5DD] bg-[#FFFFFF] text-[#9B7A47]">
                  <Volume2 className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-[#1F232A]">
                    {audio.customTrackName || 'Pista personalizada cargada'}
                  </p>
                  <p className="text-xs font-medium text-[#474D59]">
                    {audio.enabled ? 'Activa en la invitación' : 'Cargada (música desactivada)'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {previewUrl && (
                  <button
                    type="button"
                    onClick={() => void togglePreview()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#1F232A] transition hover:border-[#9B7A47]"
                  >
                    {previewPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5 text-[#1F232A]" />
                        Detener
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 text-[#9B7A47]" />
                        Escuchar
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleRemoveTrack()}
                  disabled={removing || uploading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FDA29B] bg-[#FEF3F2] px-3 py-1.5 text-xs font-semibold text-[#912018] transition hover:bg-[#FEE4E2] disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {removing ? 'Eliminando...' : 'Eliminar pista'}
                </button>
              </div>
            </div>

            {previewUrl && (
              <audio
                src={previewUrl}
                controls
                preload="metadata"
                className="mt-3 h-9 w-full"
              />
            )}
          </div>
        )}

        {/* Botón subir / reemplazar */}
        <div className="flex flex-wrap items-center gap-3">
          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#202227] px-4 py-2.5 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#2E323A] ${
              uploading ? 'pointer-events-none opacity-65' : ''
            }`}
          >
            {hasTrack ? (
              <RefreshCw className={`h-3.5 w-3.5 text-[#C5A572] ${uploading ? 'animate-spin' : ''}`} />
            ) : (
              <Upload className="h-3.5 w-3.5 text-[#C5A572]" />
            )}
            <span>
              {uploading
                ? `Subiendo audio (${uploadProgress}%)...`
                : hasTrack
                  ? 'Reemplazar pista'
                  : 'Elegir archivo de audio'}
            </span>
            <input
              type="file"
              accept=".mp3,.ogg,.wav,audio/mpeg,audio/mp3,audio/ogg,audio/wav,audio/x-wav,audio/wave"
              onChange={(e) => void handleAudioUpload(e)}
              disabled={uploading || removing}
              className="hidden"
            />
          </label>
          <span className="text-[13px] font-medium text-[#474D59]">
            Formatos: MP3, OGG, WAV · Máximo 8 MB
          </span>
        </div>

        {/* Barra de progreso durante la carga */}
        {uploading && (
          <div className="space-y-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#D0D5DD]">
              <div
                className="h-full rounded-full bg-[#C5A572] transition-all duration-200"
                style={{ width: `${Math.max(8, uploadProgress)}%` }}
              />
            </div>
            <p className="text-xs font-semibold text-[#474D59]">
              Cargando pista en almacenamiento privado... {uploadProgress}%
            </p>
          </div>
        )}

        {/* Confirmación de carga exitosa */}
        {successMsg && (
          <div className="flex items-start gap-2 rounded-lg border border-[#6CE9A6] bg-[#ECFDF3] px-3 py-2.5 text-xs font-semibold text-[#065F46]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Error legible */}
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-[#FDA29B] bg-[#FEF3F2] px-3 py-2.5 text-xs font-semibold text-[#912018]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Controles de reproducción: volumen, repetición y fade */}
      <div className="grid gap-4 rounded-xl border border-[#D0D5DD] bg-[#F2F4F7] p-4 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="studio-audio-volume"
              className="text-[13px] font-bold text-[#1F232A]"
            >
              Volumen inicial
            </label>
            <span className="rounded-md border border-[#D0D5DD] bg-[#FFFFFF] px-2 py-0.5 font-mono text-xs font-bold text-[#1F232A]">
              {Math.round(audio.volume * 100)}%
            </span>
          </div>
          <input
            id="studio-audio-volume"
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={audio.volume}
            onChange={(e) => {
              const nextVol = Number(e.target.value);
              patchAudio({ volume: nextVol });
              if (previewPlaying) {
                audioManager.setVolume(nextVol);
              }
            }}
            className="w-full accent-[#202227]"
          />
          <p className="mt-1.5 text-xs font-medium text-[#474D59]">
            Recomendado entre 25% y 45% para ambiente elegante.
          </p>
        </div>

        <div className="space-y-2.5 text-[13px] font-semibold text-[#1F232A]">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#D0D5DD] bg-[#FFFFFF] px-3 py-2">
            <input
              type="checkbox"
              checked={audio.loop}
              onChange={(e) => patchAudio({ loop: e.target.checked })}
              className="h-4 w-4 accent-[#202227]"
            />
            <span>Repetición continua suave</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#D0D5DD] bg-[#FFFFFF] px-3 py-2">
            <input
              type="checkbox"
              checked={audio.fadeIn}
              onChange={(e) => patchAudio({ fadeIn: e.target.checked, fadeOut: e.target.checked })}
              className="h-4 w-4 accent-[#202227]"
            />
            <span>Entrada y salida gradual (Fade)</span>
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

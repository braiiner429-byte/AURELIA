import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Monitor, RotateCcw, Smartphone, Sparkles } from 'lucide-react';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import { DemoRsvpHost } from '@/features/demo/components/DemoRsvpHost';
import { createDefaultPlayV2Config } from '@/features/play-v2/types';
import { createDefaultSocialConfig } from '@/features/social/types';
import {
  UniversalInvitationRenderer,
  type InvitationPresentation,
} from '@/features/templates/components/UniversalInvitationRenderer';
import { MarbleCoverflowAlbum } from '@/features/templates/components/marble/MarbleCoverflowAlbum';
import { MarbleEditorialCover } from '@/features/templates/components/marble/MarbleEditorialCover';
import { MarbleLivingAtmosphere } from '@/features/templates/components/marble/MarbleLivingAtmosphere';
import {
  MARBLE_PALETTES,
  type MarblePaletteId,
} from '@/features/templates/components/marble/marblePalettes';
import { usePageSeo } from '@/lib/seo';
import { motionConfigSchema, type InvitationConfig } from '@/types/template.types';

const DEMO_ALBUM_PHOTOS = [
  { src: '/images/editorial/demo-wedding-cover.webp', caption: 'Nuestra historia' },
  { src: '/images/editorial/wedding-moment-1.webp', caption: 'Salida entre pétalos' },
  { src: '/images/editorial/wedding-moment-2.webp', caption: 'Nuestro primer baile' },
  { src: '/images/editorial/hero-celebration.webp', caption: 'Brindis en familia' },
];

type LabPlan = 'essential' | 'memories' | 'experience';

export function MarbleSignatureLabPage() {
  usePageSeo({ title: 'Aurevia Marble Signature · Laboratorio Experimental', noindex: true });

  const [paletteId, setPaletteId] = useState<MarblePaletteId>('marble_champagne');
  const [plan, setPlan] = useState<LabPlan>('experience');
  const [frameMode, setFrameMode] = useState<'desktop' | 'mobile'>('desktop');
  const [openingReplay, setOpeningReplay] = useState(1);
  const [showOpening, setShowOpening] = useState(true);

  const activePalette = useMemo(
    () => MARBLE_PALETTES.find((p) => p.id === paletteId) ?? MARBLE_PALETTES[0],
    [paletteId],
  );

  const effectiveConfig = useMemo<InvitationConfig>(() => {
    const base = DEMO_EVENTS['boda-valeria-alejandro'].config;
    const socialEnabled = plan === 'memories' || plan === 'experience';
    const playEnabled = plan === 'experience';

    return {
      ...base,
      heroPhotoPath: '/images/editorial/demo-wedding-cover.webp',
      galleryPhotos: DEMO_ALBUM_PHOTOS.map((p, idx) => ({
        id: `marble-photo-${idx}`,
        storagePath: p.src,
        caption: p.caption,
      })),
      sections: base.sections.map((s) =>
        s.id === 'gallery' ? { ...s, enabled: false } : s,
      ),
      theme: {
        ...base.theme,
        ...activePalette.theme,
      },
      motion: motionConfigSchema.parse({
        ...(base.motion ?? {}),
        introType: 'envelope_seal',
        introFirstVisitOnly: false,
        introDurationMs: 2600,
      }),
      social: {
        ...(base.social ?? createDefaultSocialConfig({ enabled: socialEnabled })),
        enabled: socialEnabled,
        liveProjectionEnabled: socialEnabled,
      },
      playV2: {
        ...(base.playV2 ??
          createDefaultPlayV2Config(base.honorees, base.title, { enabled: playEnabled })),
        enabled: playEnabled,
      },
    };
  }, [activePalette, plan]);

  const marblePresentation = useMemo<InvitationPresentation>(
    () => ({
      configure: (cfg) => cfg,
      cover: (cfg, urls) => (
        <>
          <MarbleEditorialCover config={cfg} signedUrls={urls} />
          <MarbleCoverflowAlbum config={cfg} photos={DEMO_ALBUM_PHOTOS} />
        </>
      ),
      atmosphere: <MarbleLivingAtmosphere config={effectiveConfig} />,
    }),
    [effectiveConfig],
  );

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{
        backgroundColor: effectiveConfig.theme.backgroundColor,
        color: effectiveConfig.theme.textColor,
      }}
    >
      {/* Barra experimental discreta (fuera del catálogo comercial) */}
      <header className="sticky top-0 z-40 border-b border-[#E3E5E9] bg-[#202227]/95 px-3 py-2.5 text-[#F3F4F6] backdrop-blur-md sm:px-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-[#E5E7EB] hover:border-[#C5A572]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#C5A572]">
                <Sparkles className="h-3 w-3" />
                Plantilla Experimental
              </p>
              <p className="text-xs font-semibold text-white">Aurevia Marble Signature</p>
            </div>
          </div>

          {/* Selector de las 6 variantes cromáticas */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Variantes cromáticas Marble">
            {MARBLE_PALETTES.map((p) => {
              const active = p.id === paletteId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPaletteId(p.id)}
                  title={p.label}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border-[#C5A572] bg-white/15 text-white'
                      : 'border-white/15 bg-transparent text-[#D1D5DB] hover:border-white/35'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-white/30"
                    style={{ background: p.swatch }}
                  />
                  <span className="hidden md:inline">{p.label.replace('Marble ', '')}</span>
                </button>
              );
            })}
          </div>

          {/* Controles de plan, vista y repetir apertura */}
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Plan comercial de prueba"
              value={plan}
              onChange={(e) => setPlan(e.target.value as LabPlan)}
              className="rounded-lg border border-white/15 bg-[#2A2D35] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="essential">Plan Invita</option>
              <option value="memories">Plan Recuerda</option>
              <option value="experience">Plan Celebra</option>
            </select>

            <div className="hidden items-center rounded-lg border border-white/15 bg-[#2A2D35] p-0.5 sm:inline-flex">
              <button
                type="button"
                onClick={() => setFrameMode('mobile')}
                aria-label="Vista móvil"
                className={`rounded-md p-1.5 ${frameMode === 'mobile' ? 'bg-[#C5A572] text-[#141210]' : 'text-[#D1D5DB]'}`}
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFrameMode('desktop')}
                aria-label="Vista escritorio"
                className={`rounded-md p-1.5 ${frameMode === 'desktop' ? 'bg-[#C5A572] text-[#141210]' : 'text-[#D1D5DB]'}`}
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowOpening(true);
                setOpeningReplay((k) => k + 1);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C5A572] px-3 py-1.5 text-xs font-semibold text-[#141210] hover:brightness-105"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Repetir sobre</span>
            </button>
          </div>
        </div>
      </header>

      {/* Renderizador oficial de Aurevia reutilizado al 100% */}
      <div
        className={`relative mx-auto transition-all duration-300 ${
          frameMode === 'mobile'
            ? 'my-6 max-w-[410px] overflow-hidden rounded-[2rem] border border-black/15 shadow-2xl'
            : 'w-full'
        }`}
      >
        <UniversalInvitationRenderer
          key={`${paletteId}-${plan}-${openingReplay}`}
          config={effectiveConfig}
          presentation={marblePresentation}
          signedUrls={{}}
          slug="experimental-marble-signature"
          viewportMode={frameMode}
          playVisibilitySource="demo"
          playEnabledOverride={plan === 'experience'}
          demoRsvpScope={`marble-lab:${plan}`}
          forceShowIntro={showOpening}
          onIntroDismissed={() => setShowOpening(false)}
        />
        <div className="relative z-20 pb-12">
          <DemoRsvpHost scope={`marble-lab:${plan}`} />
        </div>
      </div>
    </div>
  );
}

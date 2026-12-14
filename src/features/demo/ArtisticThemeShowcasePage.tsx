import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Monitor, Palette, RotateCcw, Smartphone, Sparkles } from 'lucide-react';
import { DemoRsvpHost } from '@/features/demo/components/DemoRsvpHost';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import { createDefaultSocialConfig } from '@/features/social/types';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import {
  applyColorPaletteToConfig,
  AUREVIA_COLOR_PALETTE_LIST,
  AUREVIA_COLOR_PALETTES,
  type AureviaColorPaletteId,
} from '@/features/templates/themes/aureviaColorPalettes';
import type { InvitationConfig } from '@/types/template.types';

const VARIANT_PARAM_MAP: Record<string, AureviaColorPaletteId> = {
  'royal-emerald': 'royal_emerald',
  royal_emerald: 'royal_emerald',
  'pearl-champagne': 'pearl_white',
  pearl_white: 'pearl_white',
  'midnight-luxury': 'midnight_luxury',
  midnight_luxury: 'midnight_luxury',
  'champagne-romance': 'champagne_romance',
  'rose-elegance': 'rose_elegance',
  'lavender-dreams': 'lavender_dreams',
  'burgundy-cinema': 'burgundy_cinema',
  'golden-obsidian': 'golden_obsidian',
};

const FEATURED_ISABELLA_VARIANTS: Array<{
  id: AureviaColorPaletteId;
  slug: string;
  badge: string;
}> = [
  { id: 'royal_emerald', slug: 'royal-emerald', badge: 'A · Royal Emerald' },
  { id: 'pearl_white', slug: 'pearl-champagne', badge: 'B · Pearl Champagne' },
  { id: 'midnight_luxury', slug: 'midnight-luxury', badge: 'C · Midnight Luxury' },
];

export function ArtisticThemeShowcasePage() {
  const { themeId = 'royal-emerald' } = useParams<{ themeId: string }>();
  const navigate = useNavigate();
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [introReplayKey, setIntroReplayKey] = useState(0);
  const [showIntro, setShowIntro] = useState(false);

  const activePaletteId: AureviaColorPaletteId =
    VARIANT_PARAM_MAP[themeId] ?? 'royal_emerald';
  const paletteSpec = AUREVIA_COLOR_PALETTES[activePaletteId];
  const isabella = DEMO_EVENTS['xv-isabella'];

  const effectiveConfig: InvitationConfig = useMemo(() => {
    const withPhotos: InvitationConfig = {
      ...isabella.config,
      heroPhotoPath: '/images/editorial/demo-xv-cover.jpg',
      galleryPhotos: [
        {
          id: 'isa-1',
          storagePath: '/images/demo/xv-glam-gala.jpg',
          caption: 'Salón de Gala',
        },
        {
          id: 'isa-2',
          storagePath: '/images/demo/xv-glam-portrait.jpg',
          caption: 'Retrato Real',
        },
        {
          id: 'isa-3',
          storagePath: '/images/editorial/hero-celebration.jpg',
          caption: 'Brindis de Honor',
        },
        {
          id: 'isa-4',
          storagePath: '/images/demo/xv-glam-closing.jpg',
          caption: 'Noche Inolvidable',
        },
      ],
      sections: isabella.config.sections.map((s) => ({ ...s, enabled: true })),
      social: createDefaultSocialConfig({ enabled: true }),
    };
    const styled = applyColorPaletteToConfig(withPhotos, activePaletteId);
    if (!showIntro) {
      return {
        ...styled,
        motion: styled.motion ? { ...styled.motion, introType: 'none' } : undefined,
      };
    }
    return styled;
  }, [isabella.config, activePaletteId, showIntro]);

  const rsvpScope = `isabella-editorial:${activePaletteId}`;

  return (
    <div
      className="min-h-screen transition-colors duration-500"
      style={{
        backgroundColor: paletteSpec.theme.backgroundColor,
        color: paletteSpec.theme.textColor,
      }}
    >
      {/* Barra superior editorial para alternar entre las 3 variantes y las 8 paletas desde el mismo motor */}
      <header
        className="sticky top-0 z-50 border-b border-[#B99A65]/30 px-3 py-2.5 text-[#FAF7F2] backdrop-blur-xl sm:px-6"
        style={{ backgroundColor: 'rgba(20, 18, 16, 0.96)' }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              to="/demo/xv-isabella"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B99A65]/45 bg-[#1D1A17] px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:border-[#D4AF37]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Demo XV</span>
            </Link>
            <div className="hidden sm:block">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
                Isabella Restrepo · Mismo Motor, 3 Variantes
              </p>
              <p className="text-xs font-semibold text-[#FAF7F2]">
                {paletteSpec.name} — {paletteSpec.character}
              </p>
            </div>
          </div>

          {/* 3 Variantes principales (A, B, C) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {FEATURED_ISABELLA_VARIANTS.map((v) => {
              const active = activePaletteId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => navigate(`/demo/tema/${v.slug}`)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#D4AF37] text-[#141210]'
                      : 'border border-[#B99A65]/40 bg-[#1D1A17] text-[#EDE2D2] hover:border-[#D4AF37]'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{v.badge}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowIntro(true);
                setIntroReplayKey((k) => k + 1);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/50 bg-[#1D1A17] px-3 py-1.5 text-[11px] font-semibold text-[#F5DFAA] hover:bg-[#2A241E]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ver apertura</span>
            </button>

            <div className="hidden items-center rounded-full border border-[#B99A65]/35 bg-[#1D1A17] p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  viewport === 'desktop' ? 'bg-[#D4AF37] text-[#141210]' : 'text-[#EDE2D2]'
                }`}
              >
                <Monitor className="h-3 w-3" />
                <span>PC</span>
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  viewport === 'mobile' ? 'bg-[#D4AF37] text-[#141210]' : 'text-[#EDE2D2]'
                }`}
              >
                <Smartphone className="h-3 w-3" />
                <span>Móvil</span>
              </button>
            </div>
          </div>
        </div>

        {/* Selector rápido de las 8 paletas Aurevia */}
        <div className="mx-auto mt-2 flex max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px] text-[#EDE2D2]/85">
          <span className="inline-flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Paletas Aurevia (mismos datos y fotografías):</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {AUREVIA_COLOR_PALETTE_LIST.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate(`/demo/tema/${p.id.replace('_', '-')}`)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                  activePaletteId === p.id
                    ? 'bg-white text-[#141210]'
                    : 'border border-white/20 hover:border-white/50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/50"
                  style={{ backgroundColor: p.theme.backgroundColor }}
                />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <DemoRsvpHost scope={rsvpScope} />

      <UniversalInvitationRenderer
        key={`isabella-${activePaletteId}-${introReplayKey}-${showIntro ? 'intro' : 'direct'}`}
        config={effectiveConfig}
        signedUrls={{}}
        viewportMode={viewport}
        forceShowIntro={showIntro}
        slug="xv-isabella"
        playVisibilitySource="demo"
        demoRsvpScope={rsvpScope}
        onIntroDismissed={() => setShowIntro(false)}
      />
    </div>
  );
}

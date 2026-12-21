export type MotionQualityTier = 'high' | 'medium' | 'light';

export type AmbientSectionId =
  | 'portada'
  | 'celebraciones'
  | 'recorrido'
  | 'antes'
  | 'social'
  | 'play'
  | 'live'
  | 'recuerdos'
  | 'planes'
  | 'cierre';

export const AUREVIA_PALETTE = {
  deepEmerald: '#193B32',
  darkEmerald: '#081F17',
  champagne: '#B99A61',
  luminousGold: '#DFBD78',
  ivory: '#FAF8F3',
} as const;

export const MOTION_CONFIG = {
  textReveal: {
    yPercent: 110,
    duration: 0.6,
    ease: 'circ.out',
    baseStagger: 0.02,
    maxTotalDuration: 1.4,
  },
  scrollTrigger: {
    start: 'top bottom',
    end: 'bottom top',
    toggleActions: 'restart reset restart reset',
    once: false,
    scrub: false,
    markers: false,
    invalidateOnRefresh: true,
  },
  qualityScales: {
    high: { particles: 1, bokeh: 1, geometry: 1, cursorParallax: true },
    medium: { particles: 0.55, bokeh: 0.65, geometry: 0.6, cursorParallax: false },
    light: { particles: 0, bokeh: 0, geometry: 0, cursorParallax: false },
  },
} as const;

export interface AmbientSectionPreset {
  tone: 'dark' | 'light';
  particleCount: number;
  bokehCount: number;
  showBeam: boolean;
  showGeometry: boolean;
  edgeOnly?: boolean;
  energy: number; // 0.6 = calm, 1.0 = normal, 1.35 = dynamic
  accentColor: string;
  secondaryColor: string;
  parallaxStrength: number;
}

export const AMBIENT_SECTION_PRESETS: Record<AmbientSectionId, AmbientSectionPreset> = {
  portada: {
    tone: 'dark',
    particleCount: 14,
    bokehCount: 4,
    showBeam: true,
    showGeometry: true,
    energy: 0.9,
    accentColor: AUREVIA_PALETTE.luminousGold,
    secondaryColor: AUREVIA_PALETTE.deepEmerald,
    parallaxStrength: 12,
  },
  celebraciones: {
    tone: 'dark',
    particleCount: 10,
    bokehCount: 3,
    showBeam: true,
    showGeometry: false,
    edgeOnly: true,
    energy: 0.75,
    accentColor: AUREVIA_PALETTE.champagne,
    secondaryColor: AUREVIA_PALETTE.darkEmerald,
    parallaxStrength: 8,
  },
  recorrido: {
    tone: 'dark',
    particleCount: 10,
    bokehCount: 3,
    showBeam: true,
    showGeometry: true,
    energy: 0.8,
    accentColor: AUREVIA_PALETTE.luminousGold,
    secondaryColor: AUREVIA_PALETTE.deepEmerald,
    parallaxStrength: 10,
  },
  antes: {
    tone: 'light',
    particleCount: 8,
    bokehCount: 3,
    showBeam: true,
    showGeometry: false,
    edgeOnly: true,
    energy: 0.7,
    accentColor: AUREVIA_PALETTE.champagne,
    secondaryColor: AUREVIA_PALETTE.ivory,
    parallaxStrength: 8,
  },
  social: {
    tone: 'light',
    particleCount: 10,
    bokehCount: 3,
    showBeam: false,
    showGeometry: true,
    edgeOnly: true,
    energy: 0.85,
    accentColor: AUREVIA_PALETTE.champagne,
    secondaryColor: AUREVIA_PALETTE.deepEmerald,
    parallaxStrength: 10,
  },
  play: {
    tone: 'dark',
    particleCount: 16,
    bokehCount: 4,
    showBeam: true,
    showGeometry: true,
    energy: 1.3,
    accentColor: AUREVIA_PALETTE.luminousGold,
    secondaryColor: AUREVIA_PALETTE.champagne,
    parallaxStrength: 16,
  },
  live: {
    tone: 'dark',
    particleCount: 12,
    bokehCount: 4,
    showBeam: true,
    showGeometry: true,
    energy: 1.0,
    accentColor: AUREVIA_PALETTE.luminousGold,
    secondaryColor: AUREVIA_PALETTE.deepEmerald,
    parallaxStrength: 12,
  },
  recuerdos: {
    tone: 'light',
    particleCount: 10,
    bokehCount: 4,
    showBeam: true,
    showGeometry: false,
    edgeOnly: true,
    energy: 0.65,
    accentColor: AUREVIA_PALETTE.champagne,
    secondaryColor: AUREVIA_PALETTE.luminousGold,
    parallaxStrength: 8,
  },
  planes: {
    tone: 'light',
    particleCount: 6,
    bokehCount: 2,
    showBeam: false,
    showGeometry: false,
    edgeOnly: true,
    energy: 0.6,
    accentColor: AUREVIA_PALETTE.champagne,
    secondaryColor: AUREVIA_PALETTE.ivory,
    parallaxStrength: 6,
  },
  cierre: {
    tone: 'dark',
    particleCount: 16,
    bokehCount: 4,
    showBeam: true,
    showGeometry: true,
    energy: 0.95,
    accentColor: AUREVIA_PALETTE.luminousGold,
    secondaryColor: AUREVIA_PALETTE.deepEmerald,
    parallaxStrength: 14,
  },
};

export function detectDeviceMotionQuality(reducedMotion: boolean): MotionQualityTier {
  if (reducedMotion) return 'light';
  if (typeof window === 'undefined') return 'high';
  const cores = navigator.hardwareConcurrency ?? 8;
  const isNarrow = window.innerWidth < 768;
  const saveData = Boolean(
    (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
  );
  if (saveData || cores <= 2) return 'light';
  if (isNarrow || cores <= 4) return 'medium';
  return 'high';
}

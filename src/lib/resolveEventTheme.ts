import type { AureviaSocialConfig } from '@/features/social/types';
import type { InvitationConfig } from '@/types/template.types';

export interface ResolvedEventTheme {
  bg: string;
  surface: string;
  text: string;
  primary: string;
  secondary: string;
  accent: string;
  isDark: boolean;
  mutedText: string;
  hairline: string;
  fontHeading: string;
  fontBody: string;
  monogram: string;
  honorees: string;
  title: string;
  heroPhotoPath?: string;
  lightingRgb: string;
  ambientAnimationsEnabled: boolean;
  motionIntensity: 'subtle' | 'elegant' | 'dazzling';
  headerBg: string;
  headerText: string;
  ctaBg: string;
  ctaText: string;
}

export function isLightHexColor(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.54;
}

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '197, 160, 89';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

/**
 * Fuente única de identidad visual compartida entre Invitación, Social, Play y Live.
 * Hereda automáticamente colores, tipografías, monograma, fotografía y movimiento de `InvitationConfig`,
 * permitiendo excepciones opcionales en `AureviaSocialConfig` cuando `useInvitationTheme === false`.
 */
export function resolveEventTheme(
  invitationConfig?: Partial<InvitationConfig> | null,
  socialConfig?: Partial<AureviaSocialConfig> | null,
): ResolvedEventTheme {
  const th = invitationConfig?.theme;
  const inheritTheme = socialConfig?.useInvitationTheme !== false;

  const bg =
    (!inheritTheme && socialConfig?.customBackgroundColor) ||
    th?.backgroundColor ||
    '#FAF8F3';
  const surface =
    (!inheritTheme && socialConfig?.customSurfaceColor) ||
    th?.surfaceColor ||
    '#FFFFFF';
  const primary =
    (!inheritTheme && socialConfig?.customPrimaryColor) ||
    th?.primaryColor ||
    '#193B32';
  const secondary = th?.secondaryColor || '#EDE2D2';
  const accent =
    (!inheritTheme && socialConfig?.customAccentColor) ||
    th?.accentColor ||
    '#C5A059';
  const text = th?.textColor || (isLightHexColor(bg) ? '#1F2421' : '#FAF8F3');

  const isDark = !isLightHexColor(bg);
  const primaryIsLight = isLightHexColor(primary);

  const headerBg = primaryIsLight ? '#14261F' : primary;
  const headerText = '#FAF8F3';

  const ctaBg = isDark ? accent : primary;
  const ctaText = isLightHexColor(ctaBg) ? '#141210' : '#FAF8F3';

  return {
    bg,
    surface,
    text,
    primary,
    secondary,
    accent,
    isDark,
    mutedText: isDark ? 'rgba(250,248,243,0.72)' : 'rgba(31,36,33,0.68)',
    hairline: isDark ? `rgba(${hexToRgbTuple(accent)}, 0.3)` : `rgba(${hexToRgbTuple(accent)}, 0.32)`,
    fontHeading: `"${th?.fontHeading || 'Cormorant Garamond'}", Georgia, serif`,
    fontBody: `"${th?.fontBody || 'Manrope'}", system-ui, sans-serif`,
    monogram:
      socialConfig?.useEventMonogram === false
        ? ''
        : invitationConfig?.monogram || '',
    honorees: invitationConfig?.honorees || invitationConfig?.title || 'AUREVIA',
    title:
      (!inheritTheme && socialConfig?.customCoverHeadline?.trim()) ||
      invitationConfig?.title ||
      'Aurevia Social',
    heroPhotoPath:
      socialConfig?.useEventHeroPhoto === false
        ? undefined
        : invitationConfig?.heroPhotoPath || undefined,
    lightingRgb: hexToRgbTuple(accent),
    ambientAnimationsEnabled: socialConfig?.ambientAnimationsEnabled !== false,
    motionIntensity: socialConfig?.motionIntensity ?? 'elegant',
    headerBg,
    headerText,
    ctaBg,
    ctaText,
  };
}

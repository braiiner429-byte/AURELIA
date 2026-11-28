import { UNIVERSAL_STYLE_PRESETS, type StylePresetId } from '@/lib/stylePresets';
import type { InvitationConfig } from '@/types/template.types';
import type { PlayV2Config } from './types';

export interface PlayV2ResolvedTheme {
  presetId: StylePresetId;
  presetName: string;
  occasionTag: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  elevatedSurfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  fontHeading: string;
  fontEditorial: string;
  fontBody: string;
  monogram: string;
  honorees: string;
  eventTitle: string;
  heroImageUrl: string;
  ornamentStyle: 'classic' | 'botanical' | 'geometric' | 'minimal';
  buttonStyle: 'pill' | 'editorial' | 'outline_gold';
  isDarkSurface: boolean;
  primaryButtonTextColor: string;
  accentButtonTextColor: string;
  ambientGlowColor: string;
  hairlineBorder: string;
  strongBorder: string;
  cardShadow: string;
  // Escenario teatral para Portada, Desbloqueos, Gran Final y Play TV 16:9
  stageBg: string;
  stageSecondaryBg: string;
  stageSurface: string;
  stageText: string;
  stageMutedText: string;
  stageBorder: string;
  stageSpotlight: string;
}

export function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return { r: 25, g: 59, b: 50 };
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return { r: 25, g: 59, b: 50 };
  return { r, g, b };
}

function mixHex(hexA: string, hexB: string, weightA: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightA));
  const r = Math.round(a.r * w + b.r * (1 - w));
  const g = Math.round(a.g * w + b.g * (1 - w));
  const bl = Math.round(a.b * w + b.b * (1 - w));
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Sistema de Diseño Signature para Aurevia Play V2.
 * Hereda automáticamente la identidad visual seleccionada en Aurevia Studio
 * sin imponer el verde esmeralda a otros estilos, usando la paleta corporativa
 * (#193B32, #162C24, #B99A61, #FAF8F3, #EDE5D8) únicamente como respaldo.
 */
export function resolvePlayV2Theme(
  invitationConfig?: Partial<InvitationConfig> | null,
  playConfig?: Partial<PlayV2Config> | null,
  forcedPresetId?: StylePresetId | null,
): PlayV2ResolvedTheme {
  const override = playConfig?.visualOverride;
  const useInvitation = override?.useInvitationTheme !== false;

  const resolvedPresetId = (
    forcedPresetId ||
    (!useInvitation && override?.stylePresetId
      ? override.stylePresetId
      : invitationConfig?.stylePresetId) ||
    'royal_emerald'
  ) as StylePresetId;

  const preset = UNIVERSAL_STYLE_PRESETS[resolvedPresetId] ?? UNIVERSAL_STYLE_PRESETS.royal_emerald;

  // Si forcedPresetId se pasa (ej. selector de identidades en demo), usar el tema del preset directamente;
  // en eventos reales de Studio, priorizar invitationConfig.theme si useInvitation está activo.
  const baseTheme =
    !forcedPresetId && useInvitation && invitationConfig?.theme
      ? invitationConfig.theme
      : preset.theme ?? {
          primaryColor: '#193B32',
          secondaryColor: '#43584C',
          accentColor: '#B99A61',
          backgroundColor: '#FAF8F3',
          surfaceColor: '#FFFFFF',
          textColor: '#162C24',
          fontHeading: 'Cormorant Garamond',
          fontBody: 'Manrope',
        };

  const primaryColor =
    (!forcedPresetId && !useInvitation && override?.primaryColor) ||
    baseTheme.primaryColor ||
    '#193B32';
  const secondaryColor =
    (!forcedPresetId && !useInvitation && override?.secondaryColor) ||
    baseTheme.secondaryColor ||
    '#43584C';
  const accentColor =
    (!forcedPresetId && !useInvitation && override?.accentColor) ||
    baseTheme.accentColor ||
    '#B99A61';
  const backgroundColor =
    (!forcedPresetId && !useInvitation && override?.backgroundColor) ||
    baseTheme.backgroundColor ||
    '#FAF8F3';
  const surfaceColor =
    (!forcedPresetId && !useInvitation && override?.surfaceColor) ||
    baseTheme.surfaceColor ||
    '#FFFFFF';
  const textColor =
    (!forcedPresetId && !useInvitation && override?.textColor) ||
    baseTheme.textColor ||
    '#162C24';
  const fontHeading =
    (!forcedPresetId && !useInvitation && override?.fontHeading) ||
    baseTheme.fontHeading ||
    'Cormorant Garamond';
  const fontBody =
    (!forcedPresetId && !useInvitation && override?.fontBody) ||
    baseTheme.fontBody ||
    'Manrope';

  // Tipografía editorial mixta para preguntas largas, cartas y narrativa (evita bloques ALL-CAPS pesados)
  const fontEditorial =
    fontHeading === 'Cinzel' ? '"Cormorant Garamond", Georgia, serif' : `"${fontHeading}", Georgia, serif`;

  const isDarkSurface = !isLightHex(backgroundColor);

  const elevatedSurfaceColor = isDarkSurface
    ? mixHex(surfaceColor, '#FFFFFF', 0.93)
    : '#FFFFFF';

  const mutedTextColor = isDarkSurface
    ? rgba(textColor, 0.68)
    : rgba(textColor, 0.64);

  const hairlineBorder = isDarkSurface
    ? rgba(accentColor, 0.24)
    : rgba(accentColor, 0.28);

  const strongBorder = isDarkSurface
    ? rgba(accentColor, 0.52)
    : rgba(accentColor, 0.48);

  const cardShadow = isDarkSurface
    ? `0 20px 50px -16px rgba(0, 0, 0, 0.65), 0 0 0 1px ${rgba(accentColor, 0.14)}`
    : `0 18px 42px -18px ${rgba(primaryColor, 0.12)}, 0 2px 10px -4px rgba(16, 20, 18, 0.04)`;

  // Escenario teatral nocturno/editorial derivado armónicamente de cada plantilla
  const baseStageSeed = isDarkSurface
    ? backgroundColor
    : isLightHex(primaryColor)
      ? secondaryColor
      : primaryColor;

  const stageBg = isDarkSurface
    ? mixHex(backgroundColor, '#06080B', 0.82)
    : mixHex(baseStageSeed, '#0B0E0D', 0.42);

  const stageSecondaryBg = isDarkSurface
    ? surfaceColor
    : mixHex(baseStageSeed, '#141918', 0.58);

  const stageSurface = isDarkSurface
    ? rgba(surfaceColor, 0.86)
    : rgba(mixHex(baseStageSeed, '#1B2220', 0.52), 0.84);

  return {
    presetId: resolvedPresetId,
    presetName: preset.name,
    occasionTag: preset.occasionHint,
    primaryColor,
    secondaryColor,
    accentColor,
    backgroundColor,
    surfaceColor,
    elevatedSurfaceColor,
    textColor,
    mutedTextColor,
    fontHeading,
    fontEditorial,
    fontBody,
    monogram: override?.monogram || invitationConfig?.monogram || 'A · P',
    honorees: invitationConfig?.honorees || 'Nuestra Celebración',
    eventTitle: invitationConfig?.title || 'Aurevia Play',
    heroImageUrl: '/images/editorial/demo-xv-cover.jpg',
    ornamentStyle: preset.identity.ornamentStyle,
    buttonStyle: preset.identity.buttonStyle,
    isDarkSurface,
    primaryButtonTextColor: isLightHex(primaryColor) ? '#101412' : '#FAF8F3',
    accentButtonTextColor: isLightHex(accentColor) ? '#121413' : '#FAF8F3',
    ambientGlowColor: rgba(accentColor, isDarkSurface ? 0.22 : 0.16),
    hairlineBorder,
    strongBorder,
    cardShadow,
    stageBg,
    stageSecondaryBg,
    stageSurface,
    stageText: '#FAF8F3',
    stageMutedText: 'rgba(250, 248, 243, 0.68)',
    stageBorder: rgba(accentColor, 0.34),
    stageSpotlight: rgba(accentColor, 0.24),
  };
}

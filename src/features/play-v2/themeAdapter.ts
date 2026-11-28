import { UNIVERSAL_STYLE_PRESETS, type StylePresetId } from '@/lib/stylePresets';
import type { InvitationConfig } from '@/types/template.types';
import type { PlayV2Config } from './types';

export interface PlayV2ResolvedTheme {
  presetName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  fontHeading: string;
  fontBody: string;
  monogram: string;
  honorees: string;
  eventTitle: string;
  isDarkSurface: boolean;
  primaryButtonTextColor: string;
  accentButtonTextColor: string;
  ambientGlowColor: string;
}

export function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

/**
 * Hereda automáticamente la identidad visual publicada de la invitación de Aurevia Studio,
 * con respaldo en los colores oficiales de Aurevia (#193B32, #162C24, #B99A61, #FAF8F3)
 * y permitiendo personalización exclusiva de Play V2 sin modificar la invitación.
 */
export function resolvePlayV2Theme(
  invitationConfig?: Partial<InvitationConfig> | null,
  playConfig?: Partial<PlayV2Config> | null,
): PlayV2ResolvedTheme {
  const override = playConfig?.visualOverride;
  const useInvitation = override?.useInvitationTheme !== false;

  const presetId = (
    !useInvitation && override?.stylePresetId
      ? override.stylePresetId
      : invitationConfig?.stylePresetId
  ) as StylePresetId | undefined;
  const preset = presetId ? UNIVERSAL_STYLE_PRESETS[presetId] : undefined;

  const baseTheme =
    useInvitation && invitationConfig?.theme
      ? invitationConfig.theme
      : preset?.theme ?? {
          primaryColor: '#193B32',
          secondaryColor: '#43584C',
          accentColor: '#B99A61',
          backgroundColor: '#FAF8F3',
          surfaceColor: '#FFFFFF',
          textColor: '#162C24',
          fontHeading: 'Cormorant Garamond',
          fontBody: 'Manrope',
        };

  const primaryColor = (!useInvitation && override?.primaryColor) || baseTheme.primaryColor || '#193B32';
  const secondaryColor =
    (!useInvitation && override?.secondaryColor) || baseTheme.secondaryColor || '#43584C';
  const accentColor = (!useInvitation && override?.accentColor) || baseTheme.accentColor || '#B99A61';
  const backgroundColor =
    (!useInvitation && override?.backgroundColor) || baseTheme.backgroundColor || '#FAF8F3';
  const surfaceColor =
    (!useInvitation && override?.surfaceColor) || baseTheme.surfaceColor || '#FFFFFF';
  const textColor = (!useInvitation && override?.textColor) || baseTheme.textColor || '#162C24';
  const fontHeading =
    (!useInvitation && override?.fontHeading) || baseTheme.fontHeading || 'Cormorant Garamond';
  const fontBody = (!useInvitation && override?.fontBody) || baseTheme.fontBody || 'Manrope';

  const isDarkSurface = !isLightHex(backgroundColor);

  return {
    presetName: preset?.name ?? 'Aurevia Luxury',
    primaryColor,
    secondaryColor,
    accentColor,
    backgroundColor,
    surfaceColor,
    textColor,
    fontHeading,
    fontBody,
    monogram: override?.monogram || invitationConfig?.monogram || 'A · P',
    honorees: invitationConfig?.honorees || 'Nuestra Celebración',
    eventTitle: invitationConfig?.title || 'Aurevia Play',
    isDarkSurface,
    primaryButtonTextColor: isLightHex(primaryColor) ? '#101412' : '#FAF8F3',
    accentButtonTextColor: isLightHex(accentColor) ? '#101412' : '#FAF8F3',
    ambientGlowColor: `${accentColor}38`,
  };
}

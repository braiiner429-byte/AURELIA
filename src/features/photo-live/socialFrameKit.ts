import type {
  KitCaptionSpec,
  KitHoleRect,
  PhotoFormatId,
  PhotoFrameDefinition,
} from './types';

export type SocialKitFormatKey = '1440' | '1920';
export type SocialKitPhotoFormat = 'portrait_3_4' | 'vertical_9_16';

export interface SocialKitFrameSpec {
  id: string;
  name: string;
  file: string;
  holes: readonly KitHoleRect[];
  caption: KitCaptionSpec;
}

/**
 * Diseños explícitamente excluidos de esta colección de 14 marcos de Aurevia Social.
 */
export const EXCLUDED_SOCIAL_KIT_NAMES = [
  'Riviera',
  'Pétalo',
  'Umbral',
  'Fiesta',
  'Flash',
] as const;

export const SOCIAL_KIT_NO_FRAME_ID = 'sin-marco';

/**
 * Catálogo oficial de los 14 marcos aprobados (kit/marcos.json):
 * - 11 diseños de la Colección 02 (vol2-1 .. vol2-11)
 * - 3 diseños añadidos: Dos instantes, La historia de hoy y Contactos
 * Identificadores estables e independientes del orden del arreglo.
 */
export const SOCIAL_FRAME_KIT: Record<SocialKitFormatKey, readonly SocialKitFrameSpec[]> = {
  '1440': [
    {
      id: 'dos-instantes',
      name: 'Dos instantes',
      file: 'dos-instantes.png',
      holes: [
        [54, 54, 972, 584],
        [54, 659, 972, 584],
      ],
      caption: [540, 1390, 37, '#123e35', 'serif', 865],
    },
    {
      id: 'historia-de-hoy',
      name: 'La historia de hoy',
      file: 'historia-de-hoy.png',
      holes: [
        [40, 40, 1000, 723],
        [40, 783, 490, 463],
        [550, 783, 490, 463],
      ],
      caption: [540, 1391, 40, '#fff4dc', 'serif', 865],
    },
    {
      id: 'contactos',
      name: 'Contactos',
      file: 'contactos.png',
      holes: [
        [40, 115, 490, 555],
        [550, 115, 490, 555],
        [40, 732, 490, 555],
        [550, 732, 490, 555],
      ],
      caption: [540, 1391, 39, '#12101a', 'mono', 865],
    },
    {
      id: 'vol2-1',
      name: 'Analog · 400',
      file: 'vol2-1.png',
      holes: [[68, 70, 944, 1278]],
      caption: [540, 1414, 31, '#ff9947', 'mono', 880],
    },
    {
      id: 'vol2-2',
      name: 'Analog · Negativo',
      file: 'vol2-2.png',
      holes: [[36, 95, 1008, 1237]],
      caption: [540, 1414, 31, '#ede4cf', 'mono', 880],
    },
    {
      id: 'vol2-3',
      name: 'Analog · Ámbar',
      file: 'vol2-3.png',
      holes: [[49, 43, 982, 1285]],
      caption: [540, 1414, 31, '#ffbc59', 'mono', 880],
    },
    {
      id: 'vol2-4',
      name: 'Instant · Siempre',
      file: 'vol2-4.png',
      holes: [[55, 55, 970, 1172]],
      caption: [540, 1360, 35, '#201e1c', 'serif', 915],
    },
    {
      id: 'vol2-5',
      name: 'Instant · Con cariño',
      file: 'vol2-5.png',
      holes: [[40, 40, 1000, 1187]],
      caption: [384, 1394, 47, '#671f32', 'serif', 666],
    },
    {
      id: 'vol2-6',
      name: 'Instant · Recorte',
      file: 'vol2-6.png',
      holes: [[64, 64, 952, 1163]],
      caption: [540, 1360, 35, '#201e1c', 'serif', 915],
    },
    {
      id: 'vol2-7',
      name: 'Editorial · Momentos',
      file: 'vol2-7.png',
      holes: [[44, 189, 992, 1103]],
      caption: [540, 1356, 43, '#201e1c', 'serif', 950],
    },
    {
      id: 'vol2-8',
      name: 'Editorial · Álbum',
      file: 'vol2-8.png',
      holes: [[115, 42, 923, 1222]],
      caption: [748, 1390, 37, '#fff9ed', 'serif', 550],
    },
    {
      id: 'vol2-9',
      name: 'Editorial · La noche',
      file: 'vol2-9.png',
      holes: [[38, 40, 1004, 1179]],
      caption: [540, 1423, 28, '#fff9ed', 'sans', 965],
    },
    {
      id: 'vol2-10',
      name: 'Photobooth · Tira',
      file: 'vol2-10.png',
      holes: [
        [55, 99, 970, 390],
        [55, 501, 970, 390],
        [55, 903, 970, 390],
      ],
      caption: [540, 1363, 46, '#fff9ed', 'serif', 973],
    },
    {
      id: 'vol2-11',
      name: 'Photobooth · Cuatro',
      file: 'vol2-11.png',
      holes: [
        [39, 96, 493, 591],
        [548, 96, 493, 591],
        [39, 703, 493, 591],
        [548, 703, 493, 591],
      ],
      caption: [540, 1363, 46, '#671f32', 'serif', 973],
    },
  ],
  '1920': [
    {
      id: 'dos-instantes',
      name: 'Dos instantes',
      file: 'dos-instantes.png',
      holes: [
        [54, 54, 972, 824],
        [54, 899, 972, 824],
      ],
      caption: [540, 1870, 37, '#123e35', 'serif', 865],
    },
    {
      id: 'historia-de-hoy',
      name: 'La historia de hoy',
      file: 'historia-de-hoy.png',
      holes: [
        [40, 40, 1000, 1016],
        [40, 1076, 490, 650],
        [550, 1076, 490, 650],
      ],
      caption: [540, 1871, 40, '#fff4dc', 'serif', 865],
    },
    {
      id: 'contactos',
      name: 'Contactos',
      file: 'contactos.png',
      holes: [
        [40, 115, 490, 795],
        [550, 115, 490, 795],
        [40, 972, 490, 795],
        [550, 972, 490, 795],
      ],
      caption: [540, 1871, 39, '#12101a', 'mono', 865],
    },
    {
      id: 'vol2-1',
      name: 'Analog · 400',
      file: 'vol2-1.png',
      holes: [[68, 70, 944, 1758]],
      caption: [540, 1894, 31, '#ff9947', 'mono', 880],
    },
    {
      id: 'vol2-2',
      name: 'Analog · Negativo',
      file: 'vol2-2.png',
      holes: [[36, 95, 1008, 1717]],
      caption: [540, 1894, 31, '#ede4cf', 'mono', 880],
    },
    {
      id: 'vol2-3',
      name: 'Analog · Ámbar',
      file: 'vol2-3.png',
      holes: [[49, 43, 982, 1765]],
      caption: [540, 1894, 31, '#ffbc59', 'mono', 880],
    },
    {
      id: 'vol2-4',
      name: 'Instant · Siempre',
      file: 'vol2-4.png',
      holes: [[55, 55, 970, 1652]],
      caption: [540, 1840, 35, '#201e1c', 'serif', 915],
    },
    {
      id: 'vol2-5',
      name: 'Instant · Con cariño',
      file: 'vol2-5.png',
      holes: [[40, 40, 1000, 1667]],
      caption: [384, 1874, 47, '#671f32', 'serif', 666],
    },
    {
      id: 'vol2-6',
      name: 'Instant · Recorte',
      file: 'vol2-6.png',
      holes: [[64, 64, 952, 1643]],
      caption: [540, 1840, 35, '#201e1c', 'serif', 915],
    },
    {
      id: 'vol2-7',
      name: 'Editorial · Momentos',
      file: 'vol2-7.png',
      holes: [[44, 189, 992, 1583]],
      caption: [540, 1836, 43, '#201e1c', 'serif', 950],
    },
    {
      id: 'vol2-8',
      name: 'Editorial · Álbum',
      file: 'vol2-8.png',
      holes: [[115, 42, 923, 1702]],
      caption: [748, 1870, 37, '#fff9ed', 'serif', 550],
    },
    {
      id: 'vol2-9',
      name: 'Editorial · La noche',
      file: 'vol2-9.png',
      holes: [[38, 40, 1004, 1659]],
      caption: [540, 1903, 28, '#fff9ed', 'sans', 965],
    },
    {
      id: 'vol2-10',
      name: 'Photobooth · Tira',
      file: 'vol2-10.png',
      holes: [
        [55, 99, 970, 550],
        [55, 661, 970, 550],
        [55, 1223, 970, 550],
      ],
      caption: [540, 1843, 46, '#fff9ed', 'serif', 973],
    },
    {
      id: 'vol2-11',
      name: 'Photobooth · Cuatro',
      file: 'vol2-11.png',
      holes: [
        [39, 96, 493, 831],
        [548, 96, 493, 831],
        [39, 943, 493, 831],
        [548, 943, 493, 831],
      ],
      caption: [540, 1843, 46, '#671f32', 'serif', 973],
    },
  ],
};

export function toKitFormatKey(format: PhotoFormatId): SocialKitFormatKey {
  return format === 'portrait_3_4' ? '1440' : '1920';
}

export function getKitFolderName(format: SocialKitPhotoFormat): '3x4' | '9x16' {
  return format === 'portrait_3_4' ? '3x4' : '9x16';
}

/**
 * Busca un marco del kit estrictamente por su identificador estable (nunca por índice).
 */
export function findSocialKitSpecById(
  id: string,
  format: SocialKitPhotoFormat,
): SocialKitFrameSpec | undefined {
  const key = toKitFormatKey(format);
  return SOCIAL_FRAME_KIT[key].find((item) => item.id === id);
}

export function getRequiredSlotCount(frame: PhotoFrameDefinition): number {
  if (frame.kitHoles && frame.kitHoles.length > 0) {
    return frame.kitHoles.length;
  }
  return 1;
}

/**
 * Construye la colección aprobada de Aurevia Social:
 * opción "Sin marco" + los 14 marcos PNG transparentes con IDs estables.
 */
export function buildSocialKitFrames(
  format: SocialKitPhotoFormat,
  eventCaptionText: string,
  options?: {
    primaryColor?: string;
    accentColor?: string;
    includeNoFrame?: boolean;
  },
): PhotoFrameDefinition[] {
  const key = toKitFormatKey(format);
  const folder = getKitFolderName(format);
  const width = 1080;
  const height = format === 'portrait_3_4' ? 1440 : 1920;
  const cleanCaption = eventCaptionText.trim();
  const primaryColor = options?.primaryColor || '#193B32';
  const accentColor = options?.accentColor || '#B99A61';

  const result: PhotoFrameDefinition[] = [];

  if (options?.includeNoFrame !== false) {
    result.push({
      id: SOCIAL_KIT_NO_FRAME_ID,
      kitFrameId: SOCIAL_KIT_NO_FRAME_ID,
      name: 'Sin marco',
      format,
      width,
      height,
      storagePath: null,
      order: 0,
      active: true,
      isDefault: false,
      isFrameless: true,
      safeArea: { topPct: 0, rightPct: 0, bottomPct: 0, leftPct: 0 },
      editableText: cleanCaption,
      primaryColor,
      accentColor,
      kitHoles: [[0, 0, width, height]],
      version: 3,
    });
  }

  SOCIAL_FRAME_KIT[key].forEach((spec, idx) => {
    result.push({
      id: spec.id,
      kitFrameId: spec.id,
      name: spec.name,
      format,
      width,
      height,
      storagePath: null,
      order: idx + 1,
      active: true,
      isDefault: spec.id === 'vol2-4',
      safeArea: { topPct: 4, rightPct: 4, bottomPct: 10, leftPct: 4 },
      editableText: cleanCaption,
      primaryColor,
      accentColor,
      kitOverlayUrl: `/frames/social-kit/${folder}/${spec.file}`,
      kitThumbUrl: `/frames/social-kit/thumbs/${folder}/${spec.file}`,
      kitHoles: spec.holes,
      kitCaption: spec.caption,
      version: 3,
    });
  });

  return result;
}

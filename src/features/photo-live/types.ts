export type PhotoFormatId =
  | 'vertical_9_16'
  | 'portrait_3_4'
  | 'square_1_1'
  | 'landscape_4_3'
  | 'landscape_16_9';

export interface PhotoFormatSpec {
  id: PhotoFormatId;
  label: string;
  aspectRatio: number;
  width: number;
  height: number;
}

export const PHOTO_FORMATS: Record<PhotoFormatId, PhotoFormatSpec> = {
  vertical_9_16: {
    id: 'vertical_9_16',
    label: 'Vertical 9:16',
    aspectRatio: 9 / 16,
    width: 1080,
    height: 1920,
  },
  portrait_3_4: {
    id: 'portrait_3_4',
    label: 'Retrato 3:4',
    aspectRatio: 3 / 4,
    width: 1200,
    height: 1600,
  },
  square_1_1: {
    id: 'square_1_1',
    label: 'Cuadrado 1:1',
    aspectRatio: 1,
    width: 1440,
    height: 1440,
  },
  landscape_4_3: {
    id: 'landscape_4_3',
    label: 'Horizontal 4:3',
    aspectRatio: 4 / 3,
    width: 1600,
    height: 1200,
  },
  landscape_16_9: {
    id: 'landscape_16_9',
    label: 'Panorámico 16:9',
    aspectRatio: 16 / 9,
    width: 1920,
    height: 1080,
  },
};

export type FrameFamily =
  | 'signature'
  | 'royal_celebration'
  | 'golden_night'
  | 'editorial'
  | 'botanical'
  | 'photo_stories'
  | 'memories_collection';

export type LegacyPresetStyle = 'wedding_ivory' | 'xv_emerald' | 'birthday_gold' | 'minimal_gold';

export type PhotoLiveAvailability = 'always' | 'before' | 'during' | 'after';

export type KitCaptionFont = 'serif' | 'mono' | 'sans';

export type KitHoleRect = readonly [x: number, y: number, w: number, h: number];

export type KitCaptionSpec = readonly [
  cx: number,
  cy: number,
  size: number,
  color: string,
  font: KitCaptionFont,
  maxWidth: number,
];

export interface PhotoFrameDefinition {
  id: string;
  name: string;
  eventId?: string;
  format: PhotoFormatId;
  width: number;
  height: number;
  /** Ruta en Supabase Storage para marcos subidos, o null si es marco editorial generado */
  storagePath: string | null;
  /** Familia profesional adaptable (Signature, Botanical, Editorial, Golden Night) */
  family?: FrameFamily;
  /** Preset heredado para compatibilidad con configuraciones previas */
  presetStyle?: LegacyPresetStyle;
  order: number;
  active: boolean;
  isDefault?: boolean;
  safeArea: { topPct: number; rightPct: number; bottomPct: number; leftPct: number };
  editableText: string;
  subtitleDate?: string;
  monogram?: string;
  primaryColor?: string;
  accentColor?: string;
  textPosition?: 'top' | 'bottom';
  version: number;
  /** Identificador estable del kit oficial de 14 marcos (o 'sin-marco') */
  kitFrameId?: string;
  /** Ruta pública al PNG transparente a resolución completa (1080x1440 o 1080x1920) */
  kitOverlayUrl?: string;
  /** Ruta pública a la miniatura ligera para el carrusel táctil */
  kitThumbUrl?: string;
  /** Rectángulos [x, y, w, h] en píxeles donde se recortan las fotografías */
  kitHoles?: readonly KitHoleRect[];
  /** Especificación de texto al pie [cx, cy, size, color, font, maxWidth] */
  kitCaption?: KitCaptionSpec;
  /** Indica la opción "Sin marco" (foto limpia a pantalla completa) */
  isFrameless?: boolean;
}

export interface PhotoLiveSettings {
  enabled: boolean;
  availability?: PhotoLiveAvailability;
  allowedFormats?: PhotoFormatId[];
  maxResolutionPx: number;
  allowFileFallback: boolean;
  allowDownloads: boolean;
  frames: PhotoFrameDefinition[];
}

export const DEFAULT_PHOTO_LIVE_SETTINGS: PhotoLiveSettings = {
  enabled: true,
  availability: 'always',
  allowedFormats: ['portrait_3_4', 'vertical_9_16', 'square_1_1', 'landscape_4_3'],
  maxResolutionPx: 1920,
  allowFileFallback: true,
  allowDownloads: true,
  frames: [],
};

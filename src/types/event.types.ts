import { z } from 'zod';

export type EventType = 'wedding' | 'quinceanera' | 'birthday_vip' | 'corporate' | 'other';
export type EventStatus = 'draft' | 'published' | 'live' | 'archived';
export type UserRole = 'superadmin' | 'organizer' | 'guest';

export type ThemeConfig = {
  preset: 'aurevia_emerald' | 'aurevia_champagne' | 'aurevia_graphite';
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontHeading: string;
  fontBody: string;
};

export type EnabledModules = {
  rsvp: boolean;
  tables: boolean;
  gallery: boolean;
  guestbook: boolean;
  big_screen: boolean;
  games: boolean;
};

export type ProfileRecord = {
  id: string;
  email: string | null;
  full_name: string;
  role: UserRole;
  is_anonymous: boolean;
  created_at: string;
  updated_at: string;
};

export type EventRecord = {
  id: string;
  owner_id: string;
  slug: string;
  title: string;
  subtitle: string;
  event_type: EventType;
  status: EventStatus;
  event_date: string | null;
  timezone: string;
  venue_name: string;
  venue_address: string;
  maps_url: string;
  dress_code: string;
  template_id: 'luxury_classic' | 'royal_emerald' | 'golden_night' | 'xv_glam';
  theme_config: ThemeConfig;
  enabled_modules: EnabledModules;
  draft_config: Record<string, unknown>;
  published_config: Record<string, unknown> | null;
  published_version: number;
  published_at: string | null;
  rsvp_deadline: string | null;
  table_welcome_note: string;
  require_guest_pin: boolean;
  is_test_data: boolean;
  created_at: string;
  updated_at: string;
};

export type EventAssetRecord = {
  id: string;
  event_id: string;
  uploaded_by: string;
  storage_path: string;
  asset_kind: 'hero_cover' | 'couple_portrait' | 'brand_logo' | 'invitation_pdf' | 'gallery_image';
  mime_type: string;
  file_size: number;
  created_at: string;
};

export type EventConfigVersionRecord = {
  id: string;
  event_id: string;
  version_number: number;
  action: 'draft_save' | 'publish' | 'unpublish';
  config_snapshot: Record<string, unknown>;
  created_by: string;
  created_at: string;
};

export const THEME_PRESETS: Record<ThemeConfig['preset'], ThemeConfig> = {
  aurevia_emerald: {
    preset: 'aurevia_emerald',
    primaryColor: '#14261F',
    accentColor: '#C5A059',
    backgroundColor: '#FAF7F2',
    textColor: '#1F2421',
    fontHeading: 'Cormorant Garamond',
    fontBody: 'Montserrat',
  },
  aurevia_champagne: {
    preset: 'aurevia_champagne',
    primaryColor: '#1F2421',
    accentColor: '#C5A059',
    backgroundColor: '#FAF7F2',
    textColor: '#1F2421',
    fontHeading: 'Cinzel',
    fontBody: 'Montserrat',
  },
  aurevia_graphite: {
    preset: 'aurevia_graphite',
    primaryColor: '#1F2421',
    accentColor: '#D4AF37',
    backgroundColor: '#F5F2EB',
    textColor: '#14261F',
    fontHeading: 'Cormorant Garamond',
    fontBody: 'Montserrat',
  },
};

export const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const eventFormSchema = z.object({
  title: z.string().trim().min(2, 'El título debe tener al menos 2 caracteres').max(140),
  subtitle: z.string().trim().max(180).default(''),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'El slug debe tener mínimo 3 caracteres')
    .max(80, 'Máximo 80 caracteres')
    .regex(slugRegex, 'Usa solo minúsculas, números y guiones (ej. boda-sofia-carlos)'),
  event_type: z.enum(['wedding', 'quinceanera', 'birthday_vip', 'corporate', 'other']),
  status: z.enum(['draft', 'published', 'live', 'archived']),
  event_date: z.string().optional().nullable(),
  timezone: z.string().min(2).default('America/Bogota'),
  venue_name: z.string().trim().max(160).default(''),
  venue_address: z.string().trim().max(240).default(''),
  maps_url: z
    .string()
    .trim()
    .refine((v) => v === '' || v.startsWith('https://') || v.startsWith('http://'), {
      message: 'La URL del mapa debe iniciar por https:// o http://',
    })
    .default(''),
  dress_code: z.string().trim().max(180).default(''),
  is_test_data: z.boolean().default(false),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;

export const duplicateEventSchema = z.object({
  new_slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Mínimo 3 caracteres')
    .max(80)
    .regex(slugRegex, 'Usa solo minúsculas, números y guiones'),
  new_title: z.string().trim().min(2, 'Mínimo 2 caracteres').max(140),
});

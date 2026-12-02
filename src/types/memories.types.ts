import { z } from 'zod';

export type ModerationStatus = 'pending' | 'approved' | 'rejected' | 'hidden';

export type EventMediaSettingsRecord = {
  event_id: string;
  gallery_enabled: boolean;
  guestbook_enabled: boolean;
  voice_enabled?: boolean;
  voice_max_duration_seconds?: number;
  voice_moderation_required?: boolean;
  host_welcome_audio_path?: string;
  host_welcome_audio_mime?: string;
  host_welcome_audio_duration?: number;
  memories_open_at: string | null;
  memories_close_at: string | null;
  album_expires_at: string | null;
  max_photos_per_participant: number;
  storage_quota_bytes: number;
  max_resolution_px: number;
  moderation_required: boolean;
  allow_guest_downloads: boolean;
  allow_table_filter: boolean;
  qr_mode: 'general' | 'by_table';
  welcome_headline: string;
  welcome_subtext: string;
  privacy_notice: string;
  retention_days: number;
  updated_at: string;
};

export type EventStorageUsageRecord = {
  event_id: string;
  used_bytes: number;
  media_count: number;
  approved_count: number;
  pending_count: number;
  rejected_count: number;
  voice_bytes?: number;
  voice_count?: number;
  updated_at: string;
};

export type VoiceMessageRecord = {
  id: string;
  event_id?: string;
  author_name: string;
  storage_path: string;
  mime_type: string;
  duration_seconds: number;
  file_size_bytes?: number;
  moderation_status?: ModerationStatus;
  is_featured: boolean;
  created_at: string;
  signedUrl?: string | null;
};

export type HostWelcomeAudio = {
  storage_path: string;
  mime_type: string;
  duration_seconds: number;
  signedUrl?: string | null;
};

export type MediaRecord = {
  id: string;
  event_id: string;
  upload_id: string | null;
  uploader_user_id: string;
  invitation_group_id: string | null;
  table_id: string | null;
  participant_name: string;
  caption: string;
  is_minor_protected: boolean;
  consent_accepted: boolean;
  consent_at: string | null;
  moderation_status: ModerationStatus;
  is_featured: boolean;
  original_path: string;
  thumb_path: string;
  unframed_path?: string | null;
  frame_id?: string | null;
  frame_version?: number | null;
  allow_big_screen?: boolean;
  mime_type: string;
  width: number;
  height: number;
  file_size_bytes: number;
  thumb_size_bytes: number;
  file_sha256: string;
  moderated_at: string | null;
  moderated_by: string | null;
  created_at: string;
};

export type MediaWithUrls = MediaRecord & {
  thumbUrl: string | null;
  originalUrl: string | null;
  table_number?: number | null;
  table_name?: string | null;
  isFavorite?: boolean;
};

export type GalleryMediaItem = {
  id: string;
  participant_name: string;
  caption: string;
  is_featured: boolean;
  is_minor_protected: boolean;
  consent_accepted?: boolean;
  allow_big_screen?: boolean;
  moderation_status?: ModerationStatus;
  original_path: string;
  thumb_path: string;
  unframed_path?: string | null;
  frame_id?: string | null;
  frame_version?: number | null;
  width: number;
  height: number;
  table_id: string | null;
  table_number: number | null;
  table_name: string | null;
  created_at: string;
  thumbUrl: string | null;
  originalUrl: string | null;
};

export type GuestMessageRecord = {
  id: string;
  event_id: string;
  author_user_id: string;
  invitation_group_id: string | null;
  table_id: string | null;
  author_name: string;
  message_text: string;
  signature_data_url: string;
  consent_accepted: boolean;
  moderation_status: ModerationStatus;
  is_featured: boolean;
  moderated_at: string | null;
  moderated_by: string | null;
  created_at: string;
};

export type MediaModerationLogRecord = {
  id: string;
  event_id: string;
  media_id: string | null;
  action: 'approve' | 'reject' | 'feature' | 'unfeature' | 'delete';
  note: string;
  performed_by: string;
  created_at: string;
};

export type MemoriesPortalContext = {
  ok: boolean;
  error?: string;
  event?: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    event_date: string;
    published_config: Record<string, unknown>;
  };
  settings?: EventMediaSettingsRecord;
  is_open?: boolean;
  is_album_expired?: boolean;
  participant_photos_count?: number;
  approved_photos_count?: number;
  approved_messages_count?: number;
  group?: { id: string; group_name: string } | null;
  table?: { id: string; table_number: number; table_name: string } | null;
  tables?: Array<{ id: string; table_number: number; table_name: string }>;
};

export const mediaSettingsSchema = z.object({
  gallery_enabled: z.boolean(),
  guestbook_enabled: z.boolean(),
  memories_open_at: z.string().nullable(),
  memories_close_at: z.string().nullable(),
  album_expires_at: z.string().nullable(),
  max_photos_per_participant: z.coerce.number().int().min(1).max(200),
  storage_quota_mb: z.coerce.number().min(5).max(10240),
  max_resolution_px: z.coerce.number().int().min(800).max(4096),
  moderation_required: z.boolean(),
  allow_guest_downloads: z.boolean(),
  allow_table_filter: z.boolean(),
  qr_mode: z.enum(['general', 'by_table']),
  welcome_headline: z.string().trim().min(2).max(120),
  welcome_subtext: z.string().trim().min(2).max(240),
  privacy_notice: z.string().trim().min(5).max(400),
  retention_days: z.coerce.number().int().min(7).max(3650),
});

export const guestMessageSchema = z.object({
  author_name: z.string().trim().min(2, 'Ingresa tu nombre o alias').max(80),
  message_text: z.string().trim().min(2, 'Escribe una dedicatoria').max(600, 'Máximo 600 caracteres'),
  consent_accepted: z.literal(true, {
    error: 'Debes aceptar el aviso de privacidad.',
  }),
});

import { z } from 'zod';
import type { ModerationStatus } from '@/types/memories.types';

export const socialConfigSchema = z.object({
  enabled: z.boolean().default(false),
  useInvitationTheme: z.boolean().default(true),
  useEventHeroPhoto: z.boolean().optional(),
  useEventMonogram: z.boolean().optional(),
  useEventFrames: z.boolean().optional(),
  ambientAnimationsEnabled: z.boolean().optional(),
  motionIntensity: z.enum(['subtle', 'elegant', 'dazzling']).optional(),
  customPrimaryColor: z.string().optional(),
  customAccentColor: z.string().optional(),
  customBackgroundColor: z.string().optional(),
  customSurfaceColor: z.string().optional(),
  customCoverHeadline: z.string().trim().max(120).optional(),
  storiesEnabled: z.boolean().optional(),
  wallEnabled: z.boolean().default(true),
  galleryEnabled: z.boolean().default(true),
  cameraEnabled: z.boolean().default(true),
  reactionsEnabled: z.boolean().default(true),
  commentsEnabled: z.boolean().default(true),
  favoritesEnabled: z.boolean().optional(),
  dedicationsEnabled: z.boolean().default(true),
  liveProjectionEnabled: z.boolean().default(true),
  moderationRequired: z.boolean().default(false),
  commentModerationRequired: z.boolean().default(false),
  allowDownloads: z.boolean().default(true),
  maxPhotosPerParticipant: z.coerce.number().int().min(1).max(200).default(15),
  postEventAvailability: z.enum(['open', 'read_only', 'closed']).default('open'),
  retentionDays: z.coerce.number().int().min(7).max(3650).default(180),
  welcomeHeadline: z
    .string()
    .trim()
    .max(140)
    .default('Una celebración. Cientos de historias.'),
  welcomeSubtext: z
    .string()
    .trim()
    .max(280)
    .default(
      'Comparte fotografías, descubre los mejores momentos y conserva los recuerdos de todos tus invitados en un espacio privado diseñado especialmente para tu evento.',
    ),
});

export type AureviaSocialConfig = z.infer<typeof socialConfigSchema>;

export function createDefaultSocialConfig(options?: {
  enabled?: boolean;
}): AureviaSocialConfig {
  return socialConfigSchema.parse({
    enabled: options?.enabled ?? false,
  });
}

/**
 * Determina si Aurevia Social está activo para un evento.
 * - En nuevas invitaciones inicia desactivado (`social.enabled === false`).
 * - Conserva compatibilidad con eventos existentes que ya tenían `social.enabled === true`
 *   y respeta `enabled_modules.gallery === false` cuando el módulo fue apagado.
 */
export function isAureviaSocialEnabled(
  config?: { social?: { enabled?: boolean } | null } | null,
  enabledModules?: { gallery?: boolean } | null,
): boolean {
  if (!config?.social?.enabled) return false;
  if (enabledModules && enabledModules.gallery === false) return false;
  return true;
}

export interface SocialCommentItem {
  id: string;
  eventId: string;
  mediaId: string;
  authorKey: string;
  authorName: string;
  body: string;
  moderationStatus: ModerationStatus;
  createdAt: string;
}

export interface SocialPhotoItem {
  id: string;
  eventId: string;
  participantName: string;
  authorKey?: string;
  tableLabel?: string | null;
  caption: string;
  thumbUrl: string | null;
  originalUrl: string | null;
  originalPath: string;
  thumbPath: string;
  width: number;
  height: number;
  isFeatured: boolean;
  allowBigScreen: boolean;
  moderationStatus: ModerationStatus;
  source?: 'camera' | 'upload' | 'play_four_moments' | 'editorial_seed';
  missionTitle?: string;
  createdAt: string;
  reactionsCount: number;
  likedByMe: boolean;
  commentsCount: number;
  comments: SocialCommentItem[];
}

export interface SocialDedicationItem {
  id: string;
  eventId: string;
  authorKey?: string;
  authorName: string;
  tableLabel?: string | null;
  messageText: string;
  signatureDataUrl?: string;
  isFeatured: boolean;
  moderationStatus: ModerationStatus;
  createdAt: string;
}

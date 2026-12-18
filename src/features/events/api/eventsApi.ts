import { optimizeImageForMobile } from '@/lib/imageOptimizer';
import { getSupabaseClient, PRIVATE_STORAGE_BUCKET } from '@/lib/supabase';
import type {
  EnabledModules,
  EventAssetRecord,
  EventConfigVersionRecord,
  EventFormValues,
  EventRecord,
  ThemeConfig,
} from '@/types/event.types';
import {
  createDefaultInvitationConfig,
  type InvitationConfig,
  type TemplateId,
} from '@/types/template.types';
import { UNIVERSAL_STYLE_PRESETS, type StylePresetId } from '@/lib/stylePresets';
import { getShowcaseByPreset } from '@/features/templates/data/newCategoryTemplates';
import { createDefaultPlayV2Config } from '@/features/play-v2/types';
import { createDefaultSocialConfig } from '@/features/social/types';
import { toIsoEventDate } from '@/lib/eventDate.mjs';

export interface EventAssetWithUrl extends EventAssetRecord {
  signedUrl: string | null;
}

export interface GuestEventPayload {
  event_id: string;
  slug: string;
  title: string;
  subtitle: string;
  event_type: EventRecord['event_type'];
  status: EventRecord['status'];
  event_date: string | null;
  timezone: string;
  venue_name: string;
  venue_address: string;
  maps_url: string;
  dress_code: string;
  template_id: TemplateId;
  theme_config: ThemeConfig;
  enabled_modules: EnabledModules;
  published_config: Record<string, unknown> | null;
  published_version: number;
  require_guest_pin: boolean;
  access_granted: boolean;
}

export async function listMyEvents(): Promise<EventRecord[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as EventRecord[];
}

export async function getEventById(eventId: string): Promise<EventRecord | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', eventId)
    .maybeSingle();

  if (error) throw error;
  return data as EventRecord | null;
}

export async function createEvent(
  ownerId: string,
  values: EventFormValues,
  themeConfig: ThemeConfig,
  enabledModules: EnabledModules,
  templateId: TemplateId = 'luxury_classic',
  stylePresetId?: StylePresetId,
): Promise<EventRecord> {
  const supabase = getSupabaseClient();
  const isoDate = toIsoEventDate(values.event_date);
  const preset = stylePresetId ? UNIVERSAL_STYLE_PRESETS[stylePresetId] : undefined;
  const showcase = stylePresetId ? getShowcaseByPreset(stylePresetId) : undefined;
  const effectiveTemplateId = preset?.baseTemplateId ?? templateId;
  const initialDraft = createDefaultInvitationConfig(effectiveTemplateId, {
    title: values.title,
    subtitle: values.subtitle,
    honorees: values.title,
    eventType: values.event_type,
    eventDate: isoDate,
    timezone: values.timezone,
    stylePresetId: preset?.id,
    templateCategory: preset?.templateCategory,
    categoryMeta: showcase?.config.categoryMeta,
    theme: preset ? { ...preset.theme } : undefined,
    identity: preset ? { ...preset.identity } : undefined,
    motion: preset
      ? {
          introType: preset.recommendedMotion.introType,
          introFirstVisitOnly: true,
          introDurationMs: 2600,
          introHeadline: values.title,
          titleReveal: 'fade',
          photoMotion: 'soft_zoom',
          particlesEnabled:
            (preset.recommendedMotion.ambientPrimaryEffect &&
              preset.recommendedMotion.ambientPrimaryEffect !== 'none') ||
            preset.recommendedMotion.particlesType !== 'none',
          particlesType: preset.recommendedMotion.particlesType,
          particlesDensity: 'medium',
          lightingEffect: preset.recommendedMotion.lightingEffect,
          lightingColor: preset.recommendedMotion.lightingColor,
          lightingIntensity: 'soft',
          ambientPrimaryEffect: preset.recommendedMotion.ambientPrimaryEffect ?? 'golden_dust',
          ambientSecondaryEffect: preset.recommendedMotion.ambientSecondaryEffect ?? 'none',
          ambientSpeed: 'balanced',
          ambientOpacity: 0.65,
          ambientParticleSize: 'md',
          ambientDirection: 'up',
          ambientDepth: 'layered',
          sectionTransition: 'fade',
          buttonAnimation: 'lift',
          confettiEnabled: true,
          parallaxEnabled: false,
        }
      : undefined,
    location: {
      venueName: values.venue_name,
      address: values.venue_address,
      googleMapsUrl: values.maps_url,
      wazeUrl: '',
    },
    dressCode: {
      title: values.dress_code || 'Etiqueta Formal',
      description: '',
      paletteNotes: '',
    },
    playV2: createDefaultPlayV2Config(values.title, values.subtitle || 'Nuestra Celebración', {
      enabled: Boolean(enabledModules.games),
    }),
    social: createDefaultSocialConfig({
      enabled: Boolean(enabledModules.gallery),
    }),
  });
  if (initialDraft.photoLive) {
    initialDraft.photoLive = {
      ...initialDraft.photoLive,
      enabled: Boolean(enabledModules.gallery),
    };
  }

  const { data, error } = await supabase
    .from('events')
    .insert({
      owner_id: ownerId,
      slug: values.slug,
      title: values.title,
      subtitle: values.subtitle,
      event_type: values.event_type,
      status: values.status,
      event_date: isoDate,
      timezone: values.timezone,
      venue_name: values.venue_name,
      venue_address: values.venue_address,
      maps_url: values.maps_url,
      dress_code: values.dress_code,
      template_id: templateId,
      theme_config: themeConfig,
      enabled_modules: enabledModules,
      draft_config: initialDraft as unknown as Record<string, unknown>,
      published_config:
        values.status === 'published' || values.status === 'live'
          ? (initialDraft as unknown as Record<string, unknown>)
          : null,
      published_version: values.status === 'published' || values.status === 'live' ? 1 : 0,
      is_test_data: values.is_test_data,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as EventRecord;
}

export async function updateEvent(
  eventId: string,
  patch: Partial<Omit<EventRecord, 'id' | 'owner_id' | 'created_at' | 'updated_at'>>,
): Promise<EventRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('events')
    .update(patch)
    .eq('id', eventId)
    .select('*')
    .single();

  if (error) throw error;
  return data as EventRecord;
}

export async function saveEventDraft(
  eventId: string,
  draftConfig: InvitationConfig,
  metadata: {
    slug: string;
    is_test_data?: boolean;
    enabled_modules?: EnabledModules;
  },
  recordVersion = true,
): Promise<EventRecord> {
  const supabase = getSupabaseClient();
  const metadataPayload: Record<string, unknown> = {
    title: draftConfig.title,
    subtitle: draftConfig.subtitle,
    slug: metadata.slug,
    event_type: draftConfig.eventType,
    event_date: toIsoEventDate(draftConfig.eventDate) ?? '',
    timezone: draftConfig.timezone,
    venue_name: draftConfig.location.venueName,
    venue_address: draftConfig.location.address,
    maps_url: draftConfig.location.googleMapsUrl,
    dress_code: draftConfig.dressCode.title,
    template_id: draftConfig.templateId,
    theme_config: {
      preset:
        draftConfig.templateId === 'royal_emerald'
          ? 'aurevia_emerald'
          : draftConfig.templateId === 'golden_night'
            ? 'aurevia_graphite'
            : 'aurevia_champagne',
      primaryColor: draftConfig.theme.primaryColor,
      accentColor: draftConfig.theme.accentColor,
      backgroundColor: draftConfig.theme.backgroundColor,
      textColor: draftConfig.theme.textColor,
      fontHeading: draftConfig.theme.fontHeading,
      fontBody: draftConfig.theme.fontBody,
    },
  };

  if (metadata.is_test_data !== undefined) {
    metadataPayload.is_test_data = metadata.is_test_data;
  }
  if (metadata.enabled_modules) {
    metadataPayload.enabled_modules = metadata.enabled_modules;
  }

  const { data, error } = await supabase.rpc('save_event_draft', {
    p_event_id: eventId,
    p_metadata: metadataPayload,
    p_draft_config: draftConfig as unknown as Record<string, unknown>,
    p_record_version: recordVersion,
  });

  if (error) throw error;
  return data as EventRecord;
}

export async function publishEvent(eventId: string): Promise<EventRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('publish_event', {
    p_event_id: eventId,
  });
  if (error) throw error;
  return data as EventRecord;
}

export async function unpublishEvent(eventId: string): Promise<EventRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('unpublish_event', {
    p_event_id: eventId,
  });
  if (error) throw error;
  return data as EventRecord;
}

export async function getEventPreviewForOwner(eventId: string): Promise<EventRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_event_preview_for_owner', {
    p_event_id: eventId,
  });
  if (error) throw error;
  return data as EventRecord;
}

export async function listEventConfigVersions(
  eventId: string,
): Promise<EventConfigVersionRecord[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('event_config_versions')
    .select('*')
    .eq('event_id', eventId)
    .order('version_number', { ascending: false })
    .limit(15);

  if (error) throw error;
  return (data ?? []) as EventConfigVersionRecord[];
}

export async function duplicateEvent(
  sourceEventId: string,
  newSlug: string,
  newTitle: string,
): Promise<EventRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('duplicate_event', {
    p_source_event_id: sourceEventId,
    p_new_slug: newSlug,
    p_new_title: newTitle,
  });

  if (error) throw error;
  return data as EventRecord;
}

export async function deleteEvent(eventId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('events').delete().eq('id', eventId);
  if (error) throw error;
}

export async function setEventAccessPin(eventId: string, plainPin: string | null): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('set_event_access_pin', {
    p_event_id: eventId,
    p_plain_pin: plainPin,
  });
  if (error) throw error;
}

export async function seedTestEvents(ownerId: string): Promise<number> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('seed_aurevia_test_events', {
    p_owner_id: ownerId,
  });
  if (error) throw error;
  return Number(data ?? 0);
}

const ALLOWED_ASSET_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const ALLOWED_AUDIO_MIMES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
];
const AUDIO_EXT_TO_MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
};
const MAX_ASSET_BYTES = 10 * 1024 * 1024;
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;

export async function checkSlugAvailability(
  slug: string,
  excludeEventId?: string,
): Promise<{ available: boolean }> {
  const supabase = getSupabaseClient();
  let query = supabase.from('events').select('id').eq('slug', slug).limit(1);
  if (excludeEventId) {
    query = query.neq('id', excludeEventId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return { available: (data ?? []).length === 0 };
}

export async function uploadPrivateOgImage(
  eventId: string,
  blob: Blob,
): Promise<{ storagePath: string; signedUrl: string | null }> {
  if (blob.size <= 0 || blob.size > MAX_ASSET_BYTES) {
    throw new Error('La portada Open Graph excede el tamaño permitido.');
  }
  const supabase = getSupabaseClient();
  const storagePath = `${eventId}/og_share/${crypto.randomUUID()}.jpg`;
  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .upload(storagePath, blob, {
      contentType: 'image/jpeg',
      upsert: false,
    });
  if (uploadError) throw uploadError;

  const { data: signedData } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600);

  return {
    storagePath,
    signedUrl: signedData?.signedUrl ?? null,
  };
}

export async function uploadPrivatePhotoFrame(
  eventId: string,
  file: File,
): Promise<{ storagePath: string; signedUrl: string | null }> {
  if (file.type !== 'image/png') {
    throw new Error('El marco debe ser un archivo PNG transparente.');
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    throw new Error('El marco PNG debe pesar máximo 5 MB.');
  }
  const supabase = getSupabaseClient();
  const storagePath = `${eventId}/photo_frames/${crypto.randomUUID()}.png`;
  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .upload(storagePath, file, {
      contentType: 'image/png',
      upsert: false,
    });
  if (uploadError) throw uploadError;

  const { data: signedData } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600);

  return {
    storagePath,
    signedUrl: signedData?.signedUrl ?? null,
  };
}

export async function uploadPrivateAudioAsset(
  eventId: string,
  file: File,
  options?: { onProgress?: (percent: number) => void },
): Promise<{
  storagePath: string;
  signedUrl: string | null;
  fileName: string;
  fileSize: number;
  mimeType: string;
}> {
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
  const rawType = file.type.trim().toLowerCase();
  const resolvedMime =
    rawType && ALLOWED_AUDIO_MIMES.includes(rawType)
      ? rawType
      : !rawType && ext in AUDIO_EXT_TO_MIME
        ? AUDIO_EXT_TO_MIME[ext]
        : '';

  if (!resolvedMime) {
    throw new Error(
      `Formato de audio no permitido (${file.type || ext || 'desconocido'}). Usa MP3 (audio/mpeg), OGG (audio/ogg) o WAV (audio/wav).`,
    );
  }
  if (file.size <= 0 || file.size > MAX_AUDIO_BYTES) {
    throw new Error('El archivo de audio debe pesar máximo 8 MB.');
  }

  const supabase = getSupabaseClient();
  const safeExt = ext in AUDIO_EXT_TO_MIME ? ext : resolvedMime === 'audio/ogg' ? 'ogg' : resolvedMime.includes('wav') ? 'wav' : 'mp3';
  const storagePath = `${eventId}/audio/${crypto.randomUUID()}.${safeExt}`;

  options?.onProgress?.(18);
  let progressTick: number | null = null;
  let currentPct = 18;
  if (typeof window !== 'undefined' && options?.onProgress) {
    progressTick = window.setInterval(() => {
      currentPct = Math.min(86, currentPct + 12);
      options.onProgress?.(currentPct);
    }, 180);
  }

  try {
    const { error: uploadError } = await supabase.storage
      .from(PRIVATE_STORAGE_BUCKET)
      .upload(storagePath, file, {
        contentType: resolvedMime,
        upsert: false,
      });

    if (uploadError) {
      if (/mime type .* is not supported/i.test(uploadError.message)) {
        throw new Error(
          `El bucket "${PRIVATE_STORAGE_BUCKET}" de Supabase aún no tiene habilitado el formato ${resolvedMime}. Aplica la migración 20261203000037_allow_ambient_audio_in_private_bucket.sql en Supabase SQL Editor.`,
        );
      }
      throw uploadError;
    }

    options?.onProgress?.(92);
    const { data: signedData } = await supabase.storage
      .from(PRIVATE_STORAGE_BUCKET)
      .createSignedUrl(storagePath, 3600);

    options?.onProgress?.(100);
    return {
      storagePath,
      signedUrl: signedData?.signedUrl ?? null,
      fileName: file.name,
      fileSize: file.size,
      mimeType: resolvedMime,
    };
  } finally {
    if (progressTick !== null) {
      window.clearInterval(progressTick);
    }
  }
}

export async function deletePrivateAudioAsset(storagePath: string): Promise<void> {
  if (!storagePath) return;
  const supabase = getSupabaseClient();
  const { error } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .remove([storagePath]);
  if (error) throw error;
}

export async function uploadPrivateEventAsset(
  eventId: string,
  userId: string,
  file: File,
  kind: EventAssetRecord['asset_kind'],
): Promise<EventAssetWithUrl> {
  let fileToUpload = file;
  if (file.type.startsWith('image/')) {
    const maxWidth = kind === 'brand_logo' ? 600 : kind === 'hero_cover' ? 1280 : 960;
    fileToUpload = await optimizeImageForMobile(file, { maxWidth, quality: 0.84 });
  }

  if (!ALLOWED_ASSET_MIMES.includes(fileToUpload.type)) {
    throw new Error('Formato no permitido. Solo se aceptan JPEG, PNG, WebP o PDF.');
  }
  if (fileToUpload.size <= 0 || fileToUpload.size > MAX_ASSET_BYTES) {
    throw new Error('El archivo debe pesar máximo 10 MB.');
  }

  const supabase = getSupabaseClient();
  const ext =
    fileToUpload.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  const storagePath = `${eventId}/${kind}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .upload(storagePath, fileToUpload, {
      contentType: fileToUpload.type,
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data: assetRow, error: insertError } = await supabase
    .from('event_assets')
    .insert({
      event_id: eventId,
      uploaded_by: userId,
      storage_path: storagePath,
      asset_kind: kind,
      mime_type: fileToUpload.type,
      file_size: fileToUpload.size,
    })
    .select('*')
    .single();

  if (insertError) {
    await supabase.storage.from(PRIVATE_STORAGE_BUCKET).remove([storagePath]);
    throw insertError;
  }

  const { data: signedData } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600);

  return {
    ...(assetRow as EventAssetRecord),
    signedUrl: signedData?.signedUrl ?? null,
  };
}

export async function resolveSignedUrlsForPaths(
  paths: Array<string | null | undefined>,
  client?: ReturnType<typeof getSupabaseClient>,
): Promise<Record<string, string>> {
  const uniquePaths = Array.from(new Set(paths.filter((p): p is string => Boolean(p))));
  if (uniquePaths.length === 0) return {};

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .createSignedUrls(uniquePaths, 3600);

  if (error || !data) return {};

  const result: Record<string, string> = {};
  data.forEach((item) => {
    if (item.path && item.signedUrl) {
      result[item.path] = item.signedUrl;
    }
  });
  return result;
}

export async function listEventAssetsWithSignedUrls(
  eventId: string,
): Promise<EventAssetWithUrl[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('event_assets')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  const rows = (data ?? []) as EventAssetRecord[];
  if (rows.length === 0) return [];

  const urlMap = await resolveSignedUrlsForPaths(rows.map((r) => r.storage_path));

  return rows.map((r) => ({
    ...r,
    signedUrl: urlMap[r.storage_path] ?? null,
  }));
}

export async function deletePrivateEventAsset(asset: EventAssetRecord): Promise<void> {
  const supabase = getSupabaseClient();
  const { error: dbErr } = await supabase.from('event_assets').delete().eq('id', asset.id);
  if (dbErr) throw dbErr;
  await supabase.storage.from(PRIVATE_STORAGE_BUCKET).remove([asset.storage_path]);
}

export async function deletePrivateAssetByPath(eventId: string, storagePath: string): Promise<void> {
  const supabase = getSupabaseClient();
  await supabase
    .from('event_assets')
    .delete()
    .eq('event_id', eventId)
    .eq('storage_path', storagePath);
  await supabase.storage.from(PRIVATE_STORAGE_BUCKET).remove([storagePath]);
}

export async function validateGuestEventAccess(
  slug: string,
  pin?: string,
  supabase = getSupabaseClient(),
): Promise<GuestEventPayload | null> {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    const { error: anonError } = await supabase.auth.signInAnonymously();
    if (anonError) throw anonError;
  }

  const { data, error } = await supabase.rpc('validate_and_grant_guest_access', {
    p_slug: slug,
    p_pin: pin ?? null,
  });

  if (error) throw error;
  const rows = (data ?? []) as GuestEventPayload[];
  return rows[0] ?? null;
}

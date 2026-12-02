import { getSupabaseClient } from '@/lib/supabase';
import type {
  EventMediaSettingsRecord,
  EventStorageUsageRecord,
  GalleryMediaItem,
  GuestMessageRecord,
  MediaModerationLogRecord,
  MediaRecord,
  MediaWithUrls,
  MemoriesPortalContext,
} from '@/types/memories.types';
import type { ProcessedMemoryImage } from '@/features/memories/utils/mediaProcessor';
import { filterLiveDisplayableMedia } from '@/features/memories/liveMediaPolicy.mjs';

const MEMORIES_BUCKET = 'aurevia-memories';

async function ensureSession() {
  const supabase = getSupabaseClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
  }
  return supabase;
}

export async function fetchMemoriesPortalContext(
  slug: string,
  token?: string | null,
  tableNumber?: number | null,
): Promise<MemoriesPortalContext> {
  const supabase = await ensureSession();
  const { data, error } = await supabase.rpc('get_memories_portal_context', {
    p_slug: slug,
    p_token: token ?? null,
    p_table_number: tableNumber ?? null,
  });
  if (error) throw error;
  return data as MemoriesPortalContext;
}

export async function uploadProcessedMemoryPhoto(params: {
  slug: string;
  processed: ProcessedMemoryImage;
  participantName: string;
  caption?: string;
  isMinorProtected?: boolean;
  consentAccepted: boolean;
  tableId?: string | null;
  invitationGroupId?: string | null;
  frameId?: string | null;
  frameVersion?: number;
  unframedFile?: File | null;
  onProgress?: (pct: number) => void;
  signal?: AbortSignal;
  client?: ReturnType<typeof getSupabaseClient>;
}): Promise<{ media_id: string; moderation_status: string }> {
  const supabase = params.client ?? await ensureSession();
  params.onProgress?.(10);

  if (params.signal?.aborted) {
    throw new Error('Carga cancelada por el usuario.');
  }

  const { data: initData, error: initErr } = await supabase.rpc('initiate_media_upload', {
    p_slug: params.slug,
    p_mime_type: params.processed.originalFile.type,
    p_expected_bytes: params.processed.originalFile.size,
    p_file_sha256: params.processed.sha256,
    p_participant_name: params.participantName.trim() || 'Invitado',
    p_consent_accepted: params.consentAccepted,
    p_table_id: params.tableId ?? null,
    p_invitation_group_id: params.invitationGroupId ?? null,
  });

  if (initErr) throw initErr;
  const init = initData as {
    upload_id: string;
    media_id: string;
    event_id: string;
    original_path: string;
    thumb_path: string;
  };

  params.onProgress?.(35);

  try {
    if (params.signal?.aborted) {
      throw new Error('Carga cancelada por el usuario.');
    }

    const { error: origErr } = await supabase.storage
      .from(MEMORIES_BUCKET)
      .upload(init.original_path, params.processed.originalFile, {
        contentType: params.processed.originalFile.type,
        upsert: false,
      });
    if (origErr) throw origErr;

    params.onProgress?.(70);

    if (params.signal?.aborted) {
      throw new Error('Carga cancelada por el usuario.');
    }

    const { error: thumbErr } = await supabase.storage
      .from(MEMORIES_BUCKET)
      .upload(init.thumb_path, params.processed.thumbFile, {
        contentType: params.processed.thumbFile.type,
        upsert: false,
      });
    if (thumbErr) throw thumbErr;

    params.onProgress?.(90);

    const { data: compData, error: compErr } = await supabase.rpc('complete_media_upload', {
      p_upload_id: init.upload_id,
      p_width: params.processed.width,
      p_height: params.processed.height,
      p_thumb_width: params.processed.thumbWidth,
      p_thumb_height: params.processed.thumbHeight,
      p_caption: params.caption?.trim() ?? '',
      p_is_minor_protected: Boolean(params.isMinorProtected),
    });

    if (compErr) throw compErr;
    const result = compData as { media_id: string; moderation_status: string };

    let unframedPath: string | null = null;
    if (params.unframedFile) {
      const candidatePath = `${init.event_id}/${result.media_id}/unframed.jpg`;
      const { error: unframedErr } = await supabase.storage
        .from(MEMORIES_BUCKET)
        .upload(candidatePath, params.unframedFile, {
          contentType: params.unframedFile.type || 'image/jpeg',
          upsert: false,
        });
      if (!unframedErr) {
        unframedPath = candidatePath;
      }
    }

    if (params.frameId || unframedPath) {
      try {
        await supabase.rpc('record_media_frame_metadata', {
          p_media_id: result.media_id,
          p_frame_id: params.frameId ?? null,
          p_frame_version: params.frameVersion ?? 1,
          p_unframed_path: unframedPath,
        });
      } catch {
        // No bloquear si la migración opcional aún no se aplicó
      }
    }

    params.onProgress?.(100);
    return result;
  } catch (err) {
    await supabase.rpc('abort_media_upload', { p_upload_id: init.upload_id });
    throw err;
  }
}

export async function signMemoriesPaths(
  paths: string[],
  expiresInSeconds = 1800,
  client?: ReturnType<typeof getSupabaseClient>,
): Promise<Map<string, string>> {
  const clean = Array.from(new Set(paths.filter(Boolean)));
  const map = new Map<string, string>();
  if (clean.length === 0) return map;

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(MEMORIES_BUCKET)
    .createSignedUrls(clean, expiresInSeconds);
  if (error) throw error;

  for (const row of data ?? []) {
    if (row.path && row.signedUrl) {
      map.set(row.path, row.signedUrl);
    }
  }
  return map;
}

export async function listApprovedGalleryMedia(params: {
  slug: string;
  client?: ReturnType<typeof getSupabaseClient>;
  tableId?: string | null;
  featuredOnly?: boolean;
  forBigScreen?: boolean;
  limit?: number;
  offset?: number;
}): Promise<{ items: GalleryMediaItem[]; total: number; expired?: boolean }> {
  const supabase = params.client ?? await ensureSession();
  const { data, error } = await supabase.rpc('list_approved_gallery_media', {
    p_slug: params.slug,
    p_table_id: params.tableId ?? null,
    p_featured_only: Boolean(params.featuredOnly),
    p_limit: params.limit ?? 24,
    p_offset: params.offset ?? 0,
  });
  if (error) throw error;

  const payload = data as {
    items: Array<Omit<GalleryMediaItem, 'thumbUrl' | 'originalUrl'>>;
    total: number;
    expired?: boolean;
  };

  const items = params.forBigScreen
    ? filterLiveDisplayableMedia(payload.items)
    : payload.items;
  const thumbPaths = items.map((i) => i.thumb_path);
  const signedMap = await signMemoriesPaths(thumbPaths, 1800, supabase);

  return {
    total: payload.total,
    expired: payload.expired,
    items: items.map((i) => ({
      ...i,
      thumbUrl: signedMap.get(i.thumb_path) ?? null,
      originalUrl: null, // Se firma bajo demanda al abrir lightbox/descargar para ahorrar tráfico
    })),
  };
}

/** Lee el archivo autorizado completo para Live, paginando el mismo RPC y sin firmar fotos excluidas. */
export async function listAllApprovedBigScreenMedia(params: {
  slug: string;
  client?: ReturnType<typeof getSupabaseClient>;
}): Promise<{ items: GalleryMediaItem[]; total: number; expired?: boolean }> {
  const items: GalleryMediaItem[] = [];
  const pageSize = 60;
  let offset = 0;
  let total = 0;
  let expired = false;
  do {
    const page = await listApprovedGalleryMedia({
      slug: params.slug, client: params.client, forBigScreen: true, limit: pageSize, offset,
    });
    items.push(...page.items);
    total = page.total;
    expired = Boolean(page.expired);
    offset += pageSize;
  } while (!expired && offset < total);
  return { items, total, expired };
}

export async function getSignedOriginalUrl(originalPath: string): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(MEMORIES_BUCKET)
    .createSignedUrl(originalPath, 600);
  if (error || !data?.signedUrl) {
    throw error ?? new Error('No fue posible generar el enlace firmado de descarga.');
  }
  return data.signedUrl;
}

export async function listApprovedGuestMessages(eventId: string, client?: ReturnType<typeof getSupabaseClient>): Promise<GuestMessageRecord[]> {
  const supabase = client ?? await ensureSession();
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('event_id', eventId)
    .eq('moderation_status', 'approved')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as GuestMessageRecord[];
}

export async function submitGuestMessage(params: {
  slug: string;
  authorName: string;
  messageText: string;
  signatureDataUrl?: string;
  consentAccepted: boolean;
  tableId?: string | null;
  invitationGroupId?: string | null;
}): Promise<{ id: string; moderation_status: string }> {
  const supabase = await ensureSession();
  const { data, error } = await supabase.rpc('submit_guest_message', {
    p_slug: params.slug,
    p_author_name: params.authorName,
    p_message_text: params.messageText,
    p_signature_data_url: params.signatureDataUrl ?? '',
    p_consent_accepted: params.consentAccepted,
    p_table_id: params.tableId ?? null,
    p_invitation_group_id: params.invitationGroupId ?? null,
  });
  if (error) throw error;
  return data as { id: string; moderation_status: string };
}

// ============================================================================
// FUNCIONES ADMINISTRATIVAS (Moderación, Configuración, Álbum, Limpieza)
// ============================================================================

export async function getAdminMemoriesDashboard(eventId: string): Promise<{
  settings: EventMediaSettingsRecord;
  usage: EventStorageUsageRecord;
  media: MediaWithUrls[];
  logs: MediaModerationLogRecord[];
  tables: Array<{ id: string; table_number: number; table_name: string }>;
}> {
  const supabase = getSupabaseClient();
  const [settingsRes, usageRes, mediaRes, logsRes, tablesRes, favRes] = await Promise.all([
    supabase.from('event_media_settings').select('*').eq('event_id', eventId).single(),
    supabase.from('event_storage_usage').select('*').eq('event_id', eventId).single(),
    supabase.from('media').select('*').eq('event_id', eventId).order('created_at', { ascending: false }),
    supabase
      .from('media_moderation_logs')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
      .limit(40),
    supabase
      .from('event_tables')
      .select('id, table_number, table_name')
      .eq('event_id', eventId)
      .order('table_number', { ascending: true }),
    supabase.from('album_favorites').select('media_id').eq('event_id', eventId),
  ]);

  if (settingsRes.error) throw settingsRes.error;
  if (usageRes.error) throw usageRes.error;
  if (mediaRes.error) throw mediaRes.error;
  if (logsRes.error) throw logsRes.error;
  if (tablesRes.error) throw tablesRes.error;
  if (favRes.error) throw favRes.error;

  const tables = (tablesRes.data ?? []) as Array<{ id: string; table_number: number; table_name: string }>;
  const tableMap = new Map(tables.map((t) => [t.id, t]));
  const favSet = new Set(((favRes.data ?? []) as Array<{ media_id: string }>).map((f) => f.media_id));

  const rawMedia = (mediaRes.data ?? []) as MediaRecord[];
  const signedMap = await signMemoriesPaths(
    rawMedia.flatMap((m) => [m.thumb_path, m.original_path]),
    1800,
  );

  const enriched: MediaWithUrls[] = rawMedia.map((m) => {
    const t = m.table_id ? tableMap.get(m.table_id) : undefined;
    return {
      ...m,
      thumbUrl: signedMap.get(m.thumb_path) ?? null,
      originalUrl: signedMap.get(m.original_path) ?? null,
      table_number: t?.table_number ?? null,
      table_name: t?.table_name ?? null,
      isFavorite: favSet.has(m.id),
    };
  });

  return {
    settings: settingsRes.data as EventMediaSettingsRecord,
    usage: usageRes.data as EventStorageUsageRecord,
    media: enriched,
    logs: (logsRes.data ?? []) as MediaModerationLogRecord[],
    tables,
  };
}

export async function updateEventMediaSettings(
  eventId: string,
  patch: Partial<EventMediaSettingsRecord>,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('event_media_settings')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('event_id', eventId);
  if (error) throw error;
}

export async function moderateMediaBatch(
  eventId: string,
  mediaIds: string[],
  action:
    | 'approve'
    | 'reject'
    | 'hide'
    | 'feature'
    | 'unfeature'
    | 'allow_screen'
    | 'disallow_screen'
    | 'delete',
  note = '',
): Promise<{ affected: number; deleted_paths: string[] }> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('moderate_media_batch', {
    p_event_id: eventId,
    p_media_ids: mediaIds,
    p_action: action,
    p_note: note,
  });
  if (error) throw error;

  const res = data as { affected: number; deleted_paths: string[] };
  if (action === 'delete' && res.deleted_paths.length > 0) {
    await supabase.storage.from(MEMORIES_BUCKET).remove(res.deleted_paths);
  }
  return res;
}

export async function cleanupIncompleteUploads(eventId: string): Promise<{
  expired_uploads_marked: number;
  orphan_objects: Array<{ path: string; size_bytes: number; created_at: string }>;
}> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('cleanup_incomplete_media_uploads', {
    p_event_id: eventId,
  });
  if (error) throw error;
  return data as {
    expired_uploads_marked: number;
    orphan_objects: Array<{ path: string; size_bytes: number; created_at: string }>;
  };
}

export async function removeOrphanStoragePaths(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const supabase = getSupabaseClient();
  const { error } = await supabase.storage.from(MEMORIES_BUCKET).remove(paths);
  if (error) throw error;
}

export async function listAdminMessages(eventId: string): Promise<GuestMessageRecord[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as GuestMessageRecord[];
}

export async function moderateGuestMessage(
  eventId: string,
  messageId: string,
  action: 'approve' | 'reject' | 'feature' | 'unfeature' | 'delete',
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('moderate_guest_message', {
    p_event_id: eventId,
    p_message_id: messageId,
    p_action: action,
  });
  if (error) throw error;
}

export async function toggleAlbumFavorite(
  eventId: string,
  mediaId: string,
  currentlyFavorite: boolean,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  const userId = userRes.user?.id;
  if (!userId) throw new Error('Sesión administrativa requerida.');

  if (currentlyFavorite) {
    const { error } = await supabase
      .from('album_favorites')
      .delete()
      .eq('event_id', eventId)
      .eq('media_id', mediaId)
      .eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('album_favorites')
      .insert({ event_id: eventId, media_id: mediaId, user_id: userId });
    if (error) throw error;
  }
}

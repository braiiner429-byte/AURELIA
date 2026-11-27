import { getSupabaseClient } from '@/lib/supabase';
import { resolveSignedUrlsForPaths } from '@/features/events/api/eventsApi';
import type { HostWelcomeAudio, VoiceMessageRecord } from '@/types/memories.types';

const PRIVATE_BUCKET = 'aurevia-private';

export function detectSupportedAudioMime(): { recorderMime: string; dbMime: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { recorderMime: '', dbMime: 'audio/webm', ext: 'webm' };
  }
  const candidates: Array<{ recorderMime: string; dbMime: string; ext: string }> = [
    { recorderMime: 'audio/webm;codecs=opus', dbMime: 'audio/webm', ext: 'webm' },
    { recorderMime: 'audio/webm', dbMime: 'audio/webm', ext: 'webm' },
    { recorderMime: 'audio/mp4', dbMime: 'audio/mp4', ext: 'm4a' },
    { recorderMime: 'audio/ogg;codecs=opus', dbMime: 'audio/ogg', ext: 'ogg' },
    { recorderMime: 'audio/ogg', dbMime: 'audio/ogg', ext: 'ogg' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(c.recorderMime)) {
      return c;
    }
  }
  return { recorderMime: '', dbMime: 'audio/webm', ext: 'webm' };
}

async function ensureGuestSession() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = getSupabaseClient() as any;
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
  }
  return supabase;
}

export async function listPublicVoiceMessages(slug: string): Promise<{
  voiceEnabled: boolean;
  maxDurationSeconds: number;
  moderationRequired: boolean;
  hostWelcome: HostWelcomeAudio | null;
  items: VoiceMessageRecord[];
}> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = getSupabaseClient() as any;
  const { data, error } = await supabase.rpc('list_public_voice_messages', { p_slug: slug });
  if (error) throw error;

  const payload = (data ?? {}) as {
    ok?: boolean;
    voice_enabled?: boolean;
    max_duration_seconds?: number;
    moderation_required?: boolean;
    host_welcome?: HostWelcomeAudio | null;
    items?: VoiceMessageRecord[];
  };

  const items = payload.items ?? [];
  const paths = [
    ...(payload.host_welcome?.storage_path ? [payload.host_welcome.storage_path] : []),
    ...items.map((i) => i.storage_path),
  ];

  const signed = paths.length > 0 ? await resolveSignedUrlsForPaths(paths) : {};

  return {
    voiceEnabled: payload.voice_enabled ?? true,
    maxDurationSeconds: payload.max_duration_seconds ?? 60,
    moderationRequired: payload.moderation_required ?? true,
    hostWelcome: payload.host_welcome
      ? { ...payload.host_welcome, signedUrl: signed[payload.host_welcome.storage_path] ?? null }
      : null,
    items: items.map((item) => ({
      ...item,
      signedUrl: signed[item.storage_path] ?? null,
    })),
  };
}

export async function uploadAndCreateVoiceMessage(params: {
  slug: string;
  eventId: string;
  authorName: string;
  blob: Blob;
  dbMime: string;
  ext: string;
  durationSeconds: number;
  consentAccepted: boolean;
  tableNumber?: number | null;
}): Promise<VoiceMessageRecord> {
  const supabase = await ensureGuestSession();
  const messageId = crypto.randomUUID();
  const storagePath = `events/${params.eventId}/voice/guests/${messageId}.${params.ext}`;

  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_BUCKET)
    .upload(storagePath, params.blob, {
      contentType: params.dbMime,
      upsert: false,
    });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase.rpc('create_voice_message', {
    p_slug: params.slug,
    p_author_name: params.authorName.trim(),
    p_storage_path: storagePath,
    p_mime_type: params.dbMime,
    p_duration_seconds: Math.max(1, Math.round(params.durationSeconds)),
    p_file_size_bytes: params.blob.size,
    p_consent_accepted: params.consentAccepted,
    p_table_number: params.tableNumber ?? null,
  });

  if (error) {
    await supabase.storage.from(PRIVATE_BUCKET).remove([storagePath]).catch(() => undefined);
    throw error;
  }

  return data as unknown as VoiceMessageRecord;
}

export async function listAdminVoiceMessages(eventId: string): Promise<{
  items: VoiceMessageRecord[];
  hostWelcome: HostWelcomeAudio | null;
  maxDurationSeconds: number;
}> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = getSupabaseClient() as any;
  const [msgsRes, settingsRes] = await Promise.all([
    supabase
      .from('voice_messages')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false }),
    supabase
      .from('event_media_settings')
      .select('voice_max_duration_seconds, host_welcome_audio_path, host_welcome_audio_mime, host_welcome_audio_duration')
      .eq('event_id', eventId)
      .maybeSingle(),
  ]);

  if (msgsRes.error) throw msgsRes.error;
  if (settingsRes.error) throw settingsRes.error;

  const items = (msgsRes.data ?? []) as VoiceMessageRecord[];
  const s = settingsRes.data as {
    voice_max_duration_seconds?: number;
    host_welcome_audio_path?: string;
    host_welcome_audio_mime?: string;
    host_welcome_audio_duration?: number;
  } | null;

  const hostWelcome: HostWelcomeAudio | null =
    s?.host_welcome_audio_path
      ? {
          storage_path: s.host_welcome_audio_path,
          mime_type: s.host_welcome_audio_mime || 'audio/webm',
          duration_seconds: s.host_welcome_audio_duration || 0,
        }
      : null;

  const paths = [
    ...(hostWelcome ? [hostWelcome.storage_path] : []),
    ...items.map((i) => i.storage_path),
  ];
  const signed = paths.length > 0 ? await resolveSignedUrlsForPaths(paths) : {};

  return {
    maxDurationSeconds: s?.voice_max_duration_seconds ?? 60,
    hostWelcome: hostWelcome ? { ...hostWelcome, signedUrl: signed[hostWelcome.storage_path] ?? null } : null,
    items: items.map((i) => ({ ...i, signedUrl: signed[i.storage_path] ?? null })),
  };
}

export async function moderateVoiceMessage(
  eventId: string,
  messageId: string,
  action: 'approve' | 'reject' | 'feature' | 'unfeature' | 'delete',
  storagePath?: string,
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = getSupabaseClient() as any;
  const { error } = await supabase.rpc('moderate_voice_message', {
    p_event_id: eventId,
    p_message_id: messageId,
    p_action: action,
  });
  if (error) throw error;

  if (action === 'delete' && storagePath) {
    await supabase.storage.from(PRIVATE_BUCKET).remove([storagePath]).catch(() => undefined);
  }
}

export async function saveHostWelcomeAudio(params: {
  eventId: string;
  blob: Blob;
  dbMime: string;
  ext: string;
  durationSeconds: number;
}): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = getSupabaseClient() as any;
  const storagePath = `events/${params.eventId}/voice/welcome/host-welcome-${Date.now()}.${params.ext}`;

  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_BUCKET)
    .upload(storagePath, params.blob, {
      contentType: params.dbMime,
      upsert: true,
    });
  if (uploadError) throw uploadError;

  const { error } = await supabase.rpc('set_host_welcome_audio', {
    p_event_id: params.eventId,
    p_storage_path: storagePath,
    p_mime_type: params.dbMime,
    p_duration_seconds: Math.max(1, Math.round(params.durationSeconds)),
  });
  if (error) throw error;

  return storagePath;
}

export async function updateVoiceSettings(
  eventId: string,
  maxDurationSeconds: number,
  moderationRequired: boolean,
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = getSupabaseClient() as any;
  const { error } = await supabase
    .from('event_media_settings')
    .update({
      voice_max_duration_seconds: Math.min(300, Math.max(10, maxDurationSeconds)),
      voice_moderation_required: moderationRequired,
    })
    .eq('event_id', eventId);
  if (error) throw error;
}

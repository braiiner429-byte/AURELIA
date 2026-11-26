import { getSupabaseClient, PRIVATE_STORAGE_BUCKET } from '@/lib/supabase';
import type {
  EnabledModules,
  EventAssetRecord,
  EventFormValues,
  EventRecord,
  ThemeConfig,
} from '@/types/event.types';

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
  theme_config: ThemeConfig;
  enabled_modules: EnabledModules;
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
): Promise<EventRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('events')
    .insert({
      owner_id: ownerId,
      slug: values.slug,
      title: values.title,
      subtitle: values.subtitle,
      event_type: values.event_type,
      status: values.status,
      event_date: values.event_date ? new Date(values.event_date).toISOString() : null,
      timezone: values.timezone,
      venue_name: values.venue_name,
      venue_address: values.venue_address,
      maps_url: values.maps_url,
      dress_code: values.dress_code,
      theme_config: themeConfig,
      enabled_modules: enabledModules,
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
const MAX_ASSET_BYTES = 10 * 1024 * 1024;

export async function uploadPrivateEventAsset(
  eventId: string,
  userId: string,
  file: File,
  kind: EventAssetRecord['asset_kind'],
): Promise<EventAssetWithUrl> {
  if (!ALLOWED_ASSET_MIMES.includes(file.type)) {
    throw new Error('Formato no permitido. Solo se aceptan JPEG, PNG, WebP o PDF.');
  }
  if (file.size <= 0 || file.size > MAX_ASSET_BYTES) {
    throw new Error('El archivo debe pesar máximo 10 MB.');
  }

  const supabase = getSupabaseClient();
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  const storagePath = `${eventId}/${kind}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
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
      mime_type: file.type,
      file_size: file.size,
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

  const paths = rows.map((r) => r.storage_path);
  const { data: signedUrls, error: signErr } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .createSignedUrls(paths, 3600);

  if (signErr) {
    return rows.map((r) => ({ ...r, signedUrl: null }));
  }

  const urlMap = new Map<string, string>();
  (signedUrls ?? []).forEach((item) => {
    if (item.path && item.signedUrl) {
      urlMap.set(item.path, item.signedUrl);
    }
  });

  return rows.map((r) => ({
    ...r,
    signedUrl: urlMap.get(r.storage_path) ?? null,
  }));
}

export async function deletePrivateEventAsset(asset: EventAssetRecord): Promise<void> {
  const supabase = getSupabaseClient();
  const { error: dbErr } = await supabase.from('event_assets').delete().eq('id', asset.id);
  if (dbErr) throw dbErr;
  await supabase.storage.from(PRIVATE_STORAGE_BUCKET).remove([asset.storage_path]);
}

export async function validateGuestEventAccess(
  slug: string,
  pin?: string,
): Promise<GuestEventPayload | null> {
  const supabase = getSupabaseClient();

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

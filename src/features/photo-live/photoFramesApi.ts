import { getSupabaseClient } from '@/lib/supabase';
import type { FrameFamily, PhotoFormatId, PhotoFrameDefinition } from './types';

export interface PersistentPhotoFrameRow {
  id: string;
  event_id: string | null;
  owner_user_id: string | null;
  is_reusable: boolean;
  name: string;
  family: FrameFamily;
  format: PhotoFormatId;
  width: number;
  height: number;
  storage_path: string | null;
  editable_text: string;
  subtitle_date: string;
  monogram: string;
  primary_color: string;
  accent_color: string;
  text_position: 'top' | 'bottom';
  safe_area: { topPct: number; rightPct: number; bottomPct: number; leftPct: number };
  sort_order: number;
  active: boolean;
  is_default: boolean;
  version: number;
}

export function mapRowToFrame(row: PersistentPhotoFrameRow): PhotoFrameDefinition {
  return {
    id: row.id,
    eventId: row.event_id ?? undefined,
    name: row.name,
    family: row.family,
    format: row.format,
    width: row.width,
    height: row.height,
    storagePath: row.storage_path,
    editableText: row.editable_text,
    subtitleDate: row.subtitle_date,
    monogram: row.monogram,
    primaryColor: row.primary_color,
    accentColor: row.accent_color,
    textPosition: row.text_position,
    safeArea: row.safe_area,
    order: row.sort_order,
    active: row.active,
    isDefault: row.is_default,
    version: row.version,
  };
}

export async function listEventPhotoFrames(eventId: string): Promise<PhotoFrameDefinition[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('photo_frames')
    .select('*')
    .eq('event_id', eventId)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as PersistentPhotoFrameRow[]).map(mapRowToFrame);
}

export async function listReusablePhotoFrames(): Promise<PhotoFrameDefinition[]> {
  const supabase = getSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return [];
  const { data, error } = await supabase
    .from('photo_frames')
    .select('*')
    .eq('is_reusable', true)
    .eq('owner_user_id', userRes.user.id)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as PersistentPhotoFrameRow[]).map(mapRowToFrame);
}

export function assignPhotoFrameIds(frames: PhotoFrameDefinition[]): PhotoFrameDefinition[] {
  return frames.map((frame) => {
    if (/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(frame.id)) return frame;
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    const id = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
    return { ...frame, id };
  });
}

export async function saveEventPhotoFrames(
  eventId: string,
  frames: PhotoFrameDefinition[],
): Promise<PhotoFrameDefinition[]> {
  const supabase = getSupabaseClient();
  const { data: userRes, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  const ownerId = userRes.user?.id;
  if (!ownerId) throw new Error('Sesión administrativa requerida.');

  const payload = assignPhotoFrameIds(frames).map((f, idx) => ({
    id: f.id,
    event_id: eventId,
    owner_user_id: ownerId,
    is_reusable: false,
    name: f.name.trim() || 'Marco',
    family: f.family ?? 'signature',
    format: f.format,
    width: f.width,
    height: f.height,
    storage_path: f.storagePath,
    editable_text: f.editableText ?? '',
    subtitle_date: f.subtitleDate ?? '',
    monogram: f.monogram ?? '',
    primary_color: f.primaryColor ?? '#193B32',
    accent_color: f.accentColor ?? '#B99A61',
    text_position: f.textPosition ?? 'bottom',
    safe_area: f.safeArea ?? { topPct: 5, rightPct: 5, bottomPct: 12, leftPct: 5 },
    sort_order: idx + 1,
    active: f.active,
    is_default: Boolean(f.isDefault),
    version: f.version ?? 1,
    updated_at: new Date().toISOString(),
  }));

  const { data, error } = await supabase
    .from('photo_frames')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) throw error;
  if (data?.length !== payload.length) throw new Error('El servidor no devolvió todos los marcos. Reintenta el guardado.');
  return ((data ?? []) as PersistentPhotoFrameRow[]).map(mapRowToFrame);
}

export async function saveReusablePhotoFrame(
  frame: PhotoFrameDefinition,
): Promise<PhotoFrameDefinition> {
  const supabase = getSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  const ownerId = userRes.user?.id;
  if (!ownerId) throw new Error('Sesión administrativa requerida.');

  const { data, error } = await supabase
    .from('photo_frames')
    .insert({
      event_id: null,
      owner_user_id: ownerId,
      is_reusable: true,
      name: `${frame.name.trim().slice(0, 68)} (Plantilla)`,
      family: frame.family ?? 'signature',
      format: frame.format,
      width: frame.width,
      height: frame.height,
      storage_path: frame.storagePath,
      editable_text: frame.editableText ?? '',
      subtitle_date: frame.subtitleDate ?? '',
      monogram: frame.monogram ?? '',
      primary_color: frame.primaryColor ?? '#193B32',
      accent_color: frame.accentColor ?? '#B99A61',
      text_position: frame.textPosition ?? 'bottom',
      safe_area: frame.safeArea ?? { topPct: 5, rightPct: 5, bottomPct: 12, leftPct: 5 },
      sort_order: 1,
      active: true,
      is_default: false,
      version: frame.version ?? 1,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToFrame(data as PersistentPhotoFrameRow);
}

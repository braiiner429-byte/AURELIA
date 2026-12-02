import { getSupabaseClient } from '@/lib/supabase';
import type {
  BigScreenStatePayload,
  DisplayDevice,
  LiveAuditLog,
  LiveCommand,
  LiveProgramState,
  LiveScene,
  LiveTimeline,
  LiveTimelineItem,
  SceneTransition,
  SceneType,
} from '@/types/live.types';
import type { LiveAutomationConfig } from '@/features/live/liveAutomation.mjs';

async function ensureSession() {
  const supabase = getSupabaseClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
  }
  return supabase;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function dbClient(supabase: ReturnType<typeof getSupabaseClient>): any {
  return supabase;
}

// -----------------------------------------------------------------------------
// PANTALLA GIGANTE & PAIRING
// -----------------------------------------------------------------------------

export async function requestDisplayPairingCode() {
  const db = dbClient(await ensureSession());
  const { data, error } = await db.rpc('request_display_pairing_code');
  if (error) throw error;
  return data as {
    pairing_code: string;
    device_secret: string;
    expires_in_seconds: number;
  };
}

export async function pollDisplayPairingStatus(pairingCode: string, deviceSecret: string) {
  const db = dbClient(await ensureSession());
  const { data, error } = await db.rpc('poll_display_pairing_status', {
    p_pairing_code: pairingCode,
    p_device_secret: deviceSecret,
  });
  if (error) throw error;
  return data as {
    status: 'pending' | 'paired' | 'expired' | 'invalid' | 'revoked';
    event_id?: string;
    slug?: string;
    device_id?: string;
  };
}

export async function fetchBigScreenState(
  slug: string,
  deviceSecret?: string | null,
): Promise<BigScreenStatePayload> {
  const db = dbClient(await ensureSession());
  const { data, error } = await db.rpc('get_big_screen_state', {
    p_slug: slug,
    p_device_secret: deviceSecret ?? null,
  });
  if (error) throw error;
  return data as BigScreenStatePayload;
}

// -----------------------------------------------------------------------------
// PANEL AUXILIAR DJ / ANIMADOR
// -----------------------------------------------------------------------------

export async function sendDjCommand(params: {
  slug: string;
  commandType: 'request_scene' | 'dj_alert' | 'cue_ready';
  senderLabel: string;
  payload?: Record<string, unknown>;
}) {
  const db = dbClient(await ensureSession());
  const { data, error } = await db.rpc('send_dj_command', {
    p_slug: params.slug,
    p_command_type: params.commandType,
    p_sender_label: params.senderLabel,
    p_payload: params.payload ?? {},
  });
  if (error) throw error;
  return data as LiveCommand;
}

// -----------------------------------------------------------------------------
// CONTROL CENTER (DIRECTOR ADMINISTRATIVO)
// -----------------------------------------------------------------------------

export async function ensureLiveDefaults(eventId: string) {
  const db = dbClient(getSupabaseClient());
  const { error } = await db.rpc('ensure_live_defaults', { p_event_id: eventId });
  if (error) throw error;
}

export async function listLiveScenes(eventId: string): Promise<LiveScene[]> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('live_scenes')
    .select('*')
    .eq('event_id', eventId)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as LiveScene[];
}

export async function createLiveScene(params: {
  eventId: string;
  sceneType: SceneType;
  title: string;
  transition?: SceneTransition;
  configJson?: Record<string, unknown>;
}): Promise<LiveScene> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('live_scenes')
    .insert({
      event_id: params.eventId,
      scene_type: params.sceneType,
      title: params.title,
      transition: params.transition ?? 'fade',
      config_json: params.configJson ?? {},
      sort_order: 99,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as LiveScene;
}

export async function updateLiveScene(sceneId: string, patch: Partial<LiveScene>) {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('live_scenes')
    .update(patch)
    .eq('id', sceneId)
    .select('*')
    .single();
  if (error) throw error;
  return data as LiveScene;
}

export async function getLiveProgramState(eventId: string): Promise<LiveProgramState | null> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('live_program_state')
    .select('*')
    .eq('event_id', eventId)
    .maybeSingle();
  if (error) throw error;
  return data as LiveProgramState | null;
}

export async function saveLiveAutomationConfig(eventId: string, config: LiveAutomationConfig): Promise<LiveProgramState> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('live_program_state')
    .update({ automation_config: config, updated_at: new Date().toISOString() })
    .eq('event_id', eventId)
    .select('*')
    .single();
  if (error) throw error;
  return data as LiveProgramState;
}

export async function setLivePreview(
  eventId: string,
  sceneId: string,
  payload: Record<string, unknown> = {},
): Promise<LiveProgramState> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db.rpc('set_live_preview', {
    p_event_id: eventId,
    p_scene_id: sceneId,
    p_payload: payload,
  });
  if (error) throw error;
  return data as LiveProgramState;
}

export async function publishLiveProgram(params: {
  eventId: string;
  sceneId: string;
  payload?: Record<string, unknown>;
  expectedRevision?: number;
}): Promise<LiveProgramState> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db.rpc('publish_live_program', {
    p_event_id: params.eventId,
    p_scene_id: params.sceneId,
    p_payload: params.payload ?? {},
    p_expected_revision: params.expectedRevision ?? null,
  });
  if (error) throw error;
  return data as LiveProgramState;
}

export async function toggleLiveBlackScreen(
  eventId: string,
  active: boolean,
): Promise<LiveProgramState> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db.rpc('toggle_live_black_screen', {
    p_event_id: eventId,
    p_active: active,
  });
  if (error) throw error;
  return data as LiveProgramState;
}

export async function controlLiveTimer(params: {
  eventId: string;
  action: 'start' | 'pause' | 'resume' | 'reset' | 'cancel';
  durationSeconds?: number;
  label?: string;
}): Promise<LiveProgramState> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db.rpc('control_live_timer', {
    p_event_id: params.eventId,
    p_action: params.action,
    p_duration_seconds: params.durationSeconds ?? 180,
    p_label: params.label ?? 'Hora Loca',
  });
  if (error) throw error;
  return data as LiveProgramState;
}

export async function updateLiveFlags(
  eventId: string,
  patch: Partial<Pick<LiveProgramState, 'is_rehearsal_mode' | 'audio_muted'>>,
) {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('live_program_state')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('event_id', eventId)
    .select('*')
    .single();
  if (error) throw error;
  return data as LiveProgramState;
}

export async function authorizeDisplayPairing(
  eventId: string,
  pairingCode: string,
  deviceName: string,
): Promise<DisplayDevice> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db.rpc('authorize_display_pairing', {
    p_event_id: eventId,
    p_pairing_code: pairingCode,
    p_device_name: deviceName,
  });
  if (error) throw error;
  return data as DisplayDevice;
}

export async function listDisplayDevices(eventId: string): Promise<DisplayDevice[]> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('display_devices')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as DisplayDevice[];
}

export async function revokeDisplayDevice(eventId: string, deviceId: string) {
  const db = dbClient(getSupabaseClient());
  const { error } = await db.rpc('revoke_display_device', {
    p_event_id: eventId,
    p_device_id: deviceId,
  });
  if (error) throw error;
}

// Timeline
export async function getEventTimeline(eventId: string) {
  const db = dbClient(getSupabaseClient());
  const { data: tl } = await db
    .from('live_timelines')
    .select('*')
    .eq('event_id', eventId)
    .maybeSingle();

  const { data: items, error } = await db
    .from('live_timeline_items')
    .select('*')
    .eq('event_id', eventId)
    .order('sort_order', { ascending: true });
  if (error) throw error;

  return {
    timeline: (tl ?? null) as LiveTimeline | null,
    items: (items ?? []) as LiveTimelineItem[],
  };
}

export async function createTimelineItem(params: {
  eventId: string;
  timelineId: string;
  sortOrder: number;
  scheduledTime: string;
  durationSeconds: number;
  title: string;
  sceneId: string | null;
  activationMode: 'manual' | 'auto';
  internalNotes?: string;
}) {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('live_timeline_items')
    .insert({
      event_id: params.eventId,
      timeline_id: params.timelineId,
      sort_order: params.sortOrder,
      scheduled_time: params.scheduledTime,
      duration_seconds: params.durationSeconds,
      title: params.title,
      scene_id: params.sceneId,
      activation_mode: params.activationMode,
      internal_notes: params.internalNotes ?? '',
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as LiveTimelineItem;
}

export async function updateTimelineConfig(
  timelineId: string,
  patch: Partial<Pick<LiveTimeline, 'mode' | 'status' | 'current_item_id'>>,
) {
  const db = dbClient(getSupabaseClient());
  const { error } = await db
    .from('live_timelines')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', timelineId);
  if (error) throw error;
}

export async function updateTimelineItemStatus(
  itemId: string,
  status: LiveTimelineItem['status'],
) {
  const db = dbClient(getSupabaseClient());
  const { error } = await db
    .from('live_timeline_items')
    .update({
      status,
      started_at: status === 'active' ? new Date().toISOString() : undefined,
    })
    .eq('id', itemId);
  if (error) throw error;
}

// Commands & Audit
export async function listLiveCommands(eventId: string): Promise<LiveCommand[]> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('live_commands')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data ?? []) as LiveCommand[];
}

export async function resolveLiveCommand(commandId: string, status: 'accepted' | 'dismissed') {
  const db = dbClient(getSupabaseClient());
  const { error } = await db.from('live_commands').update({ status }).eq('id', commandId);
  if (error) throw error;
}

export async function listLiveAuditLogs(eventId: string): Promise<LiveAuditLog[]> {
  const db = dbClient(getSupabaseClient());
  const { data, error } = await db
    .from('live_audit_logs')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false })
    .limit(25);
  if (error) throw error;
  return (data ?? []) as LiveAuditLog[];
}

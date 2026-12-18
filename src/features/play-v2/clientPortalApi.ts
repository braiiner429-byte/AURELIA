/**
 * API segura de servidor para «Mi celebración», gestión de acceso del cliente desde Studio
 * y bloqueo competitivo persistente de Aurevia Play V2 en Supabase.
 */
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type { EnabledModules } from '@/types/event.types';
import { createDefaultInvitationConfig, invitationConfigSchema, type InvitationConfig } from '@/types/template.types';
import type { PlayV2Config } from './types';

export type ServerPlaySessionStatus = 'idle' | 'running' | 'paused' | 'closed';

export type ClientAccessStatus = 'pending' | 'active' | 'revoked';
export type ClientInviteDeliveryStatus =
  | 'pending_send'
  | 'sent'
  | 'pending_activation'
  | 'active'
  | 'revoked'
  | 'send_error';

export interface EventClientAccessItem {
  id?: string;
  user_id: string | null;
  email: string;
  full_name: string;
  email_verified: boolean;
  status?: ClientAccessStatus;
  invite_status?: ClientInviteDeliveryStatus;
  invite_sent_at?: string | null;
  invite_error?: string | null;
  granted_at: string;
  linked_at?: string | null;
  revoked_at?: string | null;
}

export interface ClientPortalGuestRow {
  guest_id: string;
  group_id?: string;
  full_name: string;
  group_name: string;
  group_quota: number;
  category_label?: string;
  attendance_status: 'confirmed' | 'pending' | 'declined';
  group_status: 'confirmed' | 'partial' | 'pending' | 'declined';
  role_in_group?: string;
  dietary_notes?: string;
  observations?: string;
  contact_phone?: string;
  table_id?: string | null;
  table_number?: number | null;
  table_name?: string | null;
  has_checkin?: boolean;
  submitted_at?: string | null;
  is_minor: boolean;
  updated_at: string;
}

export type GuestOriginType = 'digital' | 'manual_client' | 'manual_aurevia' | 'import';

export function resolveGuestOrigin(categoryLabel?: string | null): {
  type: GuestOriginType;
  label: string;
} {
  const raw = (categoryLabel ?? '').toLowerCase();
  if (raw.includes('manual') && raw.includes('cliente')) {
    return { type: 'manual_client', label: 'Registro manual' };
  }
  if (raw.includes('manual') && raw.includes('aurevia')) {
    return { type: 'manual_aurevia', label: 'Aurevia' };
  }
  if (raw.includes('import')) {
    return { type: 'import', label: 'Importado' };
  }
  return { type: 'digital', label: 'Invitación digital' };
}

export async function clientRegisterManualGuest(params: {
  eventId: string;
  fullName: string;
  companions: string[];
  contactPhone?: string;
  observations?: string;
  dietaryNotes?: string;
  tableId?: string | null;
}): Promise<{ group_id: string; primary_guest_id: string; total_people: number }> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('client_register_manual_guest' as never, {
    p_event_id: params.eventId,
    p_full_name: params.fullName.trim(),
    p_companions: params.companions.map((c) => c.trim()).filter(Boolean),
    p_contact_phone: params.contactPhone?.trim() ?? '',
    p_observations: params.observations?.trim() ?? '',
    p_dietary_notes: params.dietaryNotes?.trim() ?? '',
    p_table_id: params.tableId ?? null,
  } as never);
  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883') {
      throw new Error('Aplica la migración 20261216000039_client_portal_guests_and_tables.sql en Supabase para habilitar el registro manual en servidor.');
    }
    throw new Error(error.message);
  }
  return data as { group_id: string; primary_guest_id: string; total_people: number };
}

export async function clientUpdateGuestRecord(params: {
  eventId: string;
  guestId: string;
  fullName: string;
  attendanceStatus: 'confirmed' | 'pending' | 'declined';
  dietaryNotes?: string;
  observations?: string;
  tableId?: string | null;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('client_update_guest_record' as never, {
    p_event_id: params.eventId,
    p_guest_id: params.guestId,
    p_full_name: params.fullName.trim(),
    p_attendance_status: params.attendanceStatus,
    p_dietary_notes: params.dietaryNotes?.trim() ?? '',
    p_observations: params.observations?.trim() ?? '',
    p_table_id: params.tableId ?? null,
  } as never);
  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883') {
      throw new Error('Aplica la migración 20261216000039_client_portal_guests_and_tables.sql en Supabase para editar invitados desde el portal.');
    }
    throw new Error(error.message);
  }
}

export async function clientRemoveGuestRecord(eventId: string, guestId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('client_remove_guest_record' as never, {
    p_event_id: eventId,
    p_guest_id: guestId,
  } as never);
  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883') {
      throw new Error('Aplica la migración 20261216000039_client_portal_guests_and_tables.sql en Supabase para retirar invitados desde el portal.');
    }
    throw new Error(error.message);
  }
}

export interface ClientPortalRsvpStats {
  total_guests: number;
  confirmed_guests: number;
  pending_guests: number;
  declined_guests: number;
  partial_guests: number;
  total_groups: number;
  partial_groups: number;
}

export interface ClientCelebrationPortalPayload {
  event: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    status: 'draft' | 'published' | 'live' | 'archived';
    event_date: string | null;
    venue_name: string;
    enabled_modules: EnabledModules;
    rsvp_enabled: boolean;
    rsvp_mode?: 'simple' | 'advanced';
    play_enabled: boolean;
    play_session_status: ServerPlaySessionStatus;
    play_editing_locked: boolean;
    lock_reason: string | null;
    updated_at: string;
  };
  config: InvitationConfig;
  rsvp_guests: ClientPortalGuestRow[];
  rsvp_stats: ClientPortalRsvpStats | null;
}

export async function listEventClientAccess(eventId: string): Promise<EventClientAccessItem[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('list_event_client_access', {
    p_event_id: eventId,
  });
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as EventClientAccessItem[]) : [];
}

export async function grantEventClientAccess(
  eventId: string,
  email: string,
  clientName = '',
): Promise<{
  id?: string;
  user_id: string | null;
  email: string;
  client_name?: string;
  status?: ClientAccessStatus;
  invite_status?: ClientInviteDeliveryStatus;
  email_verified?: boolean;
  existing_account?: boolean;
  granted_at: string;
}> {
  const supabase = getSupabaseClient();
  const normalizedEmail = email.trim().toLowerCase();
  const cleanName = clientName.trim();

  const { data, error } = await supabase.rpc('grant_event_client_access', {
    p_event_id: eventId,
    p_email: normalizedEmail,
    p_client_name: cleanName,
  } as never);

  if (error) {
    const isMissingNewSignature =
      error.code === 'PGRST202' ||
      error.code === '42883' ||
      error.message.includes('p_client_name') ||
      error.message.includes('schema cache');

    if (isMissingNewSignature) {
      // Compatibilidad temporal si la migración 20261216000040 aún no se aplicó en Supabase
      const legacyRes = await supabase.rpc('grant_event_client_access', {
        p_event_id: eventId,
        p_email: normalizedEmail,
      } as never);
      if (!legacyRes.error && legacyRes.data) {
        return legacyRes.data as {
          id?: string;
          user_id: string | null;
          email: string;
          client_name?: string;
          status?: ClientAccessStatus;
          invite_status?: ClientInviteDeliveryStatus;
          email_verified?: boolean;
          existing_account?: boolean;
          granted_at: string;
        };
      }
      throw new Error(
        'Falta aplicar la migración SQL 20261216000040_client_portal_email_preauthorization.sql en Supabase SQL Editor para habilitar la autorización previa por correo sin cuenta existente.',
      );
    }
    throw new Error(error.message);
  }
  return data as {
    id?: string;
    user_id: string | null;
    email: string;
    client_name?: string;
    status?: ClientAccessStatus;
    invite_status?: ClientInviteDeliveryStatus;
    email_verified?: boolean;
    existing_account?: boolean;
    granted_at: string;
  };
}

/**
 * Autoriza al cliente y dispara el envío real del correo de invitación desde la función protegida
 * `/.netlify/functions/invite-client`. Nunca marca `sent` si el proveedor no aceptó el envío.
 */
export async function authorizeAndInviteClient(params: {
  eventId: string;
  email: string;
  clientName?: string;
  resend?: boolean;
}): Promise<{
  email: string;
  invite_status: ClientInviteDeliveryStatus;
  existing_account?: boolean;
  delivery_provider?: string;
  warning?: string | null;
}> {
  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error('Tu sesión administrativa expiró. Vuelve a iniciar sesión.');
  }

  const normalizedEmail = params.email.trim().toLowerCase();
  const cleanName = (params.clientName ?? '').trim();

  try {
    const response = await fetch('/.netlify/functions/invite-client', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        eventId: params.eventId,
        email: normalizedEmail,
        clientName: cleanName,
        resend: Boolean(params.resend),
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = (await response.json()) as {
        authorized?: boolean;
        email?: string;
        invite_status?: ClientInviteDeliveryStatus;
        existing_account?: boolean;
        delivery_provider?: string;
        warning?: string | null;
        error?: string;
        code?: string;
      };
      if (response.ok) {
        return {
          email: payload.email || normalizedEmail,
          invite_status: payload.invite_status ?? 'sent',
          existing_account: payload.existing_account,
          delivery_provider: payload.delivery_provider,
          warning: payload.warning,
        };
      }
      if (payload.code !== 'SERVER_CONFIG_MISSING') {
        throw new Error(payload.error || 'No fue posible completar el envío de la invitación.');
      }
    }
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch')) {
      throw err;
    }
  }

  // Fallback local (Vite dev sin Netlify Functions): registra autorización en estado pendiente de envío
  const granted = await grantEventClientAccess(params.eventId, normalizedEmail, cleanName);
  return {
    email: granted.email,
    invite_status: granted.existing_account ? 'active' : 'pending_send',
    existing_account: granted.existing_account,
    warning: granted.existing_account
      ? null
      : 'Autorización guardada en estado «Invitación pendiente de envío» (el envío automático de correo requiere el entorno de funciones de Netlify con SUPABASE_SERVICE_ROLE_KEY y Resend/SMTP configurados).',
  };
}

export async function revokeEventClientAccess(
  eventId: string,
  target: { userId?: string | null; email: string; accessId?: string },
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error: byEmailErr } = await supabase.rpc('revoke_event_client_access_by_email' as never, {
    p_event_id: eventId,
    p_email: target.email.trim().toLowerCase(),
  } as never);
  if (!byEmailErr) return;

  if ((byEmailErr.code === 'PGRST202' || byEmailErr.code === '42883') && (target.userId || target.accessId)) {
    const { error } = await supabase.rpc('revoke_event_client_access', {
      p_event_id: eventId,
      p_user_id: (target.userId || target.accessId)!,
    });
    if (error) throw new Error(error.message);
    return;
  }
  throw new Error(byEmailErr.message);
}

export async function getClientCelebrationPortal(
  slug: string,
): Promise<ClientCelebrationPortalPayload> {
  const supabase = getSupabaseClient();
  // Reclamación automática de pre-autorizaciones por correo verificado (silenciosa si la RPC aún no existe)
  await supabase.rpc('claim_verified_client_authorizations' as never).then(() => undefined, () => undefined);
  const { data, error } = await supabase.rpc('get_client_celebration_portal', {
    p_slug: slug.trim().toLowerCase(),
  });
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  if (!data || typeof data !== 'object') {
    throw new Error('Celebración no disponible.');
  }

  const raw = data as {
    event: ClientCelebrationPortalPayload['event'];
    config: Record<string, unknown>;
    rsvp_guests: ClientPortalGuestRow[];
    rsvp_stats: ClientPortalRsvpStats | null;
  };

  // The authorized RPC deliberately returns a partial invitation projection.
  // Build a valid base using the same factory as Studio, not parse({}).
  if (!raw.event || typeof raw.event.id !== 'string' ||
      raw.event.slug !== slug.trim().toLowerCase() ||
      !raw.config || typeof raw.config !== 'object' || Array.isArray(raw.config)) {
    throw new Error('La respuesta del portal no tiene el formato esperado.');
  }

  const template = invitationConfigSchema.shape.templateId.safeParse(raw.config.templateId);
  if (!template.success) throw new Error('La plantilla de la celebración no es compatible.');

  const base = createDefaultInvitationConfig(template.data, {
    schedule: [],
    galleryPhotos: [],
  });
  const stripNullsDeep = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(stripNullsDeep);
    }
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        if (v === null || v === undefined) continue;
        out[k] = stripNullsDeep(v);
      }
      return out;
    }
    return value;
  };

  const projected = stripNullsDeep(raw.config) as Record<string, unknown>;
  if (raw.event.play_enabled === false) {
    delete projected.playV2;
  } else if (raw.event.play_enabled !== true || !projected.playV2) {
    throw new Error('No se pudo verificar la configuración de Aurevia Play.');
  }
  const candidateConfig = {
    ...base,
    ...projected,
    guestRsvp: raw.event.rsvp_mode ? { ...base.guestRsvp, mode: raw.event.rsvp_mode } : base.guestRsvp,
    theme: { ...base.theme, ...(projected.theme as object | undefined) },
    location: { ...base.location, venueName: raw.event.venue_name ?? '' },
  };
  let parsedConfig = invitationConfigSchema.safeParse(candidateConfig);
  if (!parsedConfig.success) {
    // Respaldo seguro: si un subcampo opcional secundario falla Zod, conservar el portal operativo con base válida
    const sanitizedFallback = {
      ...base,
      title: typeof projected.title === 'string' && projected.title.trim() ? projected.title : raw.event.title,
      subtitle: typeof projected.subtitle === 'string' ? projected.subtitle : raw.event.subtitle ?? '',
      honorees: typeof projected.honorees === 'string' && projected.honorees.trim() ? projected.honorees : raw.event.title,
      monogram: typeof projected.monogram === 'string' ? projected.monogram : base.monogram,
      eventDate: typeof projected.eventDate === 'string' ? projected.eventDate : raw.event.event_date ?? '',
      guestRsvp: raw.event.rsvp_mode ? { ...base.guestRsvp, mode: raw.event.rsvp_mode } : base.guestRsvp,
      theme: { ...base.theme, ...(projected.theme as object | undefined) },
      location: { ...base.location, venueName: raw.event.venue_name ?? '' },
      ...(raw.event.play_enabled && projected.playV2 ? { playV2: projected.playV2 } : {}),
    };
    parsedConfig = invitationConfigSchema.safeParse(sanitizedFallback);
  }
  if (!parsedConfig.success) {
    throw new Error('La configuración de la celebración no es compatible con el portal.');
  }
  const resolvedCfg: InvitationConfig = parsedConfig.data;

  return {
    event: raw.event,
    config: resolvedCfg,
    rsvp_guests: Array.isArray(raw.rsvp_guests) ? raw.rsvp_guests : [],
    rsvp_stats: raw.rsvp_stats ?? null,
  };
}

export async function saveClientCelebrationPlayDraft(params: {
  slug: string;
  expectedUpdatedAt: string | null;
  playConfig: PlayV2Config;
  summary?: string;
}): Promise<{ updated_at: string; preparation_status: string }> {
  const supabase = getSupabaseClient();

  // Enviar únicamente los campos autorizados para el cliente (el servidor vuelve a filtrar y validar)
  const payload = {
    questions: params.playConfig.trivia.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      correctConfirmed: Boolean(q.correctConfirmed),
    })),
    dilemmas: params.playConfig.dilemma.items.map((d) => ({
      id: d.id,
      prompt: d.prompt,
      optionALabel: d.optionALabel,
      optionBLabel: d.optionBLabel,
      officialIndex: d.officialIndex,
      officialConfirmed: Boolean(d.officialConfirmed),
      explanation: d.explanation ?? '',
    })),
    missions: params.playConfig.fourMoments.missions.map((m) => ({
      key: m.key,
      title: m.title,
      description: m.description,
      guestInstructions: m.guestInstructions ?? '',
    })),
    secretMessage: {
      phrase: params.playConfig.secretMessage.phrase,
      signature: params.playConfig.secretMessage.signature,
    },
  };

  const { data, error } = await supabase.rpc('save_client_celebration_play_draft', {
    p_slug: params.slug.trim().toLowerCase(),
    p_expected_updated_at: params.expectedUpdatedAt,
    p_payload: payload,
    p_summary: params.summary ?? 'Personalización guardada desde Mi celebración',
  });
  if (error) throw new Error(error.message);
  return data as { updated_at: string; preparation_status: string };
}

export async function getServerPlaySessionStatus(
  slug: string,
): Promise<ServerPlaySessionStatus | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_play_v2_session_status', {
    p_slug: slug.trim().toLowerCase(),
  });
  if (error || !data) return null;
  return (data as { session_status: ServerPlaySessionStatus }).session_status;
}

export async function setServerPlaySessionStatus(params: {
  slug: string;
  nextStatus: ServerPlaySessionStatus;
  djToken?: string | null;
}): Promise<ServerPlaySessionStatus> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('set_play_v2_session_status', {
    p_slug: params.slug.trim().toLowerCase(),
    p_next_status: params.nextStatus,
    p_dj_token: params.djToken ?? null,
  });
  if (error) throw new Error(error.message);
  return (data as { session_status: ServerPlaySessionStatus }).session_status;
}

export async function getAuthorizedPlayOperatorConfig(params: {
  slug: string;
  role: 'dj' | 'tv';
  token?: string | null;
}): Promise<{
  event_id: string;
  slug: string;
  title: string;
  event_type: string;
  status: string;
  event_date: string | null;
  enabled_modules: EnabledModules;
  config: InvitationConfig;
  session_status: ServerPlaySessionStatus;
  updated_at: string;
}> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_authorized_play_operator_config', {
    p_slug: params.slug.trim().toLowerCase(),
    p_role: params.role,
    p_token: params.token ?? null,
  });
  if (error || !data) {
    throw new Error(error?.message ?? 'No autorizado para acceder a la consola del evento.');
  }
  const raw = data as {
    event_id: string;
    slug: string;
    title: string;
    event_type: string;
    status: string;
    event_date: string | null;
    enabled_modules: EnabledModules;
    config: Record<string, unknown>;
    session_status: ServerPlaySessionStatus;
    updated_at: string;
  };
  const parsed = invitationConfigSchema.safeParse(raw.config);
  return {
    ...raw,
    config: parsed.success
      ? parsed.data
      : ({
          ...invitationConfigSchema.parse({}),
          ...(raw.config as Partial<InvitationConfig>),
        } as InvitationConfig),
  };
}

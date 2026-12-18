import { getSupabaseClient } from '@/lib/supabase';
import type {
  CheckInRecord,
  EnrichedInvitationGroup,
  EventDashboardStats,
  EventTableRecord,
  GuestInvitationContext,
  GuestRecord,
  ImportPreviewRow,
  InvitationGroupRecord,
  InvitationTokenRecord,
  RsvpResponseRecord,
  TableAssignmentRecord,
} from '@/types/rsvp.types';

export interface MemberInput {
  id?: string;
  full_name: string;
  role_in_group: 'primary' | 'companion';
  is_minor: boolean;
  dietary_notes?: string;
  phone?: string;
  email?: string;
}

export async function listEnrichedGroups(eventId: string): Promise<EnrichedInvitationGroup[]> {
  const supabase = getSupabaseClient();

  const [groupsRes, guestsRes, tokensRes, rsvpsRes] = await Promise.all([
    supabase
      .from('invitation_groups')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false }),
    supabase
      .from('guests')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: true }),
    supabase
      .from('invitation_tokens')
      .select('*')
      .eq('event_id', eventId)
      .eq('is_active', true),
    supabase.from('rsvp_responses').select('*').eq('event_id', eventId),
  ]);

  if (groupsRes.error) throw groupsRes.error;
  if (guestsRes.error) throw guestsRes.error;
  if (tokensRes.error) throw tokensRes.error;
  if (rsvpsRes.error) throw rsvpsRes.error;

  const groups = (groupsRes.data ?? []) as InvitationGroupRecord[];
  const guests = (guestsRes.data ?? []) as GuestRecord[];
  const tokens = (tokensRes.data ?? []) as InvitationTokenRecord[];
  const rsvps = (rsvpsRes.data ?? []) as RsvpResponseRecord[];

  const guestsByGroup = new Map<string, GuestRecord[]>();
  guests.forEach((g) => {
    const arr = guestsByGroup.get(g.group_id) ?? [];
    arr.push(g);
    guestsByGroup.set(g.group_id, arr);
  });

  const tokenByGroup = new Map<string, InvitationTokenRecord>();
  tokens.forEach((t) => tokenByGroup.set(t.group_id, t));

  const rsvpByGroup = new Map<string, RsvpResponseRecord>();
  rsvps.forEach((r) => rsvpByGroup.set(r.group_id, r));

  return groups.map((gr) => ({
    ...gr,
    guests: guestsByGroup.get(gr.id) ?? [],
    activeToken: tokenByGroup.get(gr.id) ?? null,
    rsvp: rsvpByGroup.get(gr.id) ?? null,
  }));
}

export async function getEventDashboardStats(eventId: string): Promise<EventDashboardStats> {
  const supabase = getSupabaseClient();

  const [groupsRes, guestsRes, rsvpsRes, tablesRes, assignRes, checkInRes] = await Promise.all([
    supabase.from('invitation_groups').select('id, authorized_quota').eq('event_id', eventId),
    supabase.from('guests').select('id, attendance_status').eq('event_id', eventId),
    supabase.from('rsvp_responses').select('group_id, overall_status, confirmed_count').eq('event_id', eventId),
    supabase.from('event_tables').select('id, capacity').eq('event_id', eventId),
    supabase.from('table_assignments').select('table_id, guest_id').eq('event_id', eventId),
    supabase.from('check_ins').select('guest_id, status').eq('event_id', eventId).eq('status', 'checked_in'),
  ]);

  if (groupsRes.error) throw groupsRes.error;
  if (guestsRes.error) throw guestsRes.error;
  if (rsvpsRes.error) throw rsvpsRes.error;
  if (tablesRes.error) throw tablesRes.error;
  if (assignRes.error) throw assignRes.error;
  if (checkInRes.error) throw checkInRes.error;

  const groups = (groupsRes.data ?? []) as Array<Pick<InvitationGroupRecord, 'id' | 'authorized_quota'>>;
  const guests = (guestsRes.data ?? []) as Array<Pick<GuestRecord, 'id' | 'attendance_status'>>;
  const rsvps = (rsvpsRes.data ?? []) as Array<Pick<RsvpResponseRecord, 'group_id' | 'overall_status' | 'confirmed_count'>>;
  const tables = (tablesRes.data ?? []) as Array<Pick<EventTableRecord, 'id' | 'capacity'>>;
  const assigns = (assignRes.data ?? []) as Array<Pick<TableAssignmentRecord, 'table_id' | 'guest_id'>>;
  const checkIns = (checkInRes.data ?? []) as Array<Pick<CheckInRecord, 'guest_id' | 'status'>>;

  const totalInvitations = groups.length;
  const totalAuthorizedQuota = groups.reduce((acc, g) => acc + g.authorized_quota, 0);
  const totalRegisteredGuests = guests.length;

  const rsvpByGroup = new Map(rsvps.map((r) => [r.group_id, r.overall_status]));
  let confirmedInvitations = 0;
  let partialInvitations = 0;
  let declinedInvitations = 0;
  let pendingInvitations = 0;

  groups.forEach((g) => {
    const st = rsvpByGroup.get(g.id) ?? 'pending';
    if (st === 'confirmed') confirmedInvitations++;
    else if (st === 'partial') partialInvitations++;
    else if (st === 'declined') declinedInvitations++;
    else pendingInvitations++;
  });

  const confirmedPeople = guests.filter((g) => g.attendance_status === 'confirmed').length;
  const declinedPeople = guests.filter((g) => g.attendance_status === 'declined').length;
  const pendingPeople = guests.filter((g) => g.attendance_status === 'pending').length;

  const assignedGuestIds = new Set(assigns.map((a) => a.guest_id));
  const unassignedAllGuests = guests.filter((g) => !assignedGuestIds.has(g.id)).length;
  const unassignedConfirmedGuests = guests.filter(
    (g) => g.attendance_status === 'confirmed' && !assignedGuestIds.has(g.id),
  ).length;

  const tableCounts = new Map<string, number>();
  assigns.forEach((a) => tableCounts.set(a.table_id, (tableCounts.get(a.table_id) ?? 0) + 1));
  const fullTables = tables.filter((t) => (tableCounts.get(t.id) ?? 0) >= t.capacity).length;

  return {
    totalInvitations,
    totalAuthorizedQuota,
    totalRegisteredGuests,
    confirmedInvitations,
    partialInvitations,
    pendingInvitations,
    declinedInvitations,
    confirmedPeople,
    declinedPeople,
    pendingPeople,
    availableQuota: Math.max(0, totalAuthorizedQuota - confirmedPeople),
    unassignedConfirmedGuests,
    unassignedAllGuests,
    totalTables: tables.length,
    fullTables,
    checkedInPeople: checkIns.length,
  };
}

export async function createInvitationGroupWithMembers(
  eventId: string,
  groupInput: {
    group_name: string;
    group_type: InvitationGroupRecord['group_type'];
    category_label: string;
    authorized_quota: number;
    contact_phone: string;
    contact_email: string;
    notes: string;
    is_test_data: boolean;
  },
  members: MemberInput[],
): Promise<InvitationGroupRecord> {
  const supabase = getSupabaseClient();

  const { data: group, error: gErr } = await supabase
    .from('invitation_groups')
    .insert({
      event_id: eventId,
      group_name: groupInput.group_name,
      group_type: groupInput.group_type,
      category_label: groupInput.category_label,
      authorized_quota: groupInput.authorized_quota,
      contact_phone: groupInput.contact_phone,
      contact_email: groupInput.contact_email,
      notes: groupInput.notes,
      is_test_data: groupInput.is_test_data,
    })
    .select('*')
    .single();

  if (gErr) throw gErr;
  const createdGroup = group as InvitationGroupRecord;

  const validMembers = members.filter((m) => m.full_name.trim().length >= 2);
  if (validMembers.length > 0) {
    const { error: mErr } = await supabase.from('guests').insert(
      validMembers.map((m, idx) => ({
        event_id: eventId,
        group_id: createdGroup.id,
        full_name: m.full_name.trim(),
        role_in_group: idx === 0 ? m.role_in_group : m.role_in_group,
        is_minor: m.is_minor,
        dietary_notes: m.is_minor ? '' : m.dietary_notes?.trim() ?? '',
        phone: m.is_minor ? '' : m.phone?.trim() ?? '',
        email: m.is_minor ? '' : m.email?.trim() ?? '',
      })),
    );
    if (mErr) {
      await supabase.from('invitation_groups').delete().eq('id', createdGroup.id);
      throw mErr;
    }
  }

  // Generar automáticamente el token opaco seguro de invitación
  await supabase.rpc('generate_group_invitation_token', {
    p_event_id: eventId,
    p_group_id: createdGroup.id,
  });

  return createdGroup;
}

export async function updateInvitationGroupAndMembers(
  eventId: string,
  groupId: string,
  groupPatch: Partial<Omit<InvitationGroupRecord, 'id' | 'event_id' | 'created_at' | 'updated_at'>>,
  members: MemberInput[],
): Promise<void> {
  const supabase = getSupabaseClient();

  const { error: gErr } = await supabase
    .from('invitation_groups')
    .update(groupPatch)
    .eq('id', groupId)
    .eq('event_id', eventId);
  if (gErr) throw gErr;

  const { data: existingRows, error: exErr } = await supabase
    .from('guests')
    .select('id')
    .eq('group_id', groupId);
  if (exErr) throw exErr;

  const incomingIds = new Set(members.map((m) => m.id).filter((id): id is string => Boolean(id)));
  const toDelete = (existingRows ?? [])
    .map((r) => (r as { id: string }).id)
    .filter((id) => !incomingIds.has(id));

  if (toDelete.length > 0) {
    const { error: delErr } = await supabase.from('guests').delete().in('id', toDelete);
    if (delErr) throw delErr;
  }

  for (const m of members) {
    if (m.full_name.trim().length < 2) continue;
    if (m.id) {
      const { error: upErr } = await supabase
        .from('guests')
        .update({
          full_name: m.full_name.trim(),
          role_in_group: m.role_in_group,
          is_minor: m.is_minor,
          dietary_notes: m.is_minor ? '' : m.dietary_notes?.trim() ?? '',
          phone: m.is_minor ? '' : m.phone?.trim() ?? '',
          email: m.is_minor ? '' : m.email?.trim() ?? '',
        })
        .eq('id', m.id);
      if (upErr) throw upErr;
    } else {
      const { error: insErr } = await supabase.from('guests').insert({
        event_id: eventId,
        group_id: groupId,
        full_name: m.full_name.trim(),
        role_in_group: m.role_in_group,
        is_minor: m.is_minor,
        dietary_notes: m.is_minor ? '' : m.dietary_notes?.trim() ?? '',
        phone: m.is_minor ? '' : m.phone?.trim() ?? '',
        email: m.is_minor ? '' : m.email?.trim() ?? '',
      });
      if (insErr) throw insErr;
    }
  }
}

export async function deleteInvitationGroup(eventId: string, groupId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('invitation_groups')
    .delete()
    .eq('id', groupId)
    .eq('event_id', eventId);
  if (error) throw error;
}

export async function generateGroupToken(eventId: string, groupId: string): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('generate_group_invitation_token', {
    p_event_id: eventId,
    p_group_id: groupId,
  });
  if (error) throw error;
  return String(data);
}

export async function revokeGroupToken(eventId: string, groupId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('revoke_group_invitation_token', {
    p_event_id: eventId,
    p_group_id: groupId,
  });
  if (error) throw error;
}

export async function importValidatedGuestRows(
  eventId: string,
  rows: ImportPreviewRow[],
  markAsTest: boolean,
): Promise<{ importedCount: number; skippedCount: number }> {
  const validRows = rows.filter((r) => !r.is_duplicate);
  let importedCount = 0;

  for (const row of validRows) {
    const members: MemberInput[] = [
      {
        full_name: row.primary_guest_name,
        role_in_group: 'primary',
        is_minor: false,
        phone: row.contact_phone,
        email: row.contact_email,
      },
      ...row.companions.map((c) => ({
        full_name: c,
        role_in_group: 'companion' as const,
        is_minor: false,
      })),
    ];

    await createInvitationGroupWithMembers(
      eventId,
      {
        group_name: row.group_name,
        group_type: row.group_type,
        category_label: row.category_label,
        authorized_quota: row.authorized_quota,
        contact_phone: row.contact_phone,
        contact_email: row.contact_email,
        notes: 'Importado desde archivo',
        is_test_data: markAsTest,
      },
      members,
    );
    importedCount++;
  }

  return {
    importedCount,
    skippedCount: rows.length - importedCount,
  };
}

export async function updateEventRsvpSettings(
  eventId: string,
  rsvpDeadline: string | null,
  tableWelcomeNote: string,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('events')
    .update({
      rsvp_deadline: rsvpDeadline ? new Date(rsvpDeadline).toISOString() : null,
      table_welcome_note: tableWelcomeNote.trim(),
    })
    .eq('id', eventId);
  if (error) throw error;
}

export async function fetchGuestInvitationByToken(
  slug: string,
  token: string,
): Promise<GuestInvitationContext> {
  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    const { error: anonError } = await supabase.auth.signInAnonymously();
    if (anonError) throw anonError;
  }

  const { data, error } = await supabase.rpc('get_guest_invitation_by_token', {
    p_slug: slug,
    p_token: token,
  });
  if (error) throw error;
  const payload = data as (GuestInvitationContext & { ok?: boolean; error?: string });
  if (payload && payload.ok === false) {
    throw new Error(payload.error || 'Este enlace de invitación fue revocado o no es válido.');
  }
  return payload;
}

export async function submitGuestRsvp(params: {
  slug: string;
  token: string;
  decision: 'confirmed' | 'declined';
  attendingMemberIds: string[];
  newCompanions: Array<{ full_name: string; is_minor?: boolean; dietary_notes?: string }>;
  dietarySummary: string;
  guestMessage: string;
  dataConsent: boolean;
}): Promise<GuestInvitationContext> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('submit_guest_rsvp', {
    p_slug: params.slug,
    p_token: params.token,
    p_decision: params.decision,
    p_attending_member_ids: params.attendingMemberIds,
    p_new_companions: params.newCompanions,
    p_dietary_summary: params.dietarySummary,
    p_guest_message: params.guestMessage,
    p_data_consent: params.dataConsent,
  });
  if (error) throw error;
  return data as GuestInvitationContext;
}

export type SimpleGuestRsvp = {
  deadline: string | null;
  deadline_passed: boolean;
  thank_you_message: string;
  response: {
    decision: 'confirmed' | 'declined';
    name: string;
    companions: string[];
    submitted_at: string;
  } | null;
};

export async function getSimpleGuestRsvp(slug: string): Promise<SimpleGuestRsvp> {
  const { data, error } = await getSupabaseClient().rpc('get_simple_guest_rsvp', { p_slug: slug });
  if (error) throw error;
  if (data === null) throw new Error('La respuesta del servidor está vacía.');
  const value = data as SimpleGuestRsvp;
  if (typeof value.deadline_passed !== 'boolean' || typeof value.thank_you_message !== 'string' || (value.response && (!['confirmed', 'declined'].includes(value.response.decision) || !value.response.name || !Array.isArray(value.response.companions)))) {
    throw new Error('La respuesta guardada tiene un formato inválido.');
  }
  return value;
}

export async function submitSimpleGuestRsvp(params: {
  slug: string;
  name: string;
  decision: 'confirmed' | 'declined';
  companions: string[];
  dataConsent: boolean;
}): Promise<SimpleGuestRsvp> {
  const client = getSupabaseClient();
  const { data: session, error: authError } = await client.auth.getSession();
  if (authError) throw authError;
  if (!session.session) throw Object.assign(new Error('Vuelve a abrir la invitación para recuperar tu acceso.'), { code: 'RSVP_SESSION' });
  const { data, error } = await client.rpc('submit_simple_guest_rsvp', {
    p_slug: params.slug,
    p_name: params.name,
    p_decision: params.decision,
    p_companions: params.companions,
    p_data_consent: params.dataConsent,
  });
  if (error) throw error;
  const value = data as SimpleGuestRsvp;
  if (!value?.response?.name || !value.response.submitted_at || !Array.isArray(value.response.companions) ||
      !['confirmed', 'declined'].includes(value.response.decision)) {
    throw new Error('No se recibió una confirmación válida del servidor.');
  }
  return value;
}

export async function correctSimpleGuestRsvp(eventId: string, groupId: string, decision: 'confirmed' | 'declined'): Promise<void> {
  const { error } = await getSupabaseClient().rpc('admin_correct_simple_guest_rsvp', {
    p_event_id: eventId, p_group_id: groupId, p_decision: decision,
  });
  if (error) throw error;
}

export async function submitGuestRsvpDetails(params: {
  slug: string;
  token: string;
  allergies?: string;
  dietaryRestrictions?: string;
  specialMenu?: string;
  accessibilityNeeds?: string;
  observations?: string;
}): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = getSupabaseClient() as any;
  const { error } = await supabase.rpc('submit_guest_rsvp_details', {
    p_slug: params.slug,
    p_token: params.token,
    p_allergies: params.allergies ?? '',
    p_dietary_restrictions: params.dietaryRestrictions ?? '',
    p_special_menu: params.specialMenu ?? '',
    p_accessibility_needs: params.accessibilityNeeds ?? '',
    p_observations: params.observations ?? '',
  });
  if (error) throw error;
}

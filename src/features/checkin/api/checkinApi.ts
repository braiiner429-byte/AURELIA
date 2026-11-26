import { getSupabaseClient } from '@/lib/supabase';
import type {
  CheckInAuditLogRecord,
  CheckInRecord,
  EventTableRecord,
  GuestRecord,
  InvitationGroupRecord,
  TableAssignmentRecord,
} from '@/types/rsvp.types';

export type ReceptionGuestRow = GuestRecord & {
  groupName: string;
  categoryLabel: string;
  tableLabel: string | null;
  checkIn: CheckInRecord | null;
};

export type ResolvedQrGroupPayload = {
  group: {
    id: string;
    group_name: string;
    authorized_quota: number;
    category_label: string;
  };
  guests: Array<{
    id: string;
    full_name: string;
    role_in_group: 'primary' | 'companion';
    attendance_status: 'pending' | 'confirmed' | 'declined';
    table_number: number | null;
    table_name: string | null;
    check_in_status: 'pending' | 'checked_in' | 'reverted';
    checked_in_at: string | null;
  }>;
};

export async function getReceptionBoardData(eventId: string): Promise<{
  guests: ReceptionGuestRow[];
  auditLogs: CheckInAuditLogRecord[];
}> {
  const supabase = getSupabaseClient();

  const [guestsRes, groupsRes, tablesRes, assignRes, checkInsRes, auditRes] = await Promise.all([
    supabase.from('guests').select('*').eq('event_id', eventId).order('full_name', { ascending: true }),
    supabase.from('invitation_groups').select('id, group_name, category_label').eq('event_id', eventId),
    supabase.from('event_tables').select('id, table_number, table_name').eq('event_id', eventId),
    supabase.from('table_assignments').select('guest_id, table_id').eq('event_id', eventId),
    supabase.from('check_ins').select('*').eq('event_id', eventId),
    supabase
      .from('check_in_audit_logs')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  if (guestsRes.error) throw guestsRes.error;
  if (groupsRes.error) throw groupsRes.error;
  if (tablesRes.error) throw tablesRes.error;
  if (assignRes.error) throw assignRes.error;
  if (checkInsRes.error) throw checkInsRes.error;
  if (auditRes.error) throw auditRes.error;

  const guests = (guestsRes.data ?? []) as GuestRecord[];
  const groups = (groupsRes.data ?? []) as Array<Pick<InvitationGroupRecord, 'id' | 'group_name' | 'category_label'>>;
  const tables = (tablesRes.data ?? []) as Array<Pick<EventTableRecord, 'id' | 'table_number' | 'table_name'>>;
  const assigns = (assignRes.data ?? []) as Array<Pick<TableAssignmentRecord, 'guest_id' | 'table_id'>>;
  const checkIns = (checkInsRes.data ?? []) as CheckInRecord[];

  const groupMap = new Map(groups.map((g) => [g.id, g]));
  const tableMap = new Map(tables.map((t) => [t.id, t]));
  const assignMap = new Map(assigns.map((a) => [a.guest_id, a.table_id]));
  const checkInMap = new Map(checkIns.map((c) => [c.guest_id, c]));

  const rows: ReceptionGuestRow[] = guests.map((g) => {
    const grp = groupMap.get(g.group_id);
    const tid = assignMap.get(g.id);
    const tbl = tid ? tableMap.get(tid) : null;
    return {
      ...g,
      groupName: grp?.group_name ?? '',
      categoryLabel: grp?.category_label ?? 'General',
      tableLabel: tbl ? `Mesa #${tbl.table_number} (${tbl.table_name})` : null,
      checkIn: checkInMap.get(g.id) ?? null,
    };
  });

  return {
    guests: rows,
    auditLogs: (auditRes.data ?? []) as CheckInAuditLogRecord[],
  };
}

export async function performGuestCheckIn(
  eventId: string,
  guestId: string,
  method: 'qr' | 'manual',
  reason = '',
): Promise<CheckInRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('perform_guest_check_in', {
    p_event_id: eventId,
    p_guest_id: guestId,
    p_method: method,
    p_reason: reason,
  });
  if (error) throw error;
  return data as CheckInRecord;
}

export async function revertGuestCheckIn(
  eventId: string,
  guestId: string,
  reason: string,
): Promise<CheckInRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('revert_guest_check_in', {
    p_event_id: eventId,
    p_guest_id: guestId,
    p_reason: reason,
  });
  if (error) throw error;
  return data as CheckInRecord;
}

export async function resolveCheckInByToken(
  eventId: string,
  rawQrOrToken: string,
): Promise<ResolvedQrGroupPayload> {
  let token = rawQrOrToken.trim();
  if (token.includes('t=')) {
    try {
      const parsed = new URL(token);
      token = parsed.searchParams.get('t') ?? token;
    } catch {
      const m = token.match(/[?&]t=([a-fA-F0-9]+)/);
      if (m?.[1]) token = m[1];
    }
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('resolve_check_in_by_token', {
    p_event_id: eventId,
    p_token: token,
  });
  if (error) throw error;
  return data as ResolvedQrGroupPayload;
}

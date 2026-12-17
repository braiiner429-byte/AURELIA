import { getSupabaseClient } from '@/lib/supabase';
import type { EventTableRecord, GuestRecord, InvitationGroupRecord, TableAssignmentRecord } from '@/types/rsvp.types';

export type TableWithGuests = EventTableRecord & {
  assignments: Array<{
    assignment: TableAssignmentRecord;
    guest: GuestRecord;
    groupName: string;
  }>;
};

export type GuestForSeating = GuestRecord & {
  groupName: string;
  categoryLabel: string;
  assignedTableId: string | null;
};

export async function getTablesBoardData(eventId: string): Promise<{
  tables: TableWithGuests[];
  guests: GuestForSeating[];
}> {
  const supabase = getSupabaseClient();

  const [tablesRes, assignRes, guestsRes, groupsRes] = await Promise.all([
    supabase.from('event_tables').select('*').eq('event_id', eventId).order('table_number', { ascending: true }),
    supabase.from('table_assignments').select('*').eq('event_id', eventId),
    supabase.from('guests').select('*').eq('event_id', eventId).order('full_name', { ascending: true }),
    supabase.from('invitation_groups').select('id, group_name, category_label').eq('event_id', eventId),
  ]);

  if (tablesRes.error) throw tablesRes.error;
  if (assignRes.error) throw assignRes.error;
  if (guestsRes.error) throw guestsRes.error;
  if (groupsRes.error) throw groupsRes.error;

  const tables = (tablesRes.data ?? []) as EventTableRecord[];
  const assigns = (assignRes.data ?? []) as TableAssignmentRecord[];
  const guests = (guestsRes.data ?? []) as GuestRecord[];
  const groups = (groupsRes.data ?? []) as Array<Pick<InvitationGroupRecord, 'id' | 'group_name' | 'category_label'>>;

  const groupMap = new Map(groups.map((g) => [g.id, g]));
  const guestMap = new Map(guests.map((g) => [g.id, g]));
  const assignByGuest = new Map(assigns.map((a) => [a.guest_id, a.table_id]));

  const enrichedTables: TableWithGuests[] = tables.map((t) => {
    const tAssigns = assigns
      .filter((a) => a.table_id === t.id)
      .map((a) => {
        const guest = guestMap.get(a.guest_id);
        if (!guest) return null;
        return {
          assignment: a,
          guest,
          groupName: groupMap.get(guest.group_id)?.group_name ?? '',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      ...t,
      assignments: tAssigns,
    };
  });

  const guestsForSeating: GuestForSeating[] = guests.map((g) => {
    const grp = groupMap.get(g.group_id);
    return {
      ...g,
      groupName: grp?.group_name ?? '',
      categoryLabel: grp?.category_label ?? 'General',
      assignedTableId: assignByGuest.get(g.id) ?? null,
    };
  });

  return { tables: enrichedTables, guests: guestsForSeating };
}

export async function createEventTable(
  eventId: string,
  input: { table_number: number; table_name: string; capacity: number; notes: string },
): Promise<EventTableRecord> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('event_tables')
    .insert({
      event_id: eventId,
      table_number: input.table_number,
      table_name: input.table_name,
      capacity: input.capacity,
      notes: input.notes,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as EventTableRecord;
}

export async function updateEventTable(
  eventId: string,
  tableId: string,
  patch: { table_number: number; table_name: string; capacity: number; notes: string },
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('event_tables')
    .update(patch)
    .eq('id', tableId)
    .eq('event_id', eventId);
  if (error) throw error;
}

export async function deleteEventTable(eventId: string, tableId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('event_tables')
    .delete()
    .eq('id', tableId)
    .eq('event_id', eventId);
  if (error) throw error;
}

export async function assignGuestToTable(
  eventId: string,
  guestId: string,
  tableId: string | null,
  seatNote = '',
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('assign_guest_to_table', {
    p_event_id: eventId,
    p_guest_id: guestId,
    p_table_id: tableId,
    p_seat_note: seatNote,
  });
  if (error) throw new Error(error.message);
}

export async function assignGroupToTable(
  eventId: string,
  groupId: string,
  tableId: string | null,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('client_assign_group_to_table' as never, {
    p_event_id: eventId,
    p_group_id: groupId,
    p_table_id: tableId,
  } as never);
  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883') {
      const { data: members, error: mErr } = await supabase
        .from('guests')
        .select('id, attendance_status')
        .eq('event_id', eventId)
        .eq('group_id', groupId);
      if (mErr) throw new Error(mErr.message);
      const active = (members ?? []).filter((m) => m.attendance_status !== 'declined');
      for (const m of active) {
        await assignGuestToTable(eventId, m.id, tableId);
      }
      return;
    }
    throw new Error(error.message);
  }
}

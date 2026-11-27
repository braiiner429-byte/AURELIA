import { z } from 'zod';

export type GroupType = 'individual' | 'family' | 'vip' | 'group';
export type GuestRoleInGroup = 'primary' | 'companion';
export type GuestAttendanceStatus = 'pending' | 'confirmed' | 'declined';
export type RsvpOverallStatus = 'pending' | 'confirmed' | 'partial' | 'declined';
export type CheckInStatus = 'checked_in' | 'reverted';

export type InvitationGroupRecord = {
  id: string;
  event_id: string;
  group_name: string;
  group_type: GroupType;
  category_label: string;
  authorized_quota: number;
  contact_phone: string;
  contact_email: string;
  notes: string;
  is_test_data: boolean;
  created_at: string;
  updated_at: string;
};

export type GuestRecord = {
  id: string;
  event_id: string;
  group_id: string;
  full_name: string;
  normalized_name: string;
  role_in_group: GuestRoleInGroup;
  is_minor: boolean;
  dietary_notes: string;
  attendance_status: GuestAttendanceStatus;
  phone: string;
  email: string;
  created_at: string;
  updated_at: string;
};

export type InvitationTokenRecord = {
  id: string;
  event_id: string;
  group_id: string;
  token_value: string;
  token_hash: string;
  is_active: boolean;
  revoked_at: string | null;
  last_used_at: string | null;
  created_at: string;
};

export type RsvpResponseRecord = {
  id: string;
  event_id: string;
  group_id: string;
  overall_status: RsvpOverallStatus;
  confirmed_count: number;
  dietary_summary: string;
  guest_message: string;
  allergies?: string;
  dietary_restrictions?: string;
  special_menu?: string;
  accessibility_needs?: string;
  observations?: string;
  data_consent_accepted: boolean;
  data_consent_at: string | null;
  submitted_by_user_id: string | null;
  submitted_at: string;
  updated_at: string;
};

export type EventTableRecord = {
  id: string;
  event_id: string;
  table_number: number;
  table_name: string;
  capacity: number;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type TableAssignmentRecord = {
  id: string;
  event_id: string;
  table_id: string;
  guest_id: string;
  seat_note: string;
  assigned_at: string;
};

export type CheckInRecord = {
  id: string;
  event_id: string;
  guest_id: string;
  group_id: string;
  checked_in_by: string;
  status: CheckInStatus;
  method: 'qr' | 'manual';
  audit_note: string;
  checked_in_at: string;
  updated_at: string;
};

export type CheckInAuditLogRecord = {
  id: string;
  event_id: string;
  guest_id: string;
  action: 'check_in' | 'revert' | 'recheck_in';
  reason: string;
  performed_by: string;
  created_at: string;
};

export type EnrichedInvitationGroup = InvitationGroupRecord & {
  guests: GuestRecord[];
  activeToken: InvitationTokenRecord | null;
  rsvp: RsvpResponseRecord | null;
};

export type GuestMemberPublic = {
  id: string;
  full_name: string;
  role_in_group: GuestRoleInGroup;
  is_minor: boolean;
  dietary_notes: string;
  attendance_status: GuestAttendanceStatus;
  table_number: number | null;
  table_name: string | null;
  seat_note: string;
};

export type GuestInvitationContext = {
  event_id: string;
  rsvp_deadline: string | null;
  deadline_passed: boolean;
  table_welcome_note: string;
  group: {
    id: string;
    group_name: string;
    group_type: GroupType;
    category_label: string;
    authorized_quota: number;
  };
  members: GuestMemberPublic[];
  rsvp: {
    overall_status: RsvpOverallStatus;
    confirmed_count: number;
    dietary_summary: string;
    guest_message: string;
    allergies?: string;
    dietary_restrictions?: string;
    special_menu?: string;
    accessibility_needs?: string;
    observations?: string;
    data_consent_accepted: boolean;
    updated_at: string;
  } | null;
};

export type EventDashboardStats = {
  totalInvitations: number;
  totalAuthorizedQuota: number;
  totalRegisteredGuests: number;
  confirmedInvitations: number;
  partialInvitations: number;
  pendingInvitations: number;
  declinedInvitations: number;
  confirmedPeople: number;
  declinedPeople: number;
  pendingPeople: number;
  availableQuota: number;
  unassignedConfirmedGuests: number;
  unassignedAllGuests: number;
  totalTables: number;
  fullTables: number;
  checkedInPeople: number;
};

export const groupFormSchema = z.object({
  group_name: z.string().trim().min(2, 'Nombre del grupo o invitado requerido').max(140),
  group_type: z.enum(['individual', 'family', 'vip', 'group']),
  category_label: z.string().trim().min(1).max(60).default('General'),
  authorized_quota: z.coerce.number().int().min(1).max(25),
  contact_phone: z.string().trim().max(40).default(''),
  contact_email: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Correo inválido')
    .default(''),
  notes: z.string().trim().max(300).default(''),
  is_test_data: z.boolean().default(false),
});

export const tableFormSchema = z.object({
  table_number: z.coerce.number().int().min(1, 'Número mínimo 1').max(999),
  table_name: z.string().trim().min(1, 'Nombre de mesa requerido').max(100),
  capacity: z.coerce.number().int().min(1, 'Mínimo 1 puesto').max(50, 'Máximo 50 puestos'),
  notes: z.string().trim().max(240).default(''),
});

export type ImportPreviewRow = {
  rowIndex: number;
  group_name: string;
  primary_guest_name: string;
  companions: string[];
  authorized_quota: number;
  group_type: GroupType;
  category_label: string;
  contact_phone: string;
  contact_email: string;
  is_duplicate: boolean;
  duplicate_reason: string | null;
};

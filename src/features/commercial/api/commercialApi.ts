import { getSupabaseClient } from '@/lib/supabase';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function dbClient(): any {
  return getSupabaseClient();
}

export interface CommercialPackage {
  id: string;
  code: string;
  name: string;
  tagline: string;
  price_cop: number;
  max_guests: number;
  storage_quota_bytes: number;
  validity_days: number;
  included_modules: {
    invite?: boolean;
    guest?: boolean;
    memories?: boolean;
    play?: boolean;
    live?: boolean;
  };
  features: string[];
  is_active: boolean;
  sort_order: number;
}

export interface CommercialAddon {
  id: string;
  code: string;
  name: string;
  description: string;
  price_cop: number;
  addon_type: string;
  is_active: boolean;
}

export type CustomerStatus =
  | 'nuevo_contacto'
  | 'cotizado'
  | 'en_negociacion'
  | 'contratado'
  | 'en_preparacion'
  | 'entregado'
  | 'finalizado'
  | 'cancelado';

export interface CustomerRecord {
  id: string;
  owner_id: string;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  event_type: string;
  event_date_estimate: string | null;
  status: CustomerStatus;
  notes: string;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  owner_id: string;
  customer_id: string | null;
  quote_id: string | null;
  event_id: string | null;
  package_id: string;
  agreed_total_cop: number;
  paid_total_cop: number;
  balance_cop: number;
  manual_cost_cop: number;
  status: 'pending_deposit' | 'confirmed' | 'in_preparation' | 'delivered' | 'closed' | 'cancelled';
  notes: string;
  created_at: string;
  customers?: { full_name: string; phone: string } | null;
  commercial_packages?: { name: string; code: string } | null;
}

export function formatCop(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value);
}

// -----------------------------------------------------------------------------
// CATÁLOGO Y COTIZADOR PÚBLICO
// -----------------------------------------------------------------------------

export async function listCommercialPackages(includeInactive = false): Promise<CommercialPackage[]> {
  const db = dbClient();
  let query = db.from('commercial_packages').select('*').order('sort_order', { ascending: true });
  if (!includeInactive) {
    query = query.eq('is_active', true);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as CommercialPackage[];
}

export async function listCommercialAddons(): Promise<CommercialAddon[]> {
  const db = dbClient();
  const { data, error } = await db
    .from('commercial_addons')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as CommercialAddon[];
}

export async function createVerifiedQuote(params: {
  packageId: string;
  addonIds: string[];
  eventType: string;
  eventDate?: string | null;
  guestCount: number;
  contactName: string;
  contactPhone: string;
  discountCop?: number;
  customerId?: string | null;
}) {
  const supabase = getSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    await supabase.auth.signInAnonymously();
  }
  const db = dbClient();
  const { data, error } = await db.rpc('create_verified_quote', {
    p_package_id: params.packageId,
    p_addon_ids: params.addonIds,
    p_event_type: params.eventType,
    p_event_date: params.eventDate || null,
    p_guest_count: params.guestCount,
    p_contact_name: params.contactName,
    p_contact_phone: params.contactPhone,
    p_discount_cop: params.discountCop ?? 0,
    p_customer_id: params.customerId ?? null,
  });
  if (error) throw error;
  return data as {
    quote: { id: string; quote_code: string; total_cop: number };
    package_name: string;
    total_cop: number;
  };
}

// -----------------------------------------------------------------------------
// ADMINISTRACIÓN COMERCIAL: PAQUETES, CRM, PEDIDOS, PAGOS Y COSTOS
// -----------------------------------------------------------------------------

export async function updateCommercialPackage(
  packageId: string,
  patch: Partial<CommercialPackage>,
) {
  const db = dbClient();
  const { data, error } = await db
    .from('commercial_packages')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', packageId)
    .select('*')
    .single();
  if (error) throw error;
  return data as CommercialPackage;
}

export async function listCustomers(): Promise<CustomerRecord[]> {
  const db = dbClient();
  const { data, error } = await db
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CustomerRecord[];
}

export async function createCustomer(input: {
  owner_id: string;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  event_type: string;
  event_date_estimate?: string | null;
  notes?: string;
}) {
  const db = dbClient();
  const { data, error } = await db
    .from('customers')
    .insert({ ...input, event_date_estimate: input.event_date_estimate || null })
    .select('*')
    .single();
  if (error) throw error;
  return data as CustomerRecord;
}

export async function updateCustomerStatus(customerId: string, status: CustomerStatus) {
  const db = dbClient();
  const { error } = await db.from('customers').update({ status }).eq('id', customerId);
  if (error) throw error;
}

export async function listOrders(): Promise<OrderRecord[]> {
  const db = dbClient();
  const { data, error } = await db
    .from('orders')
    .select('*, customers(full_name, phone), commercial_packages(name, code)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as OrderRecord[];
}

export async function createOrder(input: {
  owner_id: string;
  customer_id: string | null;
  package_id: string;
  agreed_total_cop: number;
  manual_cost_cop?: number;
  notes?: string;
}) {
  const db = dbClient();
  const { data, error } = await db
    .from('orders')
    .insert({
      ...input,
      balance_cop: input.agreed_total_cop,
      paid_total_cop: 0,
      manual_cost_cop: input.manual_cost_cop ?? 0,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as OrderRecord;
}

export async function registerManualPayment(params: {
  orderId: string;
  amountCop: number;
  paymentMethod: 'transferencia' | 'nequi' | 'daviplata' | 'efectivo' | 'otro';
  referenceCode?: string;
  notes?: string;
}) {
  const db = dbClient();
  const { data, error } = await db.rpc('register_manual_payment', {
    p_order_id: params.orderId,
    p_amount_cop: params.amountCop,
    p_payment_method: params.paymentMethod,
    p_reference_code: params.referenceCode ?? '',
    p_notes: params.notes ?? '',
  });
  if (error) throw error;
  return data as OrderRecord;
}

export async function linkOrderAndActivateEvent(orderId: string, eventId: string, packageId: string) {
  const db = dbClient();
  const { error: upErr } = await db.from('orders').update({ event_id: eventId }).eq('id', orderId);
  if (upErr) throw upErr;

  const { data, error } = await db.rpc('activate_event_entitlements_from_package', {
    p_event_id: eventId,
    p_package_id: packageId,
  });
  if (error) throw error;
  return data;
}

export async function fetchStorageAndCostMetrics() {
  const db = dbClient();
  const [{ data: usageRows }, { data: eventsRows }, { data: ordersRows }] = await Promise.all([
    db.from('event_storage_usage').select('event_id, used_bytes, media_count'),
    db.from('events').select('id, title, status, slug'),
    db.from('orders').select('agreed_total_cop, paid_total_cop, manual_cost_cop, status'),
  ]);

  const usage = (usageRows ?? []) as Array<{ event_id: string; used_bytes: number; media_count: number }>;
  const events = (eventsRows ?? []) as Array<{ id: string; title: string; status: string; slug: string }>;
  const orders = (ordersRows ?? []) as Array<{
    agreed_total_cop: number;
    paid_total_cop: number;
    manual_cost_cop: number;
    status: string;
  }>;

  const totalUsedBytes = usage.reduce((acc, r) => acc + (r.used_bytes || 0), 0);
  const totalMediaCount = usage.reduce((acc, r) => acc + (r.media_count || 0), 0);
  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const recordedRevenue = activeOrders.reduce((acc, o) => acc + (o.paid_total_cop || 0), 0);
  const recordedCosts = activeOrders.reduce((acc, o) => acc + (o.manual_cost_cop || 0), 0);

  return {
    totalUsedBytes,
    totalMediaCount,
    activeEventsCount: events.filter((e) => e.status === 'published' || e.status === 'live').length,
    finishedEventsCount: events.filter((e) => e.status === 'archived').length,
    recordedRevenue,
    recordedCosts,
    estimatedGrossMargin: recordedRevenue - recordedCosts,
    perEventUsage: events.map((ev) => {
      const u = usage.find((row) => row.event_id === ev.id);
      return {
        ...ev,
        usedBytes: u?.used_bytes ?? 0,
        mediaCount: u?.media_count ?? 0,
      };
    }),
  };
}

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  KeyRound,
  MessageCircle,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { EventQrModal } from '@/features/events/components/EventQrModal';
import {
  createInvitationGroupWithMembers,
  deleteInvitationGroup,
  generateGroupToken,
  getEventDashboardStats,
  importValidatedGuestRows,
  listEnrichedGroups,
  revokeGroupToken,
  updateEventRsvpSettings,
  updateInvitationGroupAndMembers,
  correctSimpleGuestRsvp,
  type MemberInput,
} from '@/features/guests/api/guestsApi';
import { GroupFormModal } from '@/features/guests/components/GroupFormModal';
import { ImportGuestsModal } from '@/features/guests/components/ImportGuestsModal';
import { exportGuestsToFile, type GuestExportRow } from '@/features/guests/utils/excelCsv';
import { getTablesBoardData } from '@/features/tables/api/tablesApi';
import { getReceptionBoardData } from '@/features/checkin/api/checkinApi';
import { saveEventDraft } from '@/features/events/api/eventsApi';
import type { EventRecord } from '@/types/event.types';
import type { EnrichedInvitationGroup, ImportPreviewRow, RsvpOverallStatus } from '@/types/rsvp.types';
import { invitationConfigSchema, resolveInvitationConfig } from '@/types/template.types';
import { normalizeEventDate } from '@/lib/eventDate.mjs';

const STATUS_LABEL: Record<RsvpOverallStatus, { label: string; tone: 'slate' | 'emerald' | 'amber' | 'rose' }> = {
  pending: { label: 'Pendiente', tone: 'slate' },
  confirmed: { label: 'Confirmado', tone: 'emerald' },
  partial: { label: 'Parcial', tone: 'amber' },
  declined: { label: 'No Asiste', tone: 'rose' },
};

export function GuestsManagerTab({ event }: { event: EventRecord }) {
  const queryClient = useQueryClient();
  const savedRsvpMode = (event.draft_config?.guestRsvp as { mode?: string } | undefined)?.mode === 'simple' ? 'simple' : 'advanced';
  const [rsvpMode, setRsvpMode] = useState<'simple' | 'advanced'>(savedRsvpMode);

  useEffect(() => setRsvpMode(savedRsvpMode), [event.id, event.updated_at, savedRsvpMode]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RsvpOverallStatus>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'quota'>('recent');

  const [showGroupModal, setShowGroupModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<EnrichedInvitationGroup | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [qrGroup, setQrGroup] = useState<{ title: string; url: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [deadlineInput, setDeadlineInput] = useState(
    event.rsvp_deadline ? event.rsvp_deadline.slice(0, 16) : '',
  );
  const [welcomeNoteInput, setWelcomeNoteInput] = useState(event.table_welcome_note ?? '');

  const groupsQuery = useQuery({
    queryKey: ['guests', 'groups', event.id],
    queryFn: () => listEnrichedGroups(event.id),
    refetchInterval: 25_000,
  });

  const statsQuery = useQuery({
    queryKey: ['guests', 'stats', event.id],
    queryFn: () => getEventDashboardStats(event.id),
    refetchInterval: 25_000,
  });

  async function refreshAll() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['guests', 'groups', event.id] }),
      queryClient.invalidateQueries({ queryKey: ['guests', 'stats', event.id] }),
      queryClient.invalidateQueries({ queryKey: ['tables', event.id] }),
      queryClient.invalidateQueries({ queryKey: ['checkin', event.id] }),
      queryClient.invalidateQueries({ queryKey: ['events', 'detail', event.id] }),
    ]);
  }

  const saveGroupMutation = useMutation({
    mutationFn: async ({
      groupValues,
      members,
    }: {
      groupValues: {
        group_name: string;
        group_type: 'individual' | 'family' | 'vip' | 'group';
        category_label: string;
        authorized_quota: number;
        contact_phone: string;
        contact_email: string;
        notes: string;
        is_test_data: boolean;
      };
      members: MemberInput[];
    }) => {
      if (editingGroup) {
        await updateInvitationGroupAndMembers(event.id, editingGroup.id, groupValues, members);
      } else {
        await createInvitationGroupWithMembers(event.id, groupValues, members);
      }
    },
    onSuccess: async () => {
      await refreshAll();
      setShowGroupModal(false);
      setEditingGroup(null);
      setFeedback('Invitación guardada y enlace seguro actualizado.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (groupId: string) => deleteInvitationGroup(event.id, groupId),
    onSuccess: async () => {
      await refreshAll();
      setFeedback('Invitación eliminada correctamente.');
    },
  });

  const regenTokenMutation = useMutation({
    mutationFn: (groupId: string) => generateGroupToken(event.id, groupId),
    onSuccess: async () => {
      await refreshAll();
      setFeedback('Enlace personalizado regenerado. El token anterior quedó revocado.');
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (groupId: string) => revokeGroupToken(event.id, groupId),
    onSuccess: async () => {
      await refreshAll();
      setFeedback('Enlace revocado. El invitado ya no podrá usar ese link.');
    },
  });

  const importMutation = useMutation({
    mutationFn: ({ rows, markAsTest }: { rows: ImportPreviewRow[]; markAsTest: boolean }) =>
      importValidatedGuestRows(event.id, rows, markAsTest),
    onSuccess: async (res) => {
      await refreshAll();
      setShowImportModal(false);
      setFeedback(
        `Importación completada: ${res.importedCount} grupos creados, ${res.skippedCount} duplicados omitidos.`,
      );
    },
  });

  const settingsMutation = useMutation({
    mutationFn: () => updateEventRsvpSettings(event.id, deadlineInput || null, welcomeNoteInput),
    onSuccess: async () => {
      await refreshAll();
      setFeedback('Fecha límite e indicaciones de mesa guardadas en Supabase.');
    },
  });

  const correctRsvpMutation = useMutation({
    mutationFn: ({ groupId, decision }: { groupId: string; decision: 'confirmed' | 'declined' }) =>
      correctSimpleGuestRsvp(event.id, groupId, decision),
    onSuccess: async () => { await refreshAll(); setFeedback('Corrección RSVP guardada.'); },
    onError: (error) => setFeedback(error instanceof Error ? error.message : 'No se pudo corregir la respuesta.'),
  });

  const saveRsvpModeMutation = useMutation({
    mutationFn: async () => {
      const base = resolveInvitationConfig(event, event.draft_config);
      const config = invitationConfigSchema.parse({
        ...base,
        eventDate: base.eventDate ?? normalizeEventDate(event.event_date),
        guestRsvp: { ...base.guestRsvp, mode: rsvpMode },
      });
      return saveEventDraft(event.id, config, {
        slug: event.slug,
        enabled_modules: event.enabled_modules,
      }, true);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events', 'detail', event.id] });
      setFeedback('Modalidad guardada en el borrador. Publícala desde Studio para aplicarla a la invitación y Mi celebración. Los invitados existentes se conservaron.');
    },
    onError: (error) => setFeedback(error instanceof Error ? error.message : 'No se pudo guardar la modalidad RSVP.'),
  });

  const groups = groupsQuery.data ?? [];
  const stats = statsQuery.data;
  const rsvpConfig = event.draft_config?.guestRsvp as { mode?: string; plannedCapacity?: number | null } | undefined;
  const isSimpleRsvp = rsvpMode === 'simple';

  const existingNormalizedNames = new Set<string>();
  groups.forEach((gr) =>
    gr.guests.forEach((g) => existingNormalizedNames.add(g.normalized_name)),
  );

  const filtered = groups
    .filter((gr) => {
      const st = gr.rsvp?.overall_status ?? 'pending';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        gr.group_name.toLowerCase().includes(q) ||
        gr.category_label.toLowerCase().includes(q) ||
        gr.guests.some((m) => m.full_name.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.group_name.localeCompare(b.group_name);
      if (sortBy === 'quota') return b.authorized_quota - a.authorized_quota;
      return b.created_at.localeCompare(a.created_at);
    });

  function buildPersonalizedLink(group: EnrichedInvitationGroup): string | null {
    if (!group.activeToken) return null;
    return `${window.location.origin}/e/${event.slug}?t=${group.activeToken.token_value}`;
  }

  async function handleCopyLink(group: EnrichedInvitationGroup) {
    const link = buildPersonalizedLink(group);
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopiedId(group.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  }

  function buildWhatsappShareUrl(group: EnrichedInvitationGroup): string {
    const link = buildPersonalizedLink(group) ?? `${window.location.origin}/e/${event.slug}`;
    const msg = `¡Hola ${group.group_name}! Tienes ${group.authorized_quota} cupo(s) reservados para ${event.title}. Confirma tu asistencia y consulta tu mesa aquí: ${link}`;
    const phoneDigits = group.contact_phone.replace(/\D/g, '');
    return phoneDigits
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  async function handleExport(format: 'csv' | 'xlsx') {
    const [tablesData, receptionData] = await Promise.all([
      getTablesBoardData(event.id),
      getReceptionBoardData(event.id),
    ]);

    const tableByGuestId = new Map<string, string>();
    tablesData.tables.forEach((t) =>
      t.assignments.forEach((a) =>
        tableByGuestId.set(a.guest.id, `Mesa #${t.table_number} - ${t.table_name}`),
      ),
    );
    const checkInByGuestId = new Map<string, string>();
    receptionData.guests.forEach((g) => {
      checkInByGuestId.set(g.id, g.checkIn?.status === 'checked_in' ? 'Ingresó' : 'Pendiente');
    });

    const rows: GuestExportRow[] = [];
    groups.forEach((gr) => {
      const link = buildPersonalizedLink(gr) ?? 'Revocado';
      if (gr.guests.length === 0) {
        rows.push({
          Grupo: gr.group_name,
          Tipo: gr.group_type,
          Categoria: gr.category_label,
          Cupos_Autorizados: gr.authorized_quota,
          Invitado: '(Sin miembros)',
          Rol: '-',
          Menor_Edad: 'No',
          Estado_Asistencia: gr.rsvp?.overall_status ?? 'pending',
          Restricciones_Alimentarias: '',
          Telefono: gr.contact_phone,
          Correo: gr.contact_email,
          Mesa_Asignada: 'Sin mesa',
          CheckIn: '-',
          Enlace_Personalizado: link,
        });
      } else {
        gr.guests.forEach((m) => {
          rows.push({
            Grupo: gr.group_name,
            Tipo: gr.group_type,
            Categoria: gr.category_label,
            Cupos_Autorizados: gr.authorized_quota,
            Invitado: m.full_name,
            Rol: m.role_in_group,
            Menor_Edad: m.is_minor ? 'Sí' : 'No',
            Estado_Asistencia: m.attendance_status,
            Restricciones_Alimentarias: m.dietary_notes || gr.rsvp?.dietary_summary || '',
            Telefono: m.phone || gr.contact_phone,
            Correo: m.email || gr.contact_email,
            Mesa_Asignada: tableByGuestId.get(m.id) ?? 'Sin mesa',
            CheckIn: checkInByGuestId.get(m.id) ?? 'Pendiente',
            Enlace_Personalizado: link,
          });
        });
      }
    });

    exportGuestsToFile(rows, `invitados-${event.slug}`, format);
  }

  return (
    <>
      <Card className="flex flex-col gap-3 border-emeraldDeep/15 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-emeraldDeep">Aurevia Guest</h2>
          <p className="mt-1 text-xs text-graphite-muted">Elige cómo recibir respuestas. Cambiar la modalidad conserva todos los invitados y confirmaciones.</p>
          <p className="mt-1 text-[11px] text-graphite-muted">Borrador: <strong>{savedRsvpMode === 'simple' ? 'Confirmación sencilla' : 'Gestión avanzada'}</strong> · Publicado: <strong>{!event.published_config ? 'Sin publicar' : (event.published_config.guestRsvp as { mode?: string } | undefined)?.mode === 'simple' ? 'Confirmación sencilla' : 'Gestión avanzada'}</strong></p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Modalidad de Aurevia Guest" value={rsvpMode} onChange={(e) => setRsvpMode(e.target.value as 'simple' | 'advanced')} className="min-h-11 rounded-xl border border-champagne/50 bg-white px-3 text-sm font-semibold text-emeraldDeep">
            <option value="simple">Confirmación sencilla</option>
            <option value="advanced">Gestión avanzada</option>
          </select>
          {rsvpMode !== savedRsvpMode && <Button variant="primary" isLoading={saveRsvpModeMutation.isPending} onClick={() => saveRsvpModeMutation.mutate()}>Guardar modalidad</Button>}
        </div>
      </Card>
      {event.published_config && savedRsvpMode !== ((event.published_config.guestRsvp as { mode?: string } | undefined)?.mode === 'simple' ? 'simple' : 'advanced') && <p className="-mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">El borrador y la invitación publicada tienen modalidades distintas. Guarda y usa Publicar en Studio para sincronizarlas.</p>}
      {isSimpleRsvp && (() => {
        const simpleFilter = statusFilter === 'confirmed' || statusFilter === 'declined' ? statusFilter : 'all';
        const simpleGroups = groups.filter((group) => group.category_label === 'RSVP web');
        const responses = simpleGroups.filter((group) => group.rsvp && group.guests.length > 0)
          .filter((group) => simpleFilter === 'all' || group.rsvp?.overall_status === simpleFilter)
          .filter((group) => {
            const term = search.trim().toLocaleLowerCase('es-CO');
            return !term || group.group_name.toLocaleLowerCase('es-CO').includes(term) || group.guests.some((guest) => guest.full_name.toLocaleLowerCase('es-CO').includes(term));
          })
          .sort((a, b) => (b.rsvp?.submitted_at ?? '').localeCompare(a.rsvp?.submitted_at ?? ''));
        const confirmed = simpleGroups.reduce((sum, group) => sum + (group.rsvp?.confirmed_count ?? 0), 0);
        const declined = simpleGroups.reduce((sum, group) => sum + group.guests.filter((guest) => guest.attendance_status === 'declined').length, 0);
        return <section className="space-y-4" aria-label="Confirmaciones recibidas">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Asistirán', confirmed], ['No asistirán', declined], ['Respuestas', simpleGroups.filter((group) => group.rsvp).length], ['Cupo previsto', rsvpConfig?.plannedCapacity ?? 'Sin definir']].map(([label, value]) => <Card key={String(label)} className="p-4"><p className="text-xs text-graphite-muted">{label}</p><p className="mt-1 font-display text-2xl font-bold text-emeraldDeep">{value}</p></Card>)}
          </div>
          <Card className="space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h3 className="font-semibold text-emeraldDeep">Respuestas de invitados</h3><p className="text-xs text-graphite-muted">Lista privada; se actualiza automáticamente cada 25 segundos.</p></div>
              <div className="flex flex-wrap gap-2">
                <input aria-label="Buscar respuesta" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar nombre…" className="rounded-full border border-champagne/40 px-3 py-2 text-sm" />
                <select aria-label="Filtrar respuestas" value={simpleFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | RsvpOverallStatus)} className="rounded-full border border-champagne/40 px-3 py-2 text-sm"><option value="all">Todos</option><option value="confirmed">Sí asistirán</option><option value="declined">No asistirán</option></select>
              </div>
            </div>
            {groupsQuery.isLoading ? <p className="text-sm">Consultando respuestas…</p> : responses.length === 0 ? <p className="rounded-xl border border-dashed border-champagne/40 p-5 text-center text-sm text-graphite-muted">Todavía no hay confirmaciones.</p> : <div className="divide-y divide-champagne/25">{responses.map((group) => <article key={group.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="flex items-center gap-2 text-sm font-semibold text-emeraldDeep"><CheckCircle2 size={15} />{group.guests.find((guest) => guest.role_in_group === 'primary')?.full_name ?? group.group_name}</p><p className="mt-1 text-xs text-graphite-muted">{group.guests.filter((guest) => guest.role_in_group === 'companion').map((guest) => guest.full_name).join(', ') || 'Sin acompañantes'} · {group.rsvp?.submitted_at ? new Date(group.rsvp.submitted_at).toLocaleString('es-CO') : 'Fecha no disponible'}</p></div>
              <select aria-label={`Corregir respuesta de ${group.group_name}`} value={group.rsvp?.overall_status === 'declined' ? 'declined' : 'confirmed'} disabled={correctRsvpMutation.isPending} onChange={(e) => correctRsvpMutation.mutate({ groupId: group.id, decision: e.target.value as 'confirmed' | 'declined' })} className="rounded-full border border-champagne/40 px-3 py-2 text-xs"><option value="confirmed">Sí asistiré</option><option value="declined">No podré asistir</option></select>
            </article>)}</div>}
            {feedback && <p role="status" className="text-xs text-emerald-800">{feedback}</p>}
          </Card>
        </section>;
      })()}
      <details open={!isSimpleRsvp} className="rounded-2xl border border-champagne/30 bg-white p-4">
        <summary className="cursor-pointer select-none text-sm font-semibold text-emeraldDeep">{isSimpleRsvp ? 'Gestión avanzada: invitaciones, importación, cupos y mesas' : 'Gestión de invitaciones y RSVP'}</summary>
        <div className="mt-5 space-y-6">
      {/* Estadísticas reales del evento */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          <Card className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-graphite-muted">
              Invitaciones / Grupos
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-emeraldDeep">
              {stats.totalInvitations}
            </p>
            <p className="text-[10px] text-graphite-muted">
              {stats.confirmedInvitations} conf · {stats.partialInvitations} parc · {stats.pendingInvitations} pend
            </p>
          </Card>

          <Card className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-graphite-muted">
              Cupos Autorizados
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-emeraldDeep">
              {stats.totalAuthorizedQuota}
            </p>
            <p className="text-[10px] text-champagne-dark">
              {stats.availableQuota} disponibles
            </p>
          </Card>

          <Card className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-graphite-muted">
              Personas Registradas
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-emeraldDeep">
              {stats.totalRegisteredGuests}
            </p>
            <p className="text-[10px] text-emerald-700">
              {stats.confirmedPeople} confirmadas · {stats.declinedPeople} no asisten
            </p>
          </Card>

          <Card className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-graphite-muted">
              Mesas &amp; Ubicación
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-emeraldDeep">
              {stats.fullTables}/{stats.totalTables}
            </p>
            <p className="text-[10px] text-amber-800">
              {stats.unassignedConfirmedGuests} confirmados sin mesa
            </p>
          </Card>

          <Card className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-graphite-muted">
              Check-in Efectivo
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-emeraldDeep">
              {stats.checkedInPeople}
            </p>
            <p className="text-[10px] text-graphite-muted">Ingresos registrados</p>
          </Card>
        </div>
      )}

      {/* Configuración de fecha límite e indicaciones */}
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <Input
              label="Fecha Límite de Confirmación RSVP"
              type="datetime-local"
              value={deadlineInput}
              onChange={(e) => setDeadlineInput(e.target.value)}
            />
          </div>
          <div className="sm:col-span-6">
            <Input
              label="Indicaciones del Buscador de Mesas"
              value={welcomeNoteInput}
              onChange={(e) => setWelcomeNoteInput(e.target.value)}
              placeholder="Ej. Al llegar al salón, busca a la anfitriona en la puerta norte."
            />
          </div>
          <div className="sm:col-span-2">
            <Button
              variant="primary"
              className="w-full"
              isLoading={settingsMutation.isPending}
              onClick={() => settingsMutation.mutate()}
            >
              Guardar
            </Button>
          </div>
        </div>
      </Card>

      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {feedback}
        </div>
      )}

      {/* Barra de acciones */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="champagne"
            size="sm"
            onClick={() => {
              setEditingGroup(null);
              setShowGroupModal(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva Invitación
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowImportModal(true)}>
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Importar CSV / XLSX
          </Button>
          <Button variant="outline" size="sm" onClick={() => void handleExport('csv')}>
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => void handleExport('xlsx')}>
            <Download className="h-3.5 w-3.5" />
            Exportar XLSX
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-graphite-light" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar invitado o grupo..."
              className="rounded-full border border-champagne/40 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-champagne focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | RsvpOverallStatus)}
            className="rounded-full border border-champagne/40 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <option value="all">Todos los estados</option>
            <option value="confirmed">Confirmados</option>
            <option value="partial">Parciales</option>
            <option value="pending">Pendientes</option>
            <option value="declined">No asisten</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'name' | 'quota')}
            className="rounded-full border border-champagne/40 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <option value="recent">Más recientes</option>
            <option value="name">Por nombre</option>
            <option value="quota">Mayor cupo</option>
          </select>
        </div>
      </div>

      {/* Lista de grupos / invitaciones */}
      {groupsQuery.isLoading ? (
        <Card className="p-8 text-center text-xs text-graphite-muted">Cargando invitados...</Card>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="font-serif text-2xl font-bold text-emeraldDeep">Sin invitaciones en este filtro</p>
          <p className="mt-1 text-xs text-graphite-muted">
            Crea una invitación manual o importa tu lista desde CSV o Excel (.xlsx).
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((gr) => {
            const st = STATUS_LABEL[gr.rsvp?.overall_status ?? 'pending'];
            const link = buildPersonalizedLink(gr);
            return (
              <Card key={gr.id} className="p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-bold text-emeraldDeep">
                        {gr.group_name}
                      </h3>
                      <Badge tone={st.tone}>{st.label}</Badge>
                      <Badge tone="champagne">{gr.category_label}</Badge>
                      <Badge tone="slate">
                        {gr.rsvp?.confirmed_count ?? 0}/{gr.authorized_quota} cupos
                      </Badge>
                      {gr.is_test_data && <Badge tone="amber">TEST</Badge>}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {gr.guests.map((m) => (
                        <span
                          key={m.id}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] ${
                            m.attendance_status === 'confirmed'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                              : m.attendance_status === 'declined'
                                ? 'border-rose-200 bg-rose-50 text-rose-800 line-through'
                                : 'border-champagne/30 bg-ivory-soft text-graphite'
                          }`}
                        >
                          {m.full_name}
                          {m.role_in_group === 'primary' && ' ★'}
                          {m.is_minor && ' (Menor)'}
                        </span>
                      ))}
                    </div>

                    {gr.rsvp?.dietary_summary && (
                      <p className="mt-1.5 text-[11px] text-amber-900">
                        Restricciones: {gr.rsvp.dietary_summary}
                      </p>
                    )}
                  </div>

                  {/* Acciones de enlace, QR y edición */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {link ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleCopyLink(gr)}
                        >
                          {copiedId === gr.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedId === gr.id ? 'Copiado' : 'Copiar Link'}
                        </Button>

                        <a
                          href={buildWhatsappShareUrl(gr)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="outline" size="sm" type="button">
                            <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                            WhatsApp
                          </Button>
                        </a>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setQrGroup({
                              title: gr.group_name,
                              url: link,
                            })
                          }
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          QR
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => regenTokenMutation.mutate(gr.id)}
                          title="Regenerar token (revoca el anterior)"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => revokeMutation.mutate(gr.id)}
                          className="text-amber-800 hover:bg-amber-50"
                          title="Revocar enlace"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="champagne"
                        size="sm"
                        onClick={() => regenTokenMutation.mutate(gr.id)}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Generar Enlace
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingGroup(gr);
                        setShowGroupModal(true);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (window.confirm(`¿Eliminar "${gr.group_name}"?`)) {
                          deleteMutation.mutate(gr.id);
                        }
                      }}
                      className="text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {showGroupModal && (
        <GroupFormModal
          initialGroup={editingGroup}
          isSubmitting={saveGroupMutation.isPending}
          onClose={() => {
            setShowGroupModal(false);
            setEditingGroup(null);
          }}
          onSave={async (groupValues, members) => {
            await saveGroupMutation.mutateAsync({ groupValues, members });
          }}
        />
      )}

      {showImportModal && (
        <ImportGuestsModal
          existingNormalizedNames={existingNormalizedNames}
          isImporting={importMutation.isPending}
          onClose={() => setShowImportModal(false)}
          onConfirmImport={async (rows, markAsTest) => {
            await importMutation.mutateAsync({ rows, markAsTest });
          }}
        />
      )}

      {qrGroup && (
        <EventQrModal
          title={qrGroup.title}
          subtitle={event.title}
          slug={event.slug}
          customUrl={qrGroup.url}
          onClose={() => setQrGroup(null)}
        />
      )}
        </div>
      </details>
    </>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Eye,
  HardDrive,
  Settings,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { getEventById } from '@/features/events/api/eventsApi';
import {
  cleanupIncompleteUploads,
  getAdminMemoriesDashboard,
  moderateMediaBatch,
  removeOrphanStoragePaths,
  updateEventMediaSettings,
} from '@/features/memories/api/memoriesApi';
import { formatBytes } from '@/features/memories/utils/mediaProcessor';
import { mediaSettingsSchema, type MediaWithUrls, type ModerationStatus } from '@/types/memories.types';

export function AdminMediaModerationPage() {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const queryClient = useQueryClient();

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const dashQuery = useQuery({
    queryKey: ['admin-memories', eventId],
    queryFn: () => getAdminMemoriesDashboard(eventId),
    enabled: Boolean(eventId),
  });

  const [statusTab, setStatusTab] = useState<'all' | ModerationStatus | 'featured'>('pending');
  const [tableFilter, setTableFilter] = useState('');
  const [participantFilter, setParticipantFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewItem, setPreviewItem] = useState<MediaWithUrls | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [orphans, setOrphans] = useState<Array<{ path: string; size_bytes: number }>>([]);

  // Settings local form state
  const [galleryEnabled, setGalleryEnabled] = useState(true);
  const [guestbookEnabled, setGuestbookEnabled] = useState(true);
  const [moderationRequired, setModerationRequired] = useState(true);
  const [allowDownloads, setAllowDownloads] = useState(true);
  const [allowTableFilter, setAllowTableFilter] = useState(true);
  const [qrMode, setQrMode] = useState<'general' | 'by_table'>('general');
  const [maxPhotos, setMaxPhotos] = useState(15);
  const [quotaMb, setQuotaMb] = useState(250);
  const [maxRes, setMaxRes] = useState(1920);
  const [retentionDays, setRetentionDays] = useState(180);
  const [openAt, setOpenAt] = useState('');
  const [closeAt, setCloseAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [headline, setHeadline] = useState('');
  const [subtext, setSubtext] = useState('');
  const [privacyNotice, setPrivacyNotice] = useState('');

  useEffect(() => {
    const s = dashQuery.data?.settings;
    if (!s) return;
    setGalleryEnabled(s.gallery_enabled);
    setGuestbookEnabled(s.guestbook_enabled);
    setModerationRequired(s.moderation_required);
    setAllowDownloads(s.allow_guest_downloads);
    setAllowTableFilter(s.allow_table_filter);
    setQrMode(s.qr_mode);
    setMaxPhotos(s.max_photos_per_participant);
    setQuotaMb(Math.round(s.storage_quota_bytes / (1024 * 1024)));
    setMaxRes(s.max_resolution_px);
    setRetentionDays(s.retention_days);
    setOpenAt(s.memories_open_at ? s.memories_open_at.slice(0, 16) : '');
    setCloseAt(s.memories_close_at ? s.memories_close_at.slice(0, 16) : '');
    setExpiresAt(s.album_expires_at ? s.album_expires_at.slice(0, 16) : '');
    setHeadline(s.welcome_headline);
    setSubtext(s.welcome_subtext);
    setPrivacyNotice(s.privacy_notice);
  }, [dashQuery.data?.settings]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-memories', eventId] });
  };

  const moderateMutation = useMutation({
    mutationFn: (vars: {
      ids: string[];
      action:
        | 'approve'
        | 'reject'
        | 'hide'
        | 'feature'
        | 'unfeature'
        | 'allow_screen'
        | 'disallow_screen'
        | 'delete';
    }) => moderateMediaBatch(eventId, vars.ids, vars.action),
    onSuccess: async (res, vars) => {
      setSelectedIds([]);
      setBanner({
        tone: 'ok',
        text: `Acción "${vars.action}" aplicada sobre ${res.affected} fotografía(s).`,
      });
      await invalidate();
    },
    onError: (err: unknown) => {
      setBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Error al moderar fotografías.',
      });
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const parsed = mediaSettingsSchema.safeParse({
        gallery_enabled: galleryEnabled,
        guestbook_enabled: guestbookEnabled,
        memories_open_at: openAt ? new Date(openAt).toISOString() : null,
        memories_close_at: closeAt ? new Date(closeAt).toISOString() : null,
        album_expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        max_photos_per_participant: maxPhotos,
        storage_quota_mb: quotaMb,
        max_resolution_px: maxRes,
        moderation_required: moderationRequired,
        allow_guest_downloads: allowDownloads,
        allow_table_filter: allowTableFilter,
        qr_mode: qrMode,
        welcome_headline: headline,
        welcome_subtext: subtext,
        privacy_notice: privacyNotice,
        retention_days: retentionDays,
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? 'Configuración inválida.');
      }
      const { storage_quota_mb, ...rest } = parsed.data;
      await updateEventMediaSettings(eventId, {
        ...rest,
        storage_quota_bytes: Math.round(storage_quota_mb * 1024 * 1024),
      });
    },
    onSuccess: async () => {
      setBanner({ tone: 'ok', text: 'Configuración de Aurevia Social guardada.' });
      setShowSettings(false);
      await invalidate();
    },
    onError: (err: unknown) => {
      setBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'No se pudo guardar la configuración.',
      });
    },
  });

  const cleanupMutation = useMutation({
    mutationFn: () => cleanupIncompleteUploads(eventId),
    onSuccess: async (res) => {
      setOrphans(res.orphan_objects);
      setBanner({
        tone: 'ok',
        text: `Limpieza completada: ${res.expired_uploads_marked} cargas expiradas marcadas y ${res.orphan_objects.length} archivo(s) huérfano(s) detectados.`,
      });
      await invalidate();
    },
    onError: (err: unknown) => {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : 'Error en limpieza.' });
    },
  });

  const mediaList = dashQuery.data?.media ?? [];
  const filteredMedia = useMemo(() => {
    const q = participantFilter.trim().toLowerCase();
    return mediaList.filter((m) => {
      if (statusTab === 'featured' && !m.is_featured) return false;
      if (statusTab !== 'all' && statusTab !== 'featured' && m.moderation_status !== statusTab) {
        return false;
      }
      if (tableFilter && m.table_id !== tableFilter) return false;
      if (dateFilter && !m.created_at.startsWith(dateFilter)) return false;
      if (q && !`${m.participant_name} ${m.caption}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mediaList, statusTab, tableFilter, dateFilter, participantFilter]);

  const usage = dashQuery.data?.usage;
  const settings = dashQuery.data?.settings;
  const usagePct =
    usage && settings && settings.storage_quota_bytes > 0
      ? Math.min(100, Math.round((usage.used_bytes / settings.storage_quota_bytes) * 100))
      : 0;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-emeraldDeep">
            {eventQuery.data ? `Moderación Memories · ${eventQuery.data.title}` : 'Moderación Memories'}
          </h1>
          <p className="text-xs text-graphite-muted">
            Control de fotografías colaborativas, cuotas de almacenamiento y configuración comercial
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/admin/events/${eventId}`}
            className="rounded-full border border-graphite/15 bg-white px-4 py-2 text-xs font-semibold text-graphite hover:bg-ivory-soft"
          >
            ← Director
          </Link>
          <Link
            to={`/admin/events/${eventId}/messages`}
            className="rounded-full border border-champagne/40 bg-white px-4 py-2 text-xs font-semibold text-emeraldDeep hover:bg-ivory-soft"
          >
            Dedicatorias
          </Link>
          <Link
            to={`/admin/events/${eventId}/album`}
            className="rounded-full border border-champagne/40 bg-white px-4 py-2 text-xs font-semibold text-emeraldDeep hover:bg-ivory-soft"
          >
            Álbum Privado
          </Link>
          <Link
            to={`/admin/events/${eventId}/printables`}
            className="rounded-full bg-champagne px-4 py-2 text-xs font-semibold text-white hover:bg-champagne-dark"
          >
            Estudio de material gráfico
          </Link>
        </div>
      </div>
      {dashQuery.isLoading ? (
        <div className="rounded-3xl bg-white p-8 text-center text-sm text-graphite/60">
          Cargando panel de moderación...
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPIs + Almacenamiento */}
          <div className="grid gap-3 sm:grid-cols-5">
            <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
              <p className="text-[11px] uppercase tracking-wider text-graphite/55">Pendientes</p>
              <p className="mt-1 font-serif text-2xl text-amber-700">{usage?.pending_count ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
              <p className="text-[11px] uppercase tracking-wider text-graphite/55">Aprobadas</p>
              <p className="mt-1 font-serif text-2xl text-emerald-700">{usage?.approved_count ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
              <p className="text-[11px] uppercase tracking-wider text-graphite/55">Rechazadas</p>
              <p className="mt-1 font-serif text-2xl text-red-700">{usage?.rejected_count ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm sm:col-span-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emeraldDeep">
                  <HardDrive className="h-3.5 w-3.5" />
                  Almacenamiento usado ({usagePct}%)
                </span>
                <span className="text-graphite/70">
                  {formatBytes(usage?.used_bytes ?? 0)} / {formatBytes(settings?.storage_quota_bytes ?? 0)}
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-ivory-muted">
                <div
                  className={`h-full transition-all ${usagePct > 85 ? 'bg-amber-600' : 'bg-emeraldDeep'}`}
                  style={{ width: `${usagePct}%` }}
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowSettings((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-graphite/15 px-3 py-1 text-[11px] font-semibold text-emeraldDeep hover:bg-ivory-soft"
                >
                  <Settings className="h-3 w-3" />
                  Configuración comercial
                </button>
                <button
                  type="button"
                  disabled={cleanupMutation.isPending}
                  onClick={() => cleanupMutation.mutate()}
                  className="inline-flex items-center gap-1 rounded-full border border-graphite/15 px-3 py-1 text-[11px] font-semibold text-graphite/75 hover:bg-ivory-soft"
                >
                  <Wrench className="h-3 w-3" />
                  Limpiar huérfanos
                </button>
              </div>
            </div>
          </div>

          {banner && (
            <div
              className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
                banner.tone === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {banner.text}
            </div>
          )}

          {orphans.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">
                  Se detectaron {orphans.length} archivo(s) huérfano(s) en Storage:
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    await removeOrphanStoragePaths(orphans.map((o) => o.path));
                    setOrphans([]);
                    setBanner({ tone: 'ok', text: 'Archivos huérfanos eliminados de Storage.' });
                  }}
                  className="rounded-full bg-amber-700 px-3 py-1 text-[11px] font-semibold text-white"
                >
                  Eliminar huérfanos
                </button>
              </div>
            </div>
          )}

          {/* Panel de configuración comercial */}
          {showSettings && (
            <div className="space-y-4 rounded-3xl border border-champagne/40 bg-white p-6 shadow-sm">
              <h3 className="font-serif text-xl text-emeraldDeep">
                Configuración Comercial y Privacidad de Memories
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={galleryEnabled}
                    onChange={(e) => setGalleryEnabled(e.target.checked)}
                    className="accent-emeraldDeep"
                  />
                  Galería habilitada
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={guestbookEnabled}
                    onChange={(e) => setGuestbookEnabled(e.target.checked)}
                    className="accent-emeraldDeep"
                  />
                  Libro de dedicatorias habilitado
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={moderationRequired}
                    onChange={(e) => setModerationRequired(e.target.checked)}
                    className="accent-emeraldDeep"
                  />
                  Moderación obligatoria antes de publicar
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={allowDownloads}
                    onChange={(e) => setAllowDownloads(e.target.checked)}
                    className="accent-emeraldDeep"
                  />
                  Permitir descarga a invitados
                </label>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={allowTableFilter}
                    onChange={(e) => setAllowTableFilter(e.target.checked)}
                    className="accent-emeraldDeep"
                  />
                  Permitir filtro por mesa
                </label>
                <div>
                  <label className="block text-[11px] text-graphite/70">Modo QR por defecto</label>
                  <select
                    value={qrMode}
                    onChange={(e) => setQrMode(e.target.value as 'general' | 'by_table')}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-2.5 py-1.5 text-xs"
                  >
                    <option value="general">QR General del Evento</option>
                    <option value="by_table">QR Identificado por Mesa</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] text-graphite/70">Máx. fotos/participante</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={maxPhotos}
                    onChange={(e) => setMaxPhotos(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-graphite/70">Cuota Storage (MB)</label>
                  <input
                    type="number"
                    min={5}
                    max={10240}
                    value={quotaMb}
                    onChange={(e) => setQuotaMb(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-graphite/70">Resolución máx. (px)</label>
                  <input
                    type="number"
                    min={800}
                    max={4096}
                    value={maxRes}
                    onChange={(e) => setMaxRes(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-graphite/70">Retención (días)</label>
                  <input
                    type="number"
                    min={7}
                    max={3650}
                    value={retentionDays}
                    onChange={(e) => setRetentionDays(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] text-graphite/70">Apertura (opcional)</label>
                  <input
                    type="datetime-local"
                    value={openAt}
                    onChange={(e) => setOpenAt(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-graphite/70">Cierre cargas (opcional)</label>
                  <input
                    type="datetime-local"
                    value={closeAt}
                    onChange={(e) => setCloseAt(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-graphite/70">Vigencia álbum (opcional)</label>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] text-graphite/70">Título portal</label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-graphite/70">Subtítulo portal</label>
                  <input
                    type="text"
                    value={subtext}
                    onChange={(e) => setSubtext(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-graphite/70">Aviso de privacidad</label>
                <input
                  type="text"
                  value={privacyNotice}
                  onChange={(e) => setPrivacyNotice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="rounded-full border border-graphite/15 px-4 py-2 text-xs font-medium"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  disabled={saveSettingsMutation.isPending}
                  onClick={() => saveSettingsMutation.mutate()}
                  className="rounded-full bg-emeraldDeep px-5 py-2 text-xs font-semibold text-white"
                >
                  Guardar configuración
                </button>
              </div>
            </div>
          )}

          {/* Barra de filtros y acciones por lotes */}
          <div className="space-y-3 rounded-3xl border border-graphite/10 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'pending', label: 'Pendientes' },
                    { id: 'approved', label: 'Aprobadas' },
                    { id: 'hidden', label: 'Ocultas' },
                    { id: 'rejected', label: 'Rechazadas' },
                    { id: 'featured', label: 'Destacadas' },
                    { id: 'all', label: 'Todas' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setStatusTab(t.id);
                      setSelectedIds([]);
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      statusTab === t.id
                        ? 'bg-emeraldDeep text-white'
                        : 'bg-ivory-soft text-graphite/70 hover:text-emeraldDeep'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  value={participantFilter}
                  onChange={(e) => setParticipantFilter(e.target.value)}
                  placeholder="Participante o nota..."
                  className="rounded-xl border border-graphite/15 px-3 py-1.5 text-xs"
                />
                <select
                  value={tableFilter}
                  onChange={(e) => setTableFilter(e.target.value)}
                  className="rounded-xl border border-graphite/15 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">Todas las mesas</option>
                  {(dashQuery.data?.tables ?? []).map((t) => (
                    <option key={t.id} value={t.id}>
                      Mesa #{t.table_number}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="rounded-xl border border-graphite/15 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            {filteredMedia.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-graphite/10 pt-3">
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds(
                        selectedIds.length === filteredMedia.length
                          ? []
                          : filteredMedia.map((m) => m.id),
                      )
                    }
                    className="rounded-full border border-graphite/15 px-3 py-1 font-medium text-graphite hover:bg-ivory-soft"
                  >
                    {selectedIds.length === filteredMedia.length
                      ? 'Deseleccionar todo'
                      : `Seleccionar visibles (${filteredMedia.length})`}
                  </button>
                  <span className="text-graphite/60">{selectedIds.length} seleccionada(s)</span>
                </div>

                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => moderateMutation.mutate({ ids: selectedIds, action: 'approve' })}
                      className="inline-flex items-center gap-1 rounded-full border border-[#B99A65] bg-[#EDE2D2] px-3 py-1 text-xs font-semibold text-[#342D27] hover:brightness-95"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Aprobar lote
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateMutation.mutate({ ids: selectedIds, action: 'reject' })}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1 text-xs font-medium text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                      Rechazar lote
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateMutation.mutate({ ids: selectedIds, action: 'hide' })}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-700 px-3 py-1 text-xs font-medium text-white"
                    >
                      Ocultar
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateMutation.mutate({ ids: selectedIds, action: 'allow_screen' })}
                      className="inline-flex items-center gap-1 rounded-full bg-emeraldDeep px-3 py-1 text-xs font-medium text-white"
                    >
                      Autorizar pantalla
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateMutation.mutate({ ids: selectedIds, action: 'feature' })}
                      className="inline-flex items-center gap-1 rounded-full bg-champagne px-3 py-1 text-xs font-medium text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Destacar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`¿Eliminar permanentemente ${selectedIds.length} foto(s)?`)) {
                          moderateMutation.mutate({ ids: selectedIds, action: 'delete' });
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-red-700 px-3 py-1 text-xs font-medium text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cuadrícula de moderación */}
          {filteredMedia.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-graphite/20 bg-white p-10 text-center text-xs text-graphite/60">
              No hay fotografías en esta categoría o filtro.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filteredMedia.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
                      isSelected ? 'border-emeraldDeep ring-2 ring-emeraldDeep/25' : 'border-graphite/10'
                    }`}
                  >
                    <div className="relative aspect-square bg-ivory-muted">
                      {item.thumbUrl && (
                        <img
                          src={item.thumbUrl}
                          alt={item.participant_name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      )}

                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(item.id)}
                        className="absolute left-2.5 top-2.5 h-4 w-4 accent-emeraldDeep"
                      />

                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="absolute right-2.5 top-2.5 rounded-full bg-black/55 p-1.5 text-white hover:bg-black"
                        title="Ampliar"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>

                      {item.is_featured && (
                        <span className="absolute bottom-2 left-2 rounded-full bg-champagne px-2 py-0.5 text-[10px] font-semibold text-white">
                          ★ Destacada
                        </span>
                      )}
                      {item.is_minor_protected && (
                        <span className="absolute bottom-2 right-2 rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Menor
                        </span>
                      )}
                    </div>

                    <div className="space-y-2 p-3">
                      <div>
                        <p className="truncate text-xs font-semibold text-graphite">
                          {item.participant_name}
                        </p>
                        <p className="truncate text-[11px] text-graphite/55">
                          {item.table_number ? `Mesa #${item.table_number} · ` : ''}
                          {formatBytes(item.file_size_bytes)} · {item.moderation_status}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {item.moderation_status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              moderateMutation.mutate({ ids: [item.id], action: 'approve' })
                            }
                            className="flex-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            Aprobar
                          </button>
                        )}
                        {item.moderation_status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() =>
                              moderateMutation.mutate({ ids: [item.id], action: 'reject' })
                            }
                            className="flex-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                          >
                            Rechazar
                          </button>
                        )}
                        {item.moderation_status !== 'hidden' && (
                          <button
                            type="button"
                            onClick={() =>
                              moderateMutation.mutate({ ids: [item.id], action: 'hide' })
                            }
                            className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                          >
                            Ocultar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            moderateMutation.mutate({
                              ids: [item.id],
                              action: item.allow_big_screen === false ? 'allow_screen' : 'disallow_screen',
                            })
                          }
                          className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                            item.allow_big_screen === false
                              ? 'bg-gray-100 text-gray-500'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                          title="Autorizar en pantalla gigante"
                        >
                          {item.allow_big_screen === false ? 'Sin TV' : 'En TV'}
                        </button>
                        {item.originalUrl && (
                          <a
                            href={item.originalUrl}
                            download={`aurevia-${item.id.slice(0, 8)}.jpg`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-ivory-soft px-2 py-1 text-[11px] font-semibold text-emeraldDeep hover:bg-champagne-light/40"
                            title="Descargar fotografía"
                          >
                            ↓
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            moderateMutation.mutate({
                              ids: [item.id],
                              action: item.is_featured ? 'unfeature' : 'feature',
                            })
                          }
                          className="rounded-lg bg-ivory-soft px-2 py-1 text-[11px] text-champagne-dark hover:bg-champagne-light/40"
                          title="Destacar"
                        >
                          ★
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Historial de moderación */}
          {(dashQuery.data?.logs ?? []).length > 0 && (
            <div className="rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm">
              <h4 className="font-serif text-lg text-emeraldDeep">Registro de Moderación</h4>
              <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto text-xs text-graphite/75">
                {(dashQuery.data?.logs ?? []).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl bg-ivory-soft px-3 py-1.5"
                  >
                    <span>
                      Acción: <strong>{log.action}</strong>
                      {log.note ? ` · ${log.note}` : ''}
                    </span>
                    <span className="text-[11px] text-graphite/50">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal vista previa ampliada */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewItem.originalUrl ?? previewItem.thumbUrl ?? ''}
              alt={previewItem.participant_name}
              className="max-h-[70vh] w-full bg-black object-contain"
            />
            <div className="flex items-center justify-between p-4 text-xs">
              <div>
                <p className="font-semibold text-graphite">{previewItem.participant_name}</p>
                <p className="text-graphite/60">
                  {previewItem.width}×{previewItem.height} · {formatBytes(previewItem.file_size_bytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-full bg-ivory-muted px-4 py-1.5 font-medium text-graphite"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

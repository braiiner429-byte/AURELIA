import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Copy,
  DatabaseZap,
  ExternalLink,
  FolderKanban,
  MapPin,
  Plus,
  Search,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
import { duplicateEvent, listMyEvents, seedTestEvents } from '@/features/events/api/eventsApi';
import { DuplicateEventModal } from '@/features/events/components/DuplicateEventModal';
import { formatEventDate } from '@/lib/utils';
import type { EventRecord, EventStatus, EventType } from '@/types/event.types';

const STATUS_BADGE: Record<
  EventStatus,
  { label: string; tone: 'slate' | 'emerald' | 'champagne' | 'rose' }
> = {
  draft: { label: 'Borrador', tone: 'slate' },
  published: { label: 'Publicado', tone: 'champagne' },
  live: { label: 'En Vivo', tone: 'emerald' },
  archived: { label: 'Archivado', tone: 'rose' },
};

const EVENT_TYPE_LABEL: Record<EventType, string> = {
  wedding: 'Bodas',
  quinceanera: 'XV Años',
  birthday_vip: 'Cumpleaños',
  corporate: 'Corporativo',
  other: 'Celebración',
};

function inferPlanBadgeLabel(ev: EventRecord): string {
  const m = ev.enabled_modules;
  if (m?.games) return 'Plan Celebra';
  // RSVP sencillo es base de Invita; no determina por sí solo el plan comercial.
  if (m?.gallery || m?.big_screen) return 'Plan Recuerda';
  return 'Plan Invita';
}

function resolveDashboardCoverUrl(ev: EventRecord): string | null {
  const cfg = (ev.published_config ?? ev.draft_config ?? {}) as Record<string, unknown>;
  const hero = typeof cfg.heroPhotoPath === 'string' ? cfg.heroPhotoPath.trim() : '';
  if (hero.startsWith('/images/') || hero.startsWith('http://') || hero.startsWith('https://')) {
    return hero;
  }
  return null;
}

function resolveEventMonogram(ev: EventRecord): string {
  const cfg = (ev.published_config ?? ev.draft_config ?? {}) as Record<string, unknown>;
  const mono = typeof cfg.monogram === 'string' ? cfg.monogram.trim() : '';
  if (mono) return mono;
  return ev.title
    .replace(/^\[TEST\]\s*/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EventStatus>('all');
  const [eventToDuplicate, setEventToDuplicate] = useState<EventRecord | null>(null);
  const [seedFeedback, setSeedFeedback] = useState<string | null>(null);

  const eventsQuery = useQuery({
    queryKey: ['events', 'mine'],
    queryFn: listMyEvents,
  });

  const duplicateMutation = useMutation({
    mutationFn: ({ id, slug, title }: { id: string; slug: string; title: string }) =>
      duplicateEvent(id, slug, title),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      setEventToDuplicate(null);
      navigate(`/admin/events/${created.id}`);
    },
  });

  const seedMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Sesión no disponible');
      return seedTestEvents(user.id);
    },
    onSuccess: async (insertedCount) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      setSeedFeedback(
        insertedCount > 0
          ? `Se cargaron ${insertedCount} eventos de prueba identificados con [TEST].`
          : 'Los eventos de prueba ya estaban cargados en tu cuenta.',
      );
    },
  });

  const events = eventsQuery.data ?? [];
  const filteredEvents = events.filter((ev) => {
    const matchesStatus = statusFilter === 'all' || ev.status === statusFilter;
    const term = searchTerm.trim().toLowerCase();
    const matchesTerm =
      term === '' ||
      ev.title.toLowerCase().includes(term) ||
      ev.slug.toLowerCase().includes(term) ||
      ev.venue_name.toLowerCase().includes(term);
    return matchesStatus && matchesTerm;
  });

  const liveCount = events.filter((e) => e.status === 'live' || e.status === 'published').length;
  const draftCount = events.filter((e) => e.status === 'draft').length;
  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingEvents = events
    .filter((e) => e.event_date && e.event_date >= todayIso && e.status !== 'archived')
    .sort((a, b) => (a.event_date || '').localeCompare(b.event_date || ''))
    .slice(0, 3);

  return (
    <AdminLayout>
      {/* Cabecera */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--adm-champagne-strong)]">
            Panel Principal · Aurevia
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--adm-text)] sm:text-3xl">
            Mis celebraciones
          </h1>
          <p className="mt-1 text-sm text-[var(--adm-text-secondary)]">
            Gestiona eventos en producción, próximas celebraciones y accesos rápidos de trabajo.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/local/studio">
            <Button variant="outline" size="md">
              <Sparkles className="h-4 w-4 text-[var(--adm-champagne-strong)]" />
              Abrir Studio
            </Button>
          </Link>
          <Link to="/admin/commercial">
            <Button variant="outline" size="md">
              CRM Comercial
            </Button>
          </Link>
          <Button
            variant="outline"
            size="md"
            isLoading={seedMutation.isPending}
            onClick={() => {
              setSeedFeedback(null);
              seedMutation.mutate();
            }}
          >
            <DatabaseZap className="h-4 w-4 text-[var(--adm-champagne-strong)]" />
            Cargar Datos [TEST]
          </Button>
          <Link to="/admin/events/new">
            <Button variant="primary" size="md">
              <Plus className="h-4 w-4" />
              Nueva celebración
            </Button>
          </Link>
        </div>
      </div>

      {seedFeedback && (
        <div className="mb-5 rounded-lg border border-[var(--adm-champagne)]/50 bg-[var(--adm-surface)] px-4 py-3 text-sm font-medium text-[var(--adm-text)]">
          {seedFeedback}
        </div>
      )}

      {/* Métricas operativas reales */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-secondary)]">
            Total celebraciones
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--adm-text)]">{events.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-secondary)]">
            En producción / En vivo
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{liveCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-secondary)]">
            Borradores / Pendientes
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{draftCount}</p>
        </Card>
      </div>

      {/* Próximas celebraciones reales */}
      {upcomingEvents.length > 0 && (
        <Card className="mb-6 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--adm-text)]">
              Próximas celebraciones
            </h2>
            <span className="text-xs text-[var(--adm-text-secondary)]">
              {upcomingEvents.length} próximas
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {upcomingEvents.map((ev) => (
              <Link
                key={ev.id}
                to={`/admin/events/${ev.id}`}
                className="flex items-center justify-between rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-subtle)] px-3 py-2 text-sm transition hover:border-[var(--adm-champagne)]"
              >
                <span className="truncate font-medium text-[var(--adm-text)]">{ev.title}</span>
                <span className="ml-2 shrink-0 text-xs text-[var(--adm-text-secondary)]">
                  {formatEventDate(ev.event_date)}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Filtros y buscador */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--adm-text-secondary)]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre, enlace o lugar..."
            className="aurevia-ui-input w-full py-2 pl-10 pr-4 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'draft', 'published', 'live', 'archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'border border-[#202227] bg-[#202227] text-white'
                  : 'border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-text-secondary)] hover:border-[var(--adm-champagne)] hover:text-[var(--adm-text)]'
              }`}
            >
              {st === 'all' ? 'Todas' : STATUS_BADGE[st].label}
            </button>
          ))}
        </div>
      </div>

      {/* Listado */}
      {eventsQuery.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-72 animate-pulse bg-[#EDE2D2]/40 p-5" />
          ))}
        </div>
      ) : eventsQuery.isError ? (
        <Card className="p-6 text-center text-sm text-rose-700">
          Error al cargar celebraciones:{' '}
          {eventsQuery.error instanceof Error ? eventsQuery.error.message : 'Verifica las migraciones SQL.'}
        </Card>
      ) : filteredEvents.length === 0 ? (
        <Card className="p-10 text-center">
          <FolderKanban className="mx-auto mb-3 h-10 w-10 text-[#B99A65]" />
          <h3 className="font-serif text-2xl font-bold text-[#342D27]">
            Aún no tienes celebraciones aquí
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#716457]">
            Crea tu primera celebración desde cero o utiliza el botón &ldquo;Cargar Datos [TEST]&rdquo; para probar la arquitectura multi-evento.
          </p>
          <div className="mt-5 flex justify-center">
            <Link to="/admin/events/new">
              <Button variant="primary">Crear Primera Celebración</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((ev) => {
            const st = STATUS_BADGE[ev.status];
            const coverUrl = resolveDashboardCoverUrl(ev);
            const monogram = resolveEventMonogram(ev);
            const categoryLabel = EVENT_TYPE_LABEL[ev.event_type] ?? 'Celebración';
            const planLabel = inferPlanBadgeLabel(ev);

            return (
              <Card
                key={ev.id}
                className="flex flex-col justify-between overflow-hidden border-[#E5D8C5] bg-[#FFFDFA] transition hover:border-[#B99A65]/75"
              >
                {/* Portada protagonista */}
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#E5D8C5] bg-gradient-to-br from-[#FAF7F2] via-[#EDE2D2]/75 to-[#D9C8B3]/55">
                    {coverUrl ? (
                      <img
                        src={coverUrl}
                        alt={ev.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#B99A65]/60 bg-[#FFFDFA]/90 font-serif text-lg font-bold text-[#68574A] shadow-sm">
                          {monogram || <Sparkles className="h-5 w-5 text-[#B99A65]" />}
                        </span>
                        <span className="mt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#876637]">
                          {categoryLabel}
                        </span>
                      </div>
                    )}

                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <Badge tone={st.tone}>{st.label}</Badge>
                      {ev.is_test_data && <Badge tone="amber">TEST</Badge>}
                    </div>

                    <span className="absolute right-3 top-3 rounded-full border border-[#E5D8C5] bg-[#FFFDFA]/92 px-2.5 py-0.5 text-[10px] font-bold text-[#68574A] backdrop-blur-sm">
                      {planLabel}
                    </span>
                  </div>

                  <div className="p-5 pb-3">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.18em] text-[#876637]">
                      <span>{categoryLabel}</span>
                      <span className="font-mono font-normal text-[#716457]">#{ev.id.slice(0, 8)}</span>
                    </div>

                    <h3 className="font-serif text-2xl font-bold leading-tight text-[#342D27]">
                      {ev.title}
                    </h3>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#716457]">
                      {ev.subtitle || 'Sin subtítulo'}
                    </p>

                    <div className="mt-3.5 space-y-1.5 text-xs text-[#716457]">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#B99A65]" />
                        <span className="truncate">{formatEventDate(ev.event_date)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B99A65]" />
                        <span className="truncate">{ev.venue_name || 'Lugar por definir'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#EDE2D2] bg-[#FAF7F2]/60 px-5 py-3.5">
                  <div className="mb-3 flex items-center justify-between text-[11px]">
                    <span className="truncate font-mono text-[#716457]">/e/{ev.slug}</span>
                    {(ev.status === 'published' || ev.status === 'live') && (
                      <Link
                        to={`/e/${ev.slug}`}
                        target="_blank"
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#876637] hover:text-[#342D27]"
                      >
                        Abrir <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Link to={`/admin/events/${ev.id}`}>
                      <Button variant="primary" size="sm" className="w-full">
                        <Settings2 className="h-3.5 w-3.5 text-[#876637]" />
                        Gestionar
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEventToDuplicate(ev)}
                    >
                      <Copy className="h-3.5 w-3.5 text-[#B99A65]" />
                      Duplicar
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {eventToDuplicate && (
        <DuplicateEventModal
          sourceEvent={eventToDuplicate}
          isSubmitting={duplicateMutation.isPending}
          onClose={() => setEventToDuplicate(null)}
          onConfirm={async (newSlug, newTitle) => {
            await duplicateMutation.mutateAsync({
              id: eventToDuplicate.id,
              slug: newSlug,
              title: newTitle,
            });
          }}
        />
      )}
    </AdminLayout>
  );
}

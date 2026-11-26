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
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
import { duplicateEvent, listMyEvents, seedTestEvents } from '@/features/events/api/eventsApi';
import { DuplicateEventModal } from '@/features/events/components/DuplicateEventModal';
import { formatEventDate } from '@/lib/utils';
import type { EventRecord, EventStatus } from '@/types/event.types';

const STATUS_BADGE: Record<EventStatus, { label: string; tone: 'slate' | 'emerald' | 'champagne' | 'rose' }> = {
  draft: { label: 'Borrador', tone: 'slate' },
  published: { label: 'Publicado', tone: 'champagne' },
  live: { label: 'En Vivo', tone: 'emerald' },
  archived: { label: 'Archivado', tone: 'rose' },
};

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

  return (
    <AdminLayout>
      {/* Cabecera */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-champagne-dark">
            Dashboard Central
          </p>
          <h1 className="font-serif text-3xl font-bold text-emeraldDeep sm:text-4xl">
            Mis Eventos Multi-Tenant
          </h1>
          <p className="mt-1 text-xs text-graphite-muted">
            Administra invitaciones, slugs, paletas visuales y accesos privados desde una sola base de datos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="md"
            isLoading={seedMutation.isPending}
            onClick={() => {
              setSeedFeedback(null);
              seedMutation.mutate();
            }}
          >
            <DatabaseZap className="h-3.5 w-3.5 text-champagne-dark" />
            Cargar Datos [TEST]
          </Button>
          <Link to="/admin/events/new">
            <Button variant="champagne" size="md">
              <Plus className="h-4 w-4" />
              Crear Evento
            </Button>
          </Link>
        </div>
      </div>

      {seedFeedback && (
        <div className="mb-5 rounded-xl border border-champagne bg-champagne-light/50 px-4 py-2.5 text-xs font-medium text-emeraldDeep">
          {seedFeedback}
        </div>
      )}

      {/* Métricas */}
      <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-graphite-muted">
            Total Eventos
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-emeraldDeep">{events.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-graphite-muted">
            Activos / En Vivo
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-emeraldDeep">{liveCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-graphite-muted">
            Borradores
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-champagne-dark">{draftCount}</p>
        </Card>
      </div>

      {/* Filtros y buscador */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-graphite-light" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por título, slug o salón..."
            className="w-full rounded-full border border-champagne/40 bg-white py-2 pl-10 pr-4 text-xs text-graphite placeholder:text-graphite-light focus:border-champagne focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'draft', 'published', 'live', 'archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                statusFilter === st
                  ? 'bg-emeraldDeep text-ivory'
                  : 'border border-champagne/35 bg-white text-graphite-muted hover:border-champagne'
              }`}
            >
              {st === 'all' ? 'Todos' : STATUS_BADGE[st].label}
            </button>
          ))}
        </div>
      </div>

      {/* Listado */}
      {eventsQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-52 animate-pulse bg-ivory-muted/60 p-5" />
          ))}
        </div>
      ) : eventsQuery.isError ? (
        <Card className="p-6 text-center text-sm text-red-700">
          Error al cargar eventos:{' '}
          {eventsQuery.error instanceof Error ? eventsQuery.error.message : 'Verifica las migraciones SQL.'}
        </Card>
      ) : filteredEvents.length === 0 ? (
        <Card className="p-10 text-center">
          <FolderKanban className="mx-auto mb-3 h-10 w-10 text-champagne" />
          <h3 className="font-serif text-2xl font-bold text-emeraldDeep">
            Aún no tienes eventos aquí
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-graphite-muted">
            Crea tu primer evento desde cero o utiliza el botón &ldquo;Cargar Datos [TEST]&rdquo; para probar la arquitectura multi-evento.
          </p>
          <div className="mt-5 flex justify-center">
            <Link to="/admin/events/new">
              <Button variant="primary">Crear Primer Evento</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((ev) => {
            const st = STATUS_BADGE[ev.status];
            return (
              <Card key={ev.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={st.tone}>{st.label}</Badge>
                      {ev.is_test_data && <Badge tone="amber">TEST</Badge>}
                    </div>
                    <span className="font-mono text-[10px] text-graphite-light">
                      #{ev.id.slice(0, 8)}
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl font-bold leading-tight text-emeraldDeep">
                    {ev.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-graphite-muted">{ev.subtitle || 'Sin subtítulo'}</p>

                  <div className="mt-4 space-y-1.5 text-xs text-graphite-muted">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-champagne-dark" />
                      <span className="truncate">{formatEventDate(ev.event_date)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-champagne-dark" />
                      <span className="truncate">{ev.venue_name || 'Lugar por definir'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-champagne/25 pt-3.5">
                  <div className="mb-3 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-graphite-muted">/e/{ev.slug}</span>
                    {(ev.status === 'published' || ev.status === 'live') && (
                      <Link
                        to={`/e/${ev.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-semibold text-emeraldDeep hover:text-champagne-dark"
                      >
                        Abrir <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Link to={`/admin/events/${ev.id}`}>
                      <Button variant="primary" size="sm" className="w-full">
                        <Settings2 className="h-3.5 w-3.5" />
                        Director
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEventToDuplicate(ev)}
                    >
                      <Copy className="h-3.5 w-3.5" />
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

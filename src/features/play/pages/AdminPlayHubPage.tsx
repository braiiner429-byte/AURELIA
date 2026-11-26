import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  Gamepad2,
  Plus,
  RefreshCw,
  Settings,
  Trophy,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { getEventById } from '@/features/events/api/eventsApi';
import {
  createAdminActivity,
  duplicateAdminActivity,
  listAdminActivities,
  listGameTeams,
  syncGameTeamsFromTables,
  transitionActivityStatus,
} from '@/features/play/api/playApi';
import {
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_TYPE_META,
  createActivitySchema,
  VALID_STATUS_TRANSITIONS,
  type ActivityStatus,
  type ActivityType,
} from '@/types/play.types';

export function AdminPlayHubPage() {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const queryClient = useQueryClient();

  const [showNew, setShowNew] = useState(false);
  const [activityType, setActivityType] = useState<ActivityType>('trivia_live');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(25);
  const [basePoints, setBasePoints] = useState(100);
  const [scoringMode, setScoringMode] = useState<'total' | 'average_eligible'>('total');
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const activitiesQuery = useQuery({
    queryKey: ['admin', 'play', 'activities', eventId],
    queryFn: () => listAdminActivities(eventId),
    enabled: Boolean(eventId),
  });

  const teamsQuery = useQuery({
    queryKey: ['admin', 'play', 'teams', eventId],
    queryFn: () => listGameTeams(eventId),
    enabled: Boolean(eventId),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const parsed = createActivitySchema.parse({
        activity_type: activityType,
        title,
        description,
        instructions,
        duration_seconds: durationSeconds,
        base_points: basePoints,
        scoring_mode: scoringMode,
      });
      return createAdminActivity(eventId, parsed);
    },
    onSuccess: async () => {
      setTitle('');
      setDescription('');
      setInstructions('');
      setShowNew(false);
      setBanner({ tone: 'ok', text: 'Actividad creada en estado borrador.' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'activities', eventId] });
    },
    onError: (err) => {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : 'Error al crear actividad.' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, next }: { id: string; next: ActivityStatus }) =>
      transitionActivityStatus(id, next),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'activities', eventId] });
    },
    onError: (err) => {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : 'Transición inválida.' });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: duplicateAdminActivity,
    onSuccess: async () => {
      setBanner({ tone: 'ok', text: 'Actividad duplicada como borrador.' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'activities', eventId] });
    },
  });

  const syncTeamsMutation = useMutation({
    mutationFn: () => syncGameTeamsFromTables(eventId),
    onSuccess: async (count) => {
      setBanner({ tone: 'ok', text: `${count} mesas sincronizadas como equipos de juego.` });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'teams', eventId] });
    },
    onError: (err) => {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : 'Error sincronizando mesas.' });
    },
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  const ev = eventQuery.data;
  const activities = activitiesQuery.data ?? [];
  const teams = teamsQuery.data ?? [];

  return (
    <AdminLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to={`/admin/events/${eventId}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emeraldDeep hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Director del Evento
            </Link>
            <div className="mt-1 flex items-center gap-2.5">
              <Gamepad2 className="h-6 w-6 text-champagne-dark" />
              <h1 className="font-serif text-3xl font-bold text-emeraldDeep">
                AUREVIA PLAY · {ev?.title ?? 'Control de Juegos'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => syncTeamsMutation.mutate()}
              isLoading={syncTeamsMutation.isPending}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sincronizar Mesas ({teams.length})
            </Button>
            <Link to={`/admin/events/${eventId}/play/ranking`}>
              <Button variant="outline" size="sm">
                <Trophy className="h-3.5 w-3.5" />
                Ranking &amp; Auditoría
              </Button>
            </Link>
            {ev && (
              <Link to={`/e/${ev.slug}/play`} target="_blank">
                <Button variant="champagne" size="sm">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Portal Invitados
                </Button>
              </Link>
            )}
            <Button variant="primary" size="sm" onClick={() => setShowNew((v) => !v)}>
              <Plus className="h-3.5 w-3.5" />
              Nueva Actividad
            </Button>
          </div>
        </div>

        {banner && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
              banner.tone === 'ok'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-red-300 bg-red-50 text-red-900'
            }`}
          >
            {banner.text}
          </div>
        )}

        {showNew && (
          <Card className="p-6">
            <h2 className="font-serif text-xl font-bold text-emeraldDeep">
              Crear Actividad Interactiva
            </h2>
            <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-graphite">
                  Tipo de Juego / Experiencia
                </label>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value as ActivityType)}
                  className="w-full rounded-xl border border-graphite/15 bg-white px-3 py-2 text-xs"
                >
                  {(Object.keys(ACTIVITY_TYPE_META) as ActivityType[]).map((k) => (
                    <option key={k} value={k}>
                      {ACTIVITY_TYPE_META[k].label}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Nombre de la actividad"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Trivia de los Novios"
                required
              />

              <Input
                label="Descripción corta"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Breve resumen visible para los invitados"
              />

              <Input
                label="Instrucciones"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Cómo participar y ganar puntos"
              />

              <Input
                label="Duración por ronda (segundos)"
                type="number"
                min={5}
                max={3600}
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
              />

              <Input
                label="Puntos base"
                type="number"
                min={0}
                max={10000}
                value={basePoints}
                onChange={(e) => setBasePoints(Number(e.target.value))}
              />

              <div>
                <label className="mb-1 block text-xs font-semibold text-graphite">
                  Modo de Puntuación por Mesas
                </label>
                <select
                  value={scoringMode}
                  onChange={(e) => setScoringMode(e.target.value as 'total' | 'average_eligible')}
                  className="w-full rounded-xl border border-graphite/15 bg-white px-3 py-2 text-xs"
                >
                  <option value="total">Puntos Totales</option>
                  <option value="average_eligible">Promedio por participante elegible</option>
                </select>
              </div>

              <div className="flex items-end justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowNew(false)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={createMutation.isPending}>
                  Guardar Actividad
                </Button>
              </div>
            </form>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {activities.length === 0 ? (
            <Card className="p-8 text-center text-xs text-graphite-muted md:col-span-2">
              Aún no has creado actividades para este evento. Presiona <strong>Nueva Actividad</strong> para comenzar.
            </Card>
          ) : (
            activities.map((act) => {
              const meta = ACTIVITY_TYPE_META[act.activity_type];
              const nextStates = VALID_STATUS_TRANSITIONS[act.status] ?? [];
              return (
                <Card key={act.id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="champagne">{meta.label}</Badge>
                      <Badge tone={act.status === 'active' ? 'emerald' : 'slate'}>
                        {ACTIVITY_STATUS_LABELS[act.status]}
                      </Badge>
                    </div>
                    <h3 className="mt-3 font-serif text-xl font-bold text-emeraldDeep">{act.title}</h3>
                    {act.description && (
                      <p className="mt-1 text-xs text-graphite-muted">{act.description}</p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {nextStates.map((ns) => (
                        <button
                          key={ns}
                          type="button"
                          onClick={() => statusMutation.mutate({ id: act.id, next: ns })}
                          className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                            ns === 'active'
                              ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'border-graphite/20 bg-ivory-soft text-graphite hover:border-champagne'
                          }`}
                        >
                          → {ACTIVITY_STATUS_LABELS[ns]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-graphite/10 pt-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => duplicateMutation.mutate(act)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicar
                    </Button>
                    <Link to={`/admin/events/${eventId}/play/${act.id}`}>
                      <Button variant="primary" size="sm">
                        <Settings className="h-3.5 w-3.5" />
                        Configurar &amp; Controlar
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, PlusCircle, Trophy } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { getEventById } from '@/features/events/api/eventsApi';
import {
  adminAdjustScore,
  fetchEventRankings,
  listAdminActivities,
  listGameTeams,
  listScoreTransactions,
} from '@/features/play/api/playApi';

export function AdminPlayRankingPage() {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const queryClient = useQueryClient();

  const [activityId, setActivityId] = useState('');
  const [teamId, setTeamId] = useState('');
  const [points, setPoints] = useState(50);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const slug = eventQuery.data?.slug ?? '';

  const rankingsQuery = useQuery({
    queryKey: ['admin', 'play', 'rankings', slug],
    queryFn: () => fetchEventRankings(slug),
    enabled: Boolean(slug),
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

  const txQuery = useQuery({
    queryKey: ['admin', 'play', 'transactions', eventId],
    queryFn: () => listScoreTransactions(eventId),
    enabled: Boolean(eventId),
  });

  const adjustMutation = useMutation({
    mutationFn: () =>
      adminAdjustScore({
        eventId,
        teamId: teamId || null,
        activityId,
        points,
        reason,
      }),
    onSuccess: async () => {
      setReason('');
      setMsg('Ajuste compensatorio registrado y auditado.');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'play'] });
    },
    onError: (err) => {
      setMsg(err instanceof Error ? err.message : 'Error registrando ajuste.');
    },
  });

  const handleExportCsv = () => {
    const rows = rankingsQuery.data?.individual ?? [];
    const header = 'Posicion,Participante,Mesa,Puntos\n';
    const body = rows
      .map(
        (r, i) =>
          `${i + 1},"${r.display_name.replace(/"/g, '""')}","${(r.team_name ?? '').replace(/"/g, '""')}",${r.total_points}`,
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ranking-${slug || eventId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAdjust = (e: FormEvent) => {
    e.preventDefault();
    if (!activityId || !teamId || !reason.trim()) return;
    adjustMutation.mutate();
  };

  const activities = activitiesQuery.data ?? [];
  const teams = teamsQuery.data ?? [];
  const txs = txQuery.data ?? [];

  return (
    <AdminLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to={`/admin/events/${eventId}/play`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emeraldDeep hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a AUREVIA PLAY
            </Link>
            <div className="mt-1 flex items-center gap-2">
              <Trophy className="h-6 w-6 text-champagne-dark" />
              <h1 className="font-serif text-3xl font-bold text-emeraldDeep">
                Ranking &amp; Movimientos de Puntos
              </h1>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="font-serif text-xl font-bold text-emeraldDeep">Ranking por Mesas</h2>
            <div className="mt-3 space-y-2">
              {(rankingsQuery.data?.teams ?? []).map((t, i) => (
                <div
                  key={t.team_id}
                  className="flex items-center justify-between rounded-xl bg-ivory-soft px-3.5 py-2.5 text-xs"
                >
                  <span>
                    <strong>#{i + 1}</strong> · {t.team_name} ({t.active_members} activos)
                  </span>
                  <span className="font-mono font-bold text-emeraldDeep">
                    {t.total_points} pts (prom: {t.avg_points})
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-serif text-xl font-bold text-emeraldDeep">
              Ajuste Administrativo Auditado
            </h2>
            <p className="mt-1 text-xs text-graphite-muted">
              Aplica bonificaciones o correcciones compensatorias a una mesa con motivo obligatorio.
            </p>
            <form onSubmit={handleAdjust} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-graphite">Actividad</label>
                <select
                  required
                  value={activityId}
                  onChange={(e) => setActivityId(e.target.value)}
                  className="w-full rounded-xl border border-graphite/15 bg-white px-3 py-2 text-xs"
                >
                  <option value="">Selecciona actividad...</option>
                  {activities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-graphite">Mesa / Equipo</label>
                <select
                  required
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  className="w-full rounded-xl border border-graphite/15 bg-white px-3 py-2 text-xs"
                >
                  <option value="">Selecciona mesa...</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Puntos (positivo o negativo)"
                type="number"
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                required
              />
              <Input
                label="Motivo auditado"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej. Premio mejor barra de la mesa"
                required
              />
              {msg && <p className="text-xs font-semibold text-emerald-700">{msg}</p>}
              <Button type="submit" variant="primary" size="sm" isLoading={adjustMutation.isPending}>
                <PlusCircle className="h-3.5 w-3.5" />
                Registrar Movimiento
              </Button>
            </form>
          </Card>
        </div>

        <Card className="p-5">
          <h2 className="font-serif text-xl font-bold text-emeraldDeep">
            Últimos Movimientos Transaccionales ({txs.length})
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-graphite/15 text-graphite-muted">
                <tr>
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Motivo</th>
                  <th className="py-2 pr-3">Referencia</th>
                  <th className="py-2 text-right">Puntos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-graphite/10">
                {txs.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 pr-3 font-mono text-[11px]">
                      {new Date(tx.created_at).toLocaleTimeString()}
                    </td>
                    <td className="py-2 pr-3 font-medium">{tx.reason}</td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-graphite-muted">
                      {tx.source_reference}
                    </td>
                    <td className="py-2 text-right font-mono font-bold">
                      {tx.points > 0 ? `+${tx.points}` : tx.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}

import { useQuery } from '@tanstack/react-query';
import { ShieldCheck, Users } from 'lucide-react';
import { fetchEventRankings } from '@/features/play/api/playApi';
import type { PlayActivity } from '@/types/play.types';

interface TableBattleViewProps {
  slug: string;
  activity: PlayActivity;
  myTeamId?: string | null;
}

export function TableBattleView({ slug, activity, myTeamId }: TableBattleViewProps) {
  const rankingsQuery = useQuery({
    queryKey: ['play', 'rankings', slug, activity.id],
    queryFn: () => fetchEventRankings(slug, activity.id),
    refetchInterval: 10000,
  });

  const teams = rankingsQuery.data?.teams ?? [];
  const mode = rankingsQuery.data?.stats?.scoring_mode ?? activity.scoring_mode;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#C5A059]/40 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-xl font-bold text-[#14261F]">Clasificación de Mesas</h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2] px-3 py-1 text-[11px] font-bold text-[#14261F]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#C5A059]" />
            Modo: {mode === 'average_eligible' ? 'Promedio por participante' : 'Puntos totales'}
          </span>
        </div>

        <p className="mt-1.5 text-xs text-[#5C6660]">
          {mode === 'average_eligible'
            ? 'Equidad activa: la puntuación de cada mesa se divide entre sus participantes activos para evitar ventajas por mesas más grandes.'
            : 'Cada punto individual sumado por los integrantes de la mesa acumula al marcador del equipo.'}
        </p>

        <div className="mt-4 space-y-2.5">
          {teams.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#5C6660]">
              Aún no hay mesas sincronizadas para esta competencia.
            </p>
          ) : (
            teams.map((t, idx) => {
              const isMine = myTeamId === t.team_id;
              return (
                <div
                  key={t.team_id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                    isMine
                      ? 'border-[#C5A059] bg-[#FAF7F2] ring-1 ring-[#C5A059]/40'
                      : 'border-[#14261F]/10 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#14261F] text-xs font-bold text-[#FAF7F2]">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: t.team_color || '#14261F' }}
                        />
                        <span className="text-sm font-bold text-[#1F2421]">
                          {t.team_name} {isMine && '(Tu Mesa)'}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#5C6660]">
                        <Users className="h-3 w-3" />
                        {t.active_members} activos · {t.total_points} pts totales
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-mono text-base font-bold text-[#14261F]">
                      {mode === 'average_eligible' ? `${t.avg_points} prom` : `${t.total_points} pts`}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

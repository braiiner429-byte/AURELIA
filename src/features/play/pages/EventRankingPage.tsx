import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Medal, Trophy, Users } from 'lucide-react';
import { fetchEventRankings } from '@/features/play/api/playApi';

export function EventRankingPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get('t');
  const [tab, setTab] = useState<'individual' | 'teams'>('individual');

  const rankingQuery = useQuery({
    queryKey: ['play', 'rankings-page', slug],
    queryFn: () => fetchEventRankings(slug),
    enabled: Boolean(slug),
    refetchInterval: 10000,
  });

  const data = rankingQuery.data;

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-16 text-[#1F2421]">
      <header className="bg-[#14261F] px-4 py-6 text-[#FAF7F2] shadow-md">
        <div className="mx-auto max-w-3xl">
          <Link
            to={`/e/${slug}/play${tokenParam ? `?t=${tokenParam}` : ''}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C5A059] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a AUREVIA PLAY
          </Link>
          <div className="mt-2 flex items-center gap-2.5">
            <Trophy className="h-6 w-6 text-[#C5A059]" />
            <h1 className="font-serif text-2xl font-bold sm:text-3xl">Ranking Universal</h1>
          </div>
          {data?.stats && (
            <p className="mt-1 text-xs text-white/75">
              {data.stats.participants_count} participantes · {data.stats.teams_count} mesas ·{' '}
              {data.stats.transactions_count} movimientos registrados
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('individual')}
            className={`flex-1 rounded-full py-2.5 text-xs font-bold transition ${
              tab === 'individual'
                ? 'bg-[#14261F] text-[#FAF7F2]'
                : 'border border-[#C5A059]/30 bg-white text-[#1F2421]'
            }`}
          >
            <Medal className="mr-1.5 inline h-3.5 w-3.5" />
            Ranking Individual
          </button>
          <button
            type="button"
            onClick={() => setTab('teams')}
            className={`flex-1 rounded-full py-2.5 text-xs font-bold transition ${
              tab === 'teams'
                ? 'bg-[#14261F] text-[#FAF7F2]'
                : 'border border-[#C5A059]/30 bg-white text-[#1F2421]'
            }`}
          >
            <Users className="mr-1.5 inline h-3.5 w-3.5" />
            Ranking por Mesas
          </button>
        </div>

        {rankingQuery.isLoading ? (
          <div className="rounded-2xl bg-white p-8 text-center text-xs text-[#5C6660]">
            Cargando clasificaciones...
          </div>
        ) : tab === 'individual' ? (
          <div className="space-y-2 rounded-2xl border border-[#C5A059]/30 bg-white p-4 shadow-sm">
            {(data?.individual ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6660]">
                Aún no hay puntuaciones registradas.
              </p>
            ) : (
              data!.individual.map((row, idx) => (
                <div
                  key={row.participant_id}
                  className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#14261F] font-bold text-[#C5A059]">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-[#14261F]">{row.display_name}</p>
                      {row.team_name && (
                        <p className="text-[11px] text-[#5C6660]">{row.team_name}</p>
                      )}
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#14261F]">
                    {row.total_points} pts
                  </span>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-2 rounded-2xl border border-[#C5A059]/30 bg-white p-4 shadow-sm">
            {(data?.teams ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6660]">
                Aún no hay mesas sincronizadas.
              </p>
            ) : (
              data!.teams.map((row, idx) => (
                <div
                  key={row.team_id}
                  className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#14261F] font-bold text-[#C5A059]">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-[#14261F]">{row.team_name}</p>
                      <p className="text-[11px] text-[#5C6660]">
                        {row.active_members} activos · Promedio: {row.avg_points} pts
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#14261F]">
                    {row.total_points} pts
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        <p className="text-center text-[11px] text-[#5C6660]">
          Regla de desempate: en igualdad de puntos, prevalece quien alcanzó el puntaje primero.
        </p>
      </main>
    </div>
  );
}

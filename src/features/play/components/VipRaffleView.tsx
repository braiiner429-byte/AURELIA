import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Award, Gift, Sparkles } from 'lucide-react';
import { GoldenConfettiBurst } from '@/components/cinematic/GoldenConfettiBurst';
import { fetchRaffleView } from '@/features/play/api/playApi';
import type { ActivityLiveState, PlayActivity } from '@/types/play.types';

interface VipRaffleViewProps {
  activity: PlayActivity;
  liveState: ActivityLiveState | null;
}

export function VipRaffleView({ activity, liveState }: VipRaffleViewProps) {
  const [spinningId, setSpinningId] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);

  const raffleQuery = useQuery({
    queryKey: ['play', 'raffle', activity.id, liveState?.updated_at],
    queryFn: () => fetchRaffleView(activity.id),
    refetchInterval: 10000,
  });

  const lastResult = liveState?.payload_json?.last_raffle_result;

  useEffect(() => {
    if (lastResult?.id && lastResult.id !== spinningId) {
      setSpinningId(lastResult.id);
      setIsSpinning(true);
      const t = window.setTimeout(() => setIsSpinning(false), 2400);
      return () => window.clearTimeout(t);
    }
  }, [lastResult?.id]);

  const prizes = raffleQuery.data?.prizes ?? [];
  const results = raffleQuery.data?.results ?? [];

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-[#C5A059]/40 bg-gradient-to-br from-[#14261F] to-[#1F3A30] p-6 text-center text-[#FAF7F2] shadow-md">
        <GoldenConfettiBurst active={Boolean(lastResult && !isSpinning)} />
        <div
          className={`relative z-10 mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#C5A059] bg-black/30 transition-transform duration-[2200ms] ease-out ${
            isSpinning ? 'rotate-[720deg] scale-105' : ''
          }`}
        >
          <Gift className="h-10 w-10 text-[#C5A059]" />
        </div>

        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.25em] text-[#C5A059]">
          Sorteo Oficial Gratuito · Aleatoriedad de Servidor
        </p>

        {lastResult ? (
          <div className="mt-2">
            <h3 className="font-serif text-2xl font-bold text-white">
              {isSpinning ? 'Girando Ruleta VIP...' : `¡${lastResult.winner_label}!`}
            </h3>
            <p className="mt-1 text-xs text-[#FAF7F2]/80">
              Premio: <strong>{lastResult.prize_title}</strong>
            </p>
          </div>
        ) : (
          <div className="mt-2">
            <h3 className="font-serif text-xl font-bold text-white">Ruleta VIP Lista</h3>
            <p className="mt-1 text-xs text-[#FAF7F2]/80">
              Todos los participantes activos participan automáticamente sin costo.
            </p>
          </div>
        )}
      </div>

      {prizes.length > 0 && (
        <div className="rounded-2xl border border-[#C5A059]/30 bg-white p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#14261F]">
            <Sparkles className="h-4 w-4 text-[#C5A059]" />
            Premios del Sorteo
          </h4>
          <div className="mt-3 space-y-2">
            {prizes.map((p) => (
              <div key={p.id} className="rounded-xl bg-[#FAF7F2] px-3.5 py-2.5">
                <p className="text-sm font-bold text-[#14261F]">{p.title}</p>
                {p.description && <p className="text-xs text-[#5C6660]">{p.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="rounded-2xl border border-[#C5A059]/30 bg-white p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#14261F]">
            <Award className="h-4 w-4 text-[#C5A059]" />
            Ganadores Publicados
          </h4>
          <div className="mt-3 space-y-2">
            {results.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border border-[#C5A059]/30 bg-[#FAF7F2] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-[#14261F]">{r.winner_label}</p>
                  <p className="text-[11px] text-[#5C6660]">{r.prize_title}</p>
                </div>
                <span className="font-mono text-[10px] text-[#5C6660]">
                  {new Date(r.drawn_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

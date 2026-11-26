import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, CheckCircle2, Info } from 'lucide-react';
import { fetchBuzzerRoundView, pressLiveBuzzer } from '@/features/play/api/playApi';
import type { ActivityLiveState, PlayActivity } from '@/types/play.types';

interface LiveBuzzerViewProps {
  activity: PlayActivity;
  liveState: ActivityLiveState | null;
}

export function LiveBuzzerView({ activity, liveState }: LiveBuzzerViewProps) {
  const queryClient = useQueryClient();
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const activeRoundId =
    liveState?.active_activity_id === activity.id ? liveState.active_round_id : null;

  const buzzerQuery = useQuery({
    queryKey: ['play', 'buzzer', activity.id, activeRoundId, liveState?.updated_at],
    queryFn: () => fetchBuzzerRoundView(activity.id, activeRoundId),
    refetchInterval: 4000,
  });

  const pressMutation = useMutation({
    mutationFn: () => {
      if (!buzzerQuery.data?.round) throw new Error('No hay ronda abierta.');
      return pressLiveBuzzer(buzzerQuery.data.round.id);
    },
    onSuccess: async () => {
      setErrMsg(null);
      await queryClient.invalidateQueries({ queryKey: ['play', 'buzzer', activity.id] });
    },
    onError: (err) => {
      setErrMsg(err instanceof Error ? err.message : 'No fue posible registrar tu pulsación.');
    },
  });

  const round = buzzerQuery.data?.round;
  const entries = buzzerQuery.data?.entries ?? [];
  const myEntry = buzzerQuery.data?.my_entry;
  const isOpen = round?.status === 'active' && activity.status === 'active';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#C5A059]/40 bg-white p-6 text-center shadow-sm">
        <h3 className="font-serif text-xl font-bold text-[#14261F]">Pulsador Digital en Vivo</h3>
        <p className="mt-1 text-xs text-[#5C6660]">
          {round ? `Ronda #${round.round_number}` : 'Esperando apertura de ronda por el animador.'}
        </p>

        <div className="my-6 flex justify-center">
          <button
            type="button"
            disabled={!isOpen || Boolean(myEntry) || pressMutation.isPending}
            onClick={() => pressMutation.mutate()}
            className={`flex h-40 w-40 flex-col items-center justify-center rounded-full border-4 font-serif text-lg font-bold shadow-lg transition active:scale-95 ${
              myEntry
                ? 'border-emerald-500 bg-emerald-600 text-white'
                : isOpen
                  ? 'border-[#C5A059] bg-gradient-to-b from-[#1F3A30] to-[#14261F] text-[#FAF7F2] hover:brightness-110'
                  : 'border-gray-300 bg-gray-200 text-gray-500 cursor-not-allowed'
            }`}
          >
            {myEntry ? (
              <>
                <CheckCircle2 className="h-10 w-10" />
                <span className="mt-1 text-xs">¡Pulsado!</span>
              </>
            ) : (
              <>
                <BellRing className="h-10 w-10 text-[#C5A059]" />
                <span className="mt-1">{isOpen ? '¡PULSAR!' : 'Cerrado'}</span>
              </>
            )}
          </button>
        </div>

        {errMsg && <p className="mb-3 text-xs font-semibold text-red-600">{errMsg}</p>}

        <div className="flex items-start gap-2 rounded-xl bg-[#FAF7F2] p-3 text-left text-[11px] text-[#5C6660]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A059]" />
          <span>
            Nota técnica: el orden de llegada se registra en el servidor, pero la latencia de red Wi-Fi/móvil puede influir en respuestas casi simultáneas.
          </span>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="rounded-2xl border border-[#C5A059]/30 bg-white p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#14261F]">
            Orden de Llegada (Ronda #{round?.round_number})
          </h4>
          <div className="mt-3 space-y-2">
            {entries.map((entry, idx) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs ${
                  entry.status === 'selected'
                    ? 'border border-emerald-500 bg-emerald-50 font-bold text-emerald-950'
                    : 'bg-[#FAF7F2] text-[#1F2421]'
                }`}
              >
                <span>
                  <strong>#{idx + 1}</strong> · {entry.display_name}
                  {entry.team_name ? ` (${entry.team_name})` : ''}
                </span>
                <span className="font-mono text-[11px]">
                  {entry.status === 'selected' ? `+${entry.points_awarded} pts ✓` : 'En cola'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

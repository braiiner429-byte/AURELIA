import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Compass, Info, KeyRound, Lock } from 'lucide-react';
import { claimQrStation, fetchQrHunterView } from '@/features/play/api/playApi';
import type { PlayActivity } from '@/types/play.types';

interface QrHunterViewProps {
  activity: PlayActivity;
  onScored: () => void;
}

export function QrHunterView({ activity, onScored }: QrHunterViewProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const stationParam = searchParams.get('station');

  const [manualCode, setManualCode] = useState('');
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const qrQuery = useQuery({
    queryKey: ['play', 'qr-hunter', activity.id],
    queryFn: () => fetchQrHunterView(activity.id),
  });

  const claimMutation = useMutation({
    mutationFn: (token: string) => claimQrStation(activity.id, token),
    onSuccess: async (res) => {
      setFeedback({
        tone: 'ok',
        text: `¡Estación "${res.station_title}" desbloqueada! Sumaste +${res.points_awarded} pts.`,
      });
      setManualCode('');
      await queryClient.invalidateQueries({ queryKey: ['play', 'qr-hunter', activity.id] });
      onScored();
    },
    onError: (err) => {
      setFeedback({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Código QR inválido o ya reclamado.',
      });
    },
  });

  useEffect(() => {
    if (stationParam && activity.status === 'active' && !claimMutation.isPending) {
      claimMutation.mutate(stationParam);
      const next = new URLSearchParams(searchParams);
      next.delete('station');
      setSearchParams(next, { replace: true });
    }
  }, [stationParam, activity.status]);

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    claimMutation.mutate(manualCode.trim());
  };

  const stations = qrQuery.data?.stations ?? [];
  const claims = qrQuery.data?.claims ?? [];
  const sequential = Boolean(qrQuery.data?.sequential);
  const claimedIds = new Set(claims.map((c) => c.station_id));

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#C5A059]/40 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#C5A059]" />
            <h3 className="font-serif text-xl font-bold text-[#14261F]">QR Hunter · Búsqueda del Tesoro</h3>
          </div>
          <span className="rounded-full bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#14261F]">
            {claims.length} / {stations.length}
          </span>
        </div>

        <p className="mt-1 text-xs text-[#5C6660]">
          Escanea los códigos QR ocultos en el recinto con la cámara de tu celular {sequential ? '(orden secuencial obligatorio)' : '(en cualquier orden)'}.
        </p>

        {feedback && (
          <div
            className={`mt-3 rounded-xl p-3 text-xs font-semibold ${
              feedback.tone === 'ok'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleManualSubmit} className="mt-4 flex gap-2">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="O ingresa el código de la estación"
            className="flex-1 rounded-xl border border-[#14261F]/15 px-3 py-2 text-xs focus:border-[#C5A059] focus:outline-none"
          />
          <button
            type="submit"
            disabled={activity.status !== 'active' || claimMutation.isPending}
            className="inline-flex items-center gap-1 rounded-xl bg-[#14261F] px-3.5 py-2 text-xs font-bold text-[#FAF7F2] disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Validar
          </button>
        </form>

        <div className="mt-4 space-y-2.5">
          {stations.map((s) => {
            const done = claimedIds.has(s.id);
            return (
              <div
                key={s.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                  done ? 'border-emerald-400 bg-emerald-50' : 'border-[#14261F]/10 bg-[#FAF7F2]'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-[#14261F]">
                    Estación #{s.station_order} · {s.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#5C6660]">
                    Pista: {s.clue || 'Explora las zonas principales del evento.'}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> +{s.points}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C5A059]">
                      <Lock className="h-3.5 w-3.5" /> {s.points} pts
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#FAF7F2] p-3 text-[11px] text-[#5C6660]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A059]" />
          <span>
            Cada estación otorga puntos una sola vez por participante mediante token opaco verificado en servidor.
          </span>
        </div>
      </div>
    </div>
  );
}

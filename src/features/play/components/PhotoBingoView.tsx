import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, CheckCircle2, Clock, Grid3X3, XCircle } from 'lucide-react';
import { fetchBingoBoardView, submitBingoPhoto } from '@/features/play/api/playApi';
import type { PhotoChallenge, PlayActivity } from '@/types/play.types';

interface PhotoBingoViewProps {
  slug: string;
  activity: PlayActivity;
  tokenParam?: string | null;
}

export function PhotoBingoView({ slug, activity, tokenParam }: PhotoBingoViewProps) {
  const queryClient = useQueryClient();
  const [selectedChallenge, setSelectedChallenge] = useState<PhotoChallenge | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const bingoQuery = useQuery({
    queryKey: ['play', 'bingo', activity.id],
    queryFn: () => fetchBingoBoardView(activity.id),
    refetchInterval: 10000,
  });

  const submitMutation = useMutation({
    mutationFn: ({ challengeId, mediaId }: { challengeId: string; mediaId: string }) =>
      submitBingoPhoto(activity.id, challengeId, mediaId),
    onSuccess: async () => {
      setSelectedChallenge(null);
      setErrorMsg(null);
      await queryClient.invalidateQueries({ queryKey: ['play', 'bingo', activity.id] });
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo asociar la fotografía (recuerda no reutilizar la misma foto).',
      );
    },
  });

  const challenges = bingoQuery.data?.challenges ?? [];
  const submissions = bingoQuery.data?.submissions ?? [];
  const myMedia = bingoQuery.data?.my_media ?? [];

  const usedMediaIds = new Set(submissions.map((s) => s.media_id));
  const availableMedia = myMedia.filter((m) => !usedMediaIds.has(m.id));
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#C5A059]/40 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Grid3X3 className="h-5 w-5 text-[#C5A059]" />
            <h3 className="font-serif text-xl font-bold text-[#14261F]">Tablero Bingo 3×3</h3>
          </div>
          <span className="rounded-full bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#14261F]">
            {approvedCount} / {challenges.length || 9} aprobadas
          </span>
        </div>

        <p className="mt-1.5 text-xs text-[#5C6660]">
          Asocia tus fotos de AUREVIA Memories a cada misión. Cada foto solo puede usarse una vez; los puntos y bonos por línea o tablero completo se otorgan tras la aprobación del anfitrión.
        </p>

        {challenges.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#5C6660]">
            El anfitrión aún no ha configurado las 9 misiones de este Bingo.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {challenges.map((c) => {
              const sub = submissions.find((s) => s.challenge_id === c.id);
              const status = sub?.status;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={Boolean(sub && status !== 'rejected')}
                  onClick={() => {
                    setErrorMsg(null);
                    setSelectedChallenge(c);
                  }}
                  className={`flex min-h-[96px] flex-col items-center justify-between rounded-xl border p-2.5 text-center transition ${
                    status === 'approved'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                      : status === 'submitted' || status === 'pending'
                        ? 'border-amber-400 bg-amber-50 text-amber-950'
                        : status === 'rejected'
                          ? 'border-red-300 bg-red-50 text-red-900'
                          : 'border-[#14261F]/15 bg-[#FAF7F2] text-[#1F2421] hover:border-[#C5A059]'
                  }`}
                >
                  <span className="text-[10px] font-bold text-[#C5A059]">+{c.points} pts</span>
                  <span className="text-[11px] font-semibold leading-tight">{c.title}</span>
                  <span className="mt-1">
                    {status === 'approved' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : status === 'submitted' || status === 'pending' ? (
                      <Clock className="h-4 w-4 text-amber-600" />
                    ) : status === 'rejected' ? (
                      <XCircle className="h-4 w-4 text-red-600" />
                    ) : (
                      <Camera className="h-4 w-4 text-[#14261F]/50" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs">
          <span className="text-[#5C6660]">
            Fotos disponibles de tu sesión: <strong>{availableMedia.length}</strong>
          </span>
          <Link
            to={`/e/${slug}/memories${tokenParam ? `?t=${tokenParam}` : ''}`}
            className="font-bold text-[#14261F] underline hover:text-[#C5A059]"
          >
            Subir nuevas fotos en Memories →
          </Link>
        </div>
      </div>

      {selectedChallenge && (
        <div className="rounded-2xl border border-[#C5A059] bg-white p-5 shadow-md">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-serif text-lg font-bold text-[#14261F]">
              Misión: {selectedChallenge.title}
            </h4>
            <button
              type="button"
              onClick={() => setSelectedChallenge(null)}
              className="text-xs font-semibold text-[#5C6660] hover:text-[#14261F]"
            >
              Cerrar
            </button>
          </div>
          <p className="mt-1 text-xs text-[#5C6660]">{selectedChallenge.description}</p>

          {errorMsg && <p className="mt-2 text-xs font-semibold text-red-600">{errorMsg}</p>}

          {availableMedia.length === 0 ? (
            <div className="mt-4 rounded-xl bg-[#FAF7F2] p-4 text-center text-xs text-[#5C6660]">
              No tienes fotos sin asignar en esta sesión. Sube una primero en{' '}
              <Link
                to={`/e/${slug}/memories${tokenParam ? `?t=${tokenParam}` : ''}`}
                className="font-bold text-[#14261F] underline"
              >
                AUREVIA Memories
              </Link>
              .
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold text-[#14261F]">
                Elige una fotografía de tu sesión:
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {availableMedia.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={submitMutation.isPending}
                    onClick={() =>
                      submitMutation.mutate({ challengeId: selectedChallenge.id, mediaId: m.id })
                    }
                    className="flex items-center justify-between rounded-xl border border-[#14261F]/15 bg-[#FAF7F2] px-3 py-2.5 text-left text-xs hover:border-[#C5A059]"
                  >
                    <span className="truncate font-medium text-[#1F2421]">
                      {m.caption || `Foto ${new Date(m.created_at).toLocaleTimeString()}`}
                    </span>
                    <span className="ml-2 shrink-0 rounded bg-[#14261F] px-2 py-0.5 text-[10px] font-bold text-white">
                      Enviar
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

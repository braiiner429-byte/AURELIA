import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, HelpCircle, XCircle } from 'lucide-react';
import { fetchTriviaRoundView, submitTriviaAnswer } from '@/features/play/api/playApi';
import { useServerCountdown } from '@/features/play/hooks/usePlayRealtime';
import type { ActivityLiveState, PlayActivity } from '@/types/play.types';

interface TriviaLiveViewProps {
  activity: PlayActivity;
  liveState: ActivityLiveState | null;
  onScored: () => void;
}

export function TriviaLiveView({ activity, liveState, onScored }: TriviaLiveViewProps) {
  const queryClient = useQueryClient();
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  const activeRoundId =
    liveState?.active_activity_id === activity.id ? liveState.active_round_id : null;

  const triviaQuery = useQuery({
    queryKey: ['play', 'trivia', activity.id, activeRoundId, liveState?.updated_at],
    queryFn: () => fetchTriviaRoundView(activity.id, activeRoundId),
    refetchInterval: 8000,
  });

  const round = triviaQuery.data?.round;
  const question = triviaQuery.data?.question;
  const options = triviaQuery.data?.options ?? [];
  const myResponse = triviaQuery.data?.my_response;
  const revealCorrect = Boolean(triviaQuery.data?.reveal_correct);

  const remaining = useServerCountdown(round?.ends_at, triviaQuery.data?.server_now);
  const isRoundOpen = round?.status === 'active' && remaining > 0;

  const answerMutation = useMutation({
    mutationFn: (optionId: string) => {
      if (!round || !question) throw new Error('No hay pregunta activa.');
      return submitTriviaAnswer(round.id, question.id, optionId);
    },
    onSuccess: async () => {
      setSubmitErr(null);
      await queryClient.invalidateQueries({ queryKey: ['play', 'trivia', activity.id] });
      onScored();
    },
    onError: (err) => {
      setSubmitErr(err instanceof Error ? err.message : 'No fue posible registrar tu respuesta.');
    },
  });

  if (triviaQuery.isLoading) {
    return (
      <div className="rounded-2xl border border-[#C5A059]/30 bg-white p-6 text-center text-xs text-[#5C6660]">
        Cargando pregunta en vivo...
      </div>
    );
  }

  if (!round || !question) {
    return (
      <div className="rounded-2xl border border-[#C5A059]/30 bg-white p-6 text-center">
        <HelpCircle className="mx-auto h-8 w-8 text-[#C5A059]" />
        <h3 className="mt-2 font-serif text-lg font-bold text-[#14261F]">
          Esperando la siguiente pregunta
        </h3>
        <p className="mt-1 text-xs text-[#5C6660]">
          El anfitrión activará la ronda en unos momentos. Mantén esta pantalla abierta.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#C5A059]/40 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#14261F]/10 px-3 py-1 text-[11px] font-bold text-[#14261F]">
            Ronda {round.round_number} · {question.points} pts (+{question.speed_bonus_max} velocidad)
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-xs font-bold ${
              isRoundOpen ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {isRoundOpen ? `${remaining}s` : 'Cerrada'}
          </span>
        </div>

        <h3 className="mt-4 font-serif text-xl font-bold leading-snug text-[#14261F]">
          {question.question_text}
        </h3>

        <div className="mt-4 space-y-2.5">
          {options.map((opt, idx) => {
            const isMine = myResponse?.option_id === opt.id || selectedOption === opt.id;
            const isCorrectOpt = revealCorrect && opt.is_correct === true;
            const isWrongMine = revealCorrect && isMine && opt.is_correct === false;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(myResponse) || !isRoundOpen || answerMutation.isPending}
                onClick={() => {
                  setSelectedOption(opt.id);
                  answerMutation.mutate(opt.id);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left text-sm font-medium transition active:scale-[0.99] ${
                  isCorrectOpt
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                    : isWrongMine
                      ? 'border-red-400 bg-red-50 text-red-950'
                      : isMine
                        ? 'border-[#14261F] bg-[#14261F] text-[#FAF7F2]'
                        : 'border-[#14261F]/15 bg-[#FAF7F2] text-[#1F2421] hover:border-[#C5A059]'
                } disabled:cursor-not-allowed`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt.option_text}</span>
                </span>

                {isCorrectOpt && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                {isWrongMine && <XCircle className="h-5 w-5 shrink-0 text-red-600" />}
              </button>
            );
          })}
        </div>

        {submitErr && <p className="mt-3 text-xs font-medium text-red-600">{submitErr}</p>}

        {myResponse && (
          <div className="mt-4 rounded-xl bg-[#FAF7F2] p-3 text-xs text-[#1F2421]">
            {revealCorrect ? (
              myResponse.is_correct ? (
                <span className="font-bold text-emerald-700">
                  ¡Respuesta correcta! Sumaste +{myResponse.points_awarded} pts ({myResponse.response_ms} ms).
                </span>
              ) : (
                <span className="font-semibold text-red-700">
                  Respuesta incorrecta en esta ronda. ¡Prepárate para la siguiente!
                </span>
              )
            ) : (
              <span className="font-semibold text-[#14261F]">
                Respuesta registrada ({myResponse.response_ms} ms). El resultado se revelará al cerrar el tiempo.
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

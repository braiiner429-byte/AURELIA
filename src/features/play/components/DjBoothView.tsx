import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Disc3, Flame, Music2, Plus } from 'lucide-react';
import {
  listPublicSongRequests,
  submitSongRequest,
  toggleSongVote,
} from '@/features/play/api/playApi';
import type { PlayActivity } from '@/types/play.types';

interface DjBoothViewProps {
  activity: PlayActivity;
}

export function DjBoothView({ activity }: DjBoothViewProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [note, setNote] = useState('');
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const songsQuery = useQuery({
    queryKey: ['play', 'dj', activity.id],
    queryFn: () => listPublicSongRequests(activity.id),
    refetchInterval: 7000,
  });

  const requestMutation = useMutation({
    mutationFn: () => submitSongRequest(activity.id, title, artist, note),
    onSuccess: async () => {
      setTitle('');
      setArtist('');
      setNote('');
      setErrMsg(null);
      await queryClient.invalidateQueries({ queryKey: ['play', 'dj', activity.id] });
    },
    onError: (err) => {
      setErrMsg(err instanceof Error ? err.message : 'No se pudo enviar tu solicitud.');
    },
  });

  const voteMutation = useMutation({
    mutationFn: (songId: string) => toggleSongVote(songId),
    onSuccess: async () => {
      setErrMsg(null);
      await queryClient.invalidateQueries({ queryKey: ['play', 'dj', activity.id] });
    },
    onError: (err) => {
      setErrMsg(err instanceof Error ? err.message : 'No se pudo registrar tu voto.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) return;
    requestMutation.mutate();
  };

  const songs = songsQuery.data ?? [];
  const isAccepting = activity.status === 'active';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#C5A059]/40 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Disc3 className="h-5 w-5 text-[#C5A059]" />
            <h3 className="font-serif text-xl font-bold text-[#14261F]">Cabina DJ Interactiva</h3>
          </div>
          <span className="rounded-full bg-[#FAF7F2] px-3 py-1 text-[10px] font-bold uppercase text-[#14261F]">
            {isAccepting ? 'Votación Abierta' : 'Solo Lectura'}
          </span>
        </div>

        <p className="mt-1 text-xs text-[#5C6660]">
          Sugiere canciones y vota por tus favoritas (máx. 3 solicitudes y 10 votos por invitado). La mezcla final corresponde al DJ.
        </p>

        {isAccepting && (
          <form onSubmit={handleSubmit} className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nombre de la canción *"
              className="rounded-xl border border-[#14261F]/15 px-3 py-2.5 text-xs focus:border-[#C5A059] focus:outline-none"
            />
            <input
              type="text"
              required
              maxLength={120}
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Artista o agrupación *"
              className="rounded-xl border border-[#14261F]/15 px-3 py-2.5 text-xs focus:border-[#C5A059] focus:outline-none"
            />
            <input
              type="text"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Dedicatoria o momento (opcional)"
              className="rounded-xl border border-[#14261F]/15 px-3 py-2.5 text-xs focus:border-[#C5A059] focus:outline-none sm:col-span-2"
            />
            <button
              type="submit"
              disabled={requestMutation.isPending}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#14261F] px-4 py-2.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#1F3A30] disabled:opacity-60 sm:col-span-2"
            >
              <Plus className="h-4 w-4" />
              Enviar Solicitud Musical
            </button>
          </form>
        )}

        {errMsg && <p className="mt-2 text-xs font-semibold text-red-600">{errMsg}</p>}
      </div>

      <div className="rounded-2xl border border-[#C5A059]/30 bg-white p-4 shadow-sm">
        <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#14261F]">
          <Music2 className="h-4 w-4 text-[#C5A059]" />
          Ranking de Solicitudes ({songs.length})
        </h4>

        <div className="mt-3 space-y-2.5">
          {songs.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#5C6660]">
              Sé el primero en pedir una canción para encender la pista.
            </p>
          ) : (
            songs.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#14261F]/10 bg-[#FAF7F2] p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-bold text-[#14261F]">{s.title}</p>
                    {s.status === 'approved' && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        Aprobada
                      </span>
                    )}
                    {s.status === 'played' && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#14261F] px-1.5 py-0.5 text-[10px] font-bold text-[#C5A059]">
                        <Check className="h-3 w-3" /> Sonó
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-[#5C6660]">{s.artist}</p>
                  {s.note && <p className="mt-0.5 truncate text-[11px] italic text-[#5C6660]">“{s.note}”</p>}
                </div>

                <button
                  type="button"
                  disabled={!isAccepting || s.status === 'played' || voteMutation.isPending}
                  onClick={() => voteMutation.mutate(s.id)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#C5A059] bg-white px-3 py-1.5 text-xs font-bold text-[#14261F] transition active:scale-95 disabled:opacity-50"
                >
                  <Flame className="h-3.5 w-3.5 text-[#C5A059]" />
                  <span>{s.votes_count}</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

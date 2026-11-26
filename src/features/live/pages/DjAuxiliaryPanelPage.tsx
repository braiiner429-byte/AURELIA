import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bell, Disc3, Send, Sparkles, Trophy } from 'lucide-react';
import { fetchBigScreenState, sendDjCommand } from '@/features/live/api/liveApi';

export function DjAuxiliaryPanelPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [senderLabel, setSenderLabel] = useState('Cabina DJ');
  const [message, setMessage] = useState('');
  const [sentBanner, setSentBanner] = useState<string | null>(null);

  const screenQuery = useQuery({
    queryKey: ['dj-aux', slug],
    queryFn: () => fetchBigScreenState(slug),
    enabled: Boolean(slug),
    refetchInterval: 10000,
  });

  const sendMutation = useMutation({
    mutationFn: (type: 'request_scene' | 'dj_alert' | 'cue_ready') =>
      sendDjCommand({
        slug,
        commandType: type,
        senderLabel,
        payload: { message: message.trim() || 'Solicitud de cambio en pantalla' },
      }),
    onSuccess: () => {
      setMessage('');
      setSentBanner('Aviso enviado al Director del Control Center.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    sendMutation.mutate('dj_alert');
  };

  return (
    <div className="min-h-screen bg-[#0F1318] p-4 text-[#FAF7F2] sm:p-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C5A059]/25 pb-4">
          <div>
            <Link
              to={`/e/${slug}/dj`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C5A059]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Cabina Musical Pública
            </Link>
            <h1 className="mt-1 flex items-center gap-2 font-serif text-2xl font-bold">
              <Disc3 className="h-6 w-6 text-[#C5A059]" />
              Panel Auxiliar DJ &amp; Animador
            </h1>
            <p className="text-xs text-white/60">
              {screenQuery.data?.event?.title ?? slug} · Permisos limitados de coordinación
            </p>
          </div>
          <Link
            to={`/e/${slug}/ranking`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A059]/50 px-3.5 py-1.5 text-xs font-bold text-[#C5A059]"
          >
            <Trophy className="h-3.5 w-3.5" />
            Ver Ranking
          </Link>
        </div>

        {/* Estado actual en pantalla */}
        <div className="rounded-2xl border border-white/10 bg-[#161C24] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C5A059]">
            Proyectándose en Pantalla Gigante
          </p>
          <p className="mt-1 font-serif text-xl font-bold">
            {screenQuery.data?.program_state?.is_black_screen
              ? 'Pantalla Negra (Standby)'
              : screenQuery.data?.scene?.title ?? 'Bienvenida'}
          </p>
        </div>

        {/* Solicitar escena o enviar aviso al Director */}
        <div className="rounded-2xl border border-[#C5A059]/30 bg-[#161C24] p-5 space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <Bell className="h-4 w-4 text-[#C5A059]" />
            Comunicación Directa con el Director
          </h2>

          {sentBanner && (
            <div className="rounded-xl bg-emerald-900/40 px-3.5 py-2 text-xs font-semibold text-emerald-200">
              {sentBanner}
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-3">
            {[
              { label: 'Pedir Escena Cabina DJ', msg: 'Listo bloque de votaciones DJ' },
              { label: 'Pedir Hora Loca', msg: '¡Animador listo para Hora Loca!' },
              { label: 'Pedir Ranking en Pantalla', msg: 'Proyectar Ranking de Mesas' },
            ].map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() =>
                  void sendDjCommand({
                    slug,
                    commandType: 'request_scene',
                    senderLabel,
                    payload: { message: q.msg },
                  }).then(() => setSentBanner(`Solicitud "${q.label}" enviada.`))
                }
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#C5A059]/40 bg-black/30 px-3 py-2.5 text-xs font-semibold text-[#C5A059] hover:bg-[#C5A059]/10"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {q.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text"
              value={senderLabel}
              onChange={(e) => setSenderLabel(e.target.value)}
              placeholder="Tu rol (ej. DJ Principal / Animador)"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
            />
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Escribe un aviso para el Director..."
                className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                disabled={sendMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5A059] px-4 py-2 text-xs font-bold text-[#14261F]"
              >
                <Send className="h-3.5 w-3.5" />
                Enviar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

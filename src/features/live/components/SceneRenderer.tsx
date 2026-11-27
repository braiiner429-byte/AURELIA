import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Camera,
  Clock,
  Crown,
  Disc3,
  Gift,
  Heart,
  PartyPopper,
  Sparkles,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import { resolveSignedUrlsForPaths } from '@/features/events/api/eventsApi';
import { fetchEventRankings, fetchTriviaRoundView, listPublicSongRequests } from '@/features/play/api/playApi';
import { useServerCountdown } from '@/features/play/hooks/usePlayRealtime';
import type { BigScreenStatePayload, LiveProgramState, LiveScene } from '@/types/live.types';

interface SceneRendererProps {
  data: BigScreenStatePayload;
  overrideScene?: LiveScene | null;
  overridePayload?: Record<string, unknown>;
  compact?: boolean;
  ignoreBlackScreen?: boolean;
}

export function SceneRenderer({
  data,
  overrideScene,
  overridePayload,
  compact = false,
  ignoreBlackScreen = false,
}: SceneRendererProps) {
  const event = data.event;
  const program: LiveProgramState | null = data.program_state;
  const scene = overrideScene ?? data.scene;
  const payload = overridePayload ?? scene?.config_json ?? {};
  const isBlack = !ignoreBlackScreen && (program?.is_black_screen || scene?.scene_type === 'black_screen');

  const [slideIdx, setSlideIdx] = useState(0);
  const [msgIdx, setMsgIdx] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});

  const theme = useMemo(() => {
    const pub = (event?.published_config ?? {}) as {
      theme?: { primaryColor?: string; secondaryColor?: string; backgroundColor?: string };
    };
    return {
      primary: String(payload.primaryColor || pub.theme?.primaryColor || '#14261F'),
      accent: String(payload.accentColor || pub.theme?.secondaryColor || '#C5A059'),
      bg: String(payload.backgroundColor || pub.theme?.backgroundColor || '#FAF7F2'),
    };
  }, [event?.published_config, payload.primaryColor, payload.accentColor, payload.backgroundColor]);

  const photos = data.approved_photos ?? [];
  const messages = data.approved_messages ?? [];

  // Precarga selectiva de fotos visibles / próximas (no descarga el álbum completo)
  useEffect(() => {
    if (!scene || !['photo_slideshow', 'photo_mosaic', 'audiovisual_mural', 'media'].includes(scene.scene_type)) return;
    if (photos.length === 0) return;
    const pathsToLoad =
      scene.scene_type === 'photo_mosaic' || scene.scene_type === 'audiovisual_mural'
        ? Array.from(
            new Set([
              ...photos.slice(0, 6).map((p) => p.thumb_path || p.original_path),
              photos[slideIdx % photos.length]?.original_path,
            ].filter(Boolean)),
          )
        : [
            photos[slideIdx % photos.length]?.original_path,
            photos[(slideIdx + 1) % photos.length]?.original_path,
          ].filter(Boolean);

    void resolveSignedUrlsForPaths(pathsToLoad).then((urls) =>
      setPhotoUrls((prev) => ({ ...prev, ...urls })),
    );
  }, [scene?.scene_type, slideIdx, photos.length]);

  // Avance automático en slideshow, mensajes y mural audiovisual
  useEffect(() => {
    if ((scene?.scene_type === 'photo_slideshow' || scene?.scene_type === 'audiovisual_mural') && photos.length > 1) {
      const intervalSec = Number(payload.intervalSeconds ?? 6);
      const t = window.setInterval(() => setSlideIdx((i) => (i + 1) % photos.length), intervalSec * 1000);
      return () => window.clearInterval(t);
    }
  }, [scene?.scene_type, photos.length, payload.intervalSeconds]);

  useEffect(() => {
    if ((scene?.scene_type === 'guest_messages' || scene?.scene_type === 'audiovisual_mural') && messages.length > 1) {
      const intervalSec = Number(payload.intervalSeconds ?? 8);
      const t = window.setInterval(() => setMsgIdx((i) => (i + 1) % messages.length), intervalSec * 1000);
      return () => window.clearInterval(t);
    }
  }, [scene?.scene_type, messages.length, payload.intervalSeconds]);

  // Generación de QR en alta resolución para escena qr_display y audiovisual_mural
  useEffect(() => {
    if ((scene?.scene_type !== 'qr_display' && scene?.scene_type !== 'audiovisual_mural') || !event?.slug) return;
    const target = String(payload.qrTarget ?? (scene.scene_type === 'audiovisual_mural' ? 'camera' : 'memories'));
    const path =
      target === 'camera'
        ? `/${event.slug}/camara`
        : target === 'play'
          ? `/e/${event.slug}/play`
          : target === 'dj'
            ? `/e/${event.slug}/dj`
            : target === 'messages'
              ? `/e/${event.slug}/messages`
              : target === 'welcome'
                ? `/e/${event.slug}`
                : `/e/${event.slug}/memories`;
    const fullUrl = `${window.location.origin}${path}`;
    void QRCode.toDataURL(fullUrl, {
      width: compact ? 220 : 520,
      margin: 2,
      color: { dark: '#14261F', light: '#FAF7F2' },
    }).then(setQrDataUrl);
  }, [scene?.scene_type, payload.qrTarget, event?.slug, compact]);

  // Rankings / Trivia / DJ solo cuando la escena lo requiere
  const rankingQuery = useQuery({
    queryKey: ['screen', 'ranking', event?.slug],
    queryFn: () => fetchEventRankings(event!.slug),
    enabled: Boolean(event?.slug && scene && ['leaderboard', 'winner', 'audiovisual_mural'].includes(scene.scene_type)),
    refetchInterval: 8000,
  });

  const triviaActivityId = data.play_live_state?.active_activity_id;
  const triviaQuery = useQuery({
    queryKey: ['screen', 'trivia', triviaActivityId, data.play_live_state?.active_round_id, data.play_live_state?.updated_at],
    queryFn: () => fetchTriviaRoundView(triviaActivityId!, data.play_live_state?.active_round_id),
    enabled: Boolean(triviaActivityId && scene?.scene_type === 'trivia'),
    refetchInterval: 5000,
  });

  const djQuery = useQuery({
    queryKey: ['screen', 'dj', triviaActivityId],
    queryFn: () => listPublicSongRequests(triviaActivityId!),
    enabled: Boolean(triviaActivityId && scene?.scene_type === 'dj_poll'),
    refetchInterval: 6000,
  });

  const timerSeconds = useServerCountdown(
    program?.active_timer_status === 'running' ? program.active_timer_ends_at : null,
    data.server_now,
  );
  const triviaSeconds = useServerCountdown(
    triviaQuery.data?.round?.status === 'active' ? triviaQuery.data.round.ends_at : null,
    triviaQuery.data?.server_now,
  );

  if (isBlack) {
    return <div className="flex h-full w-full items-center justify-center bg-black text-white/10" />;
  }

  const reactions = data.play_live_state?.payload_json?.reactions;
  const headingClass = compact ? 'text-xl sm:text-2xl' : 'text-4xl sm:text-6xl lg:text-7xl';
  const subClass = compact ? 'text-xs' : 'text-lg sm:text-2xl';

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden p-6 sm:p-10"
      style={{
        background: `radial-gradient(circle at top, #1F3A30 0%, ${theme.primary} 55%, #09120E 100%)`,
        color: '#FAF7F2',
      }}
    >
      {/* Cabecera discreta institucional */}
      <div className="flex items-center justify-between gap-4 opacity-90">
        <div className="flex items-center gap-2">
          <Crown className={compact ? 'h-4 w-4 text-[#C5A059]' : 'h-7 w-7 text-[#C5A059]'} />
          <span
            className={`font-display font-bold uppercase tracking-[0.28em] text-[#C5A059] ${
              compact ? 'text-[10px]' : 'text-sm sm:text-base'
            }`}
          >
            AUREVIA LIVE · {event?.title}
          </span>
        </div>

        {/* Reacciones agregadas */}
        {reactions && !compact && (
          <div className="flex items-center gap-4 rounded-full border border-[#C5A059]/30 bg-black/30 px-4 py-1.5 text-sm font-mono">
            <span className="inline-flex items-center gap-1"><Heart className="h-4 w-4 text-rose-400" /> {reactions.heart ?? 0}</span>
            <span className="inline-flex items-center gap-1"><ThumbsUp className="h-4 w-4 text-amber-300" /> {reactions.clap ?? 0}</span>
            <span className="inline-flex items-center gap-1"><PartyPopper className="h-4 w-4 text-emerald-300" /> {reactions.party ?? 0}</span>
            <span className="inline-flex items-center gap-1"><Sparkles className="h-4 w-4 text-[#C5A059]" /> {reactions.star ?? 0}</span>
          </div>
        )}
      </div>

      {/* Contenido central según tipo de escena */}
      <div className="my-auto flex flex-col items-center justify-center text-center">
        {(!scene || scene.scene_type === 'welcome' || scene.scene_type === 'closing') && (
          <div className="max-w-4xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#C5A059]">
              {scene?.scene_type === 'closing' ? 'Gracias por acompañarnos' : 'Celebración Oficial'}
            </p>
            <h1 className={`font-serif font-bold leading-tight text-[#FAF7F2] ${headingClass}`}>
              {String(payload.headline || event?.title || 'Bienvenidos')}
            </h1>
            <p className={`mx-auto max-w-2xl text-[#FAF7F2]/80 ${subClass}`}>
              {String(payload.subtext || event?.subtitle || '')}
            </p>
          </div>
        )}

        {scene?.scene_type === 'announcement' && (
          <div className="max-w-4xl space-y-4 rounded-3xl border border-[#C5A059]/40 bg-black/25 p-8 backdrop-blur-md">
            <Sparkles className="mx-auto h-10 w-10 text-[#C5A059]" />
            <h1 className={`font-serif font-bold text-[#C5A059] ${headingClass}`}>
              {String(payload.headline || scene.title)}
            </h1>
            <p className={`text-[#FAF7F2] ${subClass}`}>{String(payload.body || '')}</p>
          </div>
        )}

        {scene?.scene_type === 'countdown' && (
          <div className="space-y-4">
            <p className="text-sm font-bold uppercase tracking-[0.28em] text-[#C5A059]">
              {program?.active_timer_label || String(payload.headline || 'Momento Especial')}
            </p>
            <div
              className={`font-mono font-bold tracking-tight text-white ${
                compact ? 'text-4xl' : 'text-7xl sm:text-9xl'
              }`}
            >
              {program?.active_timer_status === 'paused'
                ? `${Math.floor((program.active_timer_paused_remaining ?? 0) / 60)
                    .toString()
                    .padStart(2, '0')}:${((program.active_timer_paused_remaining ?? 0) % 60)
                    .toString()
                    .padStart(2, '0')}`
                : `${Math.floor(timerSeconds / 60)
                    .toString()
                    .padStart(2, '0')}:${(timerSeconds % 60).toString().padStart(2, '0')}`}
            </div>
            <p className={`text-[#FAF7F2]/75 ${subClass}`}>
              {program?.active_timer_status === 'paused' ? 'Temporizador en Pausa' : '¡Prepárense!'}
            </p>
          </div>
        )}

        {scene?.scene_type === 'photo_slideshow' && (
          <div className="w-full max-w-4xl">
            {photos.length === 0 ? (
              <div className="space-y-2">
                <Camera className="mx-auto h-12 w-12 text-[#C5A059]" />
                <p className={subClass}>Esperando fotografías aprobadas en AUREVIA Memories...</p>
              </div>
            ) : (
              (() => {
                const current = photos[slideIdx % photos.length];
                const url = photoUrls[current.original_path] || photoUrls[current.thumb_path];
                return (
                  <div className="space-y-3">
                    {url ? (
                      <img
                        src={url}
                        alt={current.caption || 'Recuerdo'}
                        className={`mx-auto rounded-2xl border-2 border-[#C5A059]/50 object-contain shadow-2xl ${
                          compact ? 'max-h-40' : 'max-h-[62vh]'
                        }`}
                      />
                    ) : (
                      <div className="py-12 text-xs text-white/60">Cargando fotografía...</div>
                    )}
                    <p className={compact ? 'text-xs' : 'text-lg font-medium text-[#C5A059]'}>
                      {current.participant_name}
                      {current.caption ? ` · “${current.caption}”` : ''}
                    </p>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {scene?.scene_type === 'photo_mosaic' && (
          <div className="w-full max-w-5xl">
            {photos.length === 0 ? (
              <p className={subClass}>Aún no hay fotos aprobadas para el mosaico.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2.5">
                {photos.slice(0, 8).map((p) => {
                  const u = photoUrls[p.thumb_path] || photoUrls[p.original_path];
                  return (
                    <div
                      key={p.id}
                      className="aspect-square overflow-hidden rounded-xl border border-[#C5A059]/40 bg-black/30"
                    >
                      {u && <img src={u} alt={p.participant_name} className="h-full w-full object-cover" />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {scene?.scene_type === 'guest_messages' && (
          <div className="max-w-4xl">
            {messages.length === 0 ? (
              <p className={subClass}>Esperando dedicatorias aprobadas de los invitados...</p>
            ) : (
              (() => {
                const cur = messages[msgIdx % messages.length];
                return (
                  <div className="space-y-4 rounded-3xl border border-[#C5A059]/40 bg-black/25 p-8">
                    <p className={`font-serif italic leading-relaxed text-[#FAF7F2] ${compact ? 'text-sm' : 'text-3xl sm:text-4xl'}`}>
                      “{cur.message_text}”
                    </p>
                    <p className="text-sm font-bold uppercase tracking-widest text-[#C5A059]">
                      — {cur.author_name}
                    </p>
                    {cur.signature_data_url && !compact && (
                      <img
                        src={cur.signature_data_url}
                        alt="Firma"
                        className="mx-auto max-h-20 rounded bg-white/90 px-4 py-1"
                      />
                    )}
                  </div>
                );
              })()
            )}
          </div>
        )}

        {scene?.scene_type === 'qr_display' && (
          <div className="flex flex-col items-center gap-4">
            {qrDataUrl && (
              <div className="rounded-3xl border-4 border-[#C5A059] bg-[#FAF7F2] p-4 shadow-2xl">
                <img src={qrDataUrl} alt="QR Interactivo" className={compact ? 'h-28 w-28' : 'h-64 w-64 sm:h-80 sm:w-80'} />
              </div>
            )}
            <h2 className={`font-serif font-bold text-[#C5A059] ${compact ? 'text-base' : 'text-3xl sm:text-4xl'}`}>
              {scene.title}
            </h2>
            <p className={`max-w-xl text-[#FAF7F2]/85 ${compact ? 'text-[11px]' : 'text-lg'}`}>
              {String(payload.instruction || 'Escanea este código con la cámara de tu celular para participar.')}
            </p>
          </div>
        )}

        {scene?.scene_type === 'trivia' && (
          <div className="w-full max-w-4xl space-y-4">
            {!triviaQuery.data?.question ? (
              <p className={subClass}>Preparando siguiente pregunta de Trivia Live...</p>
            ) : (
              <>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A059] bg-black/30 px-4 py-1 font-mono text-sm font-bold text-[#C5A059]">
                  <Clock className="h-4 w-4" />
                  {triviaQuery.data.reveal_correct ? 'Ronda Cerrada' : `${triviaSeconds}s`}
                </div>
                <h2 className={`font-serif font-bold ${compact ? 'text-base' : 'text-3xl sm:text-5xl'}`}>
                  {triviaQuery.data.question.question_text}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {triviaQuery.data.options.map((opt, idx) => (
                    <div
                      key={opt.id}
                      className={`rounded-2xl border p-4 text-left font-semibold ${
                        triviaQuery.data?.reveal_correct && opt.is_correct
                          ? 'border-emerald-400 bg-emerald-600/40 text-white'
                          : 'border-[#C5A059]/40 bg-black/30 text-[#FAF7F2]'
                      } ${compact ? 'text-xs p-2' : 'text-lg sm:text-xl'}`}
                    >
                      <span className="mr-2 font-bold text-[#C5A059]">{String.fromCharCode(65 + idx)}.</span>
                      {opt.option_text}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {(scene?.scene_type === 'leaderboard' || scene?.scene_type === 'winner') && (
          <div className="w-full max-w-3xl space-y-3">
            <div className="flex items-center justify-center gap-2 text-[#C5A059]">
              <Trophy className={compact ? 'h-5 w-5' : 'h-9 w-9'} />
              <h2 className={`font-serif font-bold ${compact ? 'text-lg' : 'text-4xl'}`}>
                {scene.scene_type === 'winner' ? 'Ganadores Destacados' : 'Clasificación en Vivo'}
              </h2>
            </div>
            <div className="space-y-2">
              {(rankingQuery.data?.teams?.length ? rankingQuery.data.teams.slice(0, 5) : []).map((t, i) => (
                <div
                  key={t.team_id}
                  className="flex items-center justify-between rounded-2xl border border-[#C5A059]/30 bg-black/30 px-5 py-3"
                >
                  <span className={compact ? 'text-xs font-bold' : 'text-xl font-bold'}>
                    #{i + 1} · {t.team_name}
                  </span>
                  <span className={`font-mono font-bold text-[#C5A059] ${compact ? 'text-xs' : 'text-2xl'}`}>
                    {t.total_points} pts
                  </span>
                </div>
              ))}
              {(!rankingQuery.data?.teams?.length && (rankingQuery.data?.individual ?? []).slice(0, 5).map((r, i) => (
                <div
                  key={r.participant_id}
                  className="flex items-center justify-between rounded-2xl border border-[#C5A059]/30 bg-black/30 px-5 py-3"
                >
                  <span className={compact ? 'text-xs font-bold' : 'text-xl font-bold'}>
                    #{i + 1} · {r.display_name}
                  </span>
                  <span className={`font-mono font-bold text-[#C5A059] ${compact ? 'text-xs' : 'text-2xl'}`}>
                    {r.total_points} pts
                  </span>
                </div>
              )))}
            </div>
          </div>
        )}

        {scene?.scene_type === 'raffle' && (
          <div className="space-y-4">
            <Gift className="mx-auto h-16 w-16 text-[#C5A059]" />
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-[#C5A059]">
              Ruleta VIP · Resultado Oficial
            </p>
            {data.play_live_state?.payload_json?.last_raffle_result ? (
              <div className="space-y-2">
                <h2 className={`font-serif font-bold text-white ${headingClass}`}>
                  ¡{data.play_live_state.payload_json.last_raffle_result.winner_label}!
                </h2>
                <p className={`text-[#C5A059] ${subClass}`}>
                  <Award className="mr-1.5 inline h-6 w-6" />
                  {data.play_live_state.payload_json.last_raffle_result.prize_title}
                </p>
              </div>
            ) : (
              <p className={subClass}>Esperando el siguiente giro de la Ruleta VIP...</p>
            )}
          </div>
        )}

        {scene?.scene_type === 'audiovisual_mural' && (
          <div className="grid w-full max-w-6xl gap-4 md:grid-cols-12 items-stretch text-left animate-fade-in">
            {/* Columna Izquierda: Foto destacada + Mosaico */}
            <div className="md:col-span-7 flex flex-col gap-3">
              {photos.length > 0 ? (
                <div className="relative overflow-hidden rounded-3xl border border-[#C5A059]/45 bg-black/40 aspect-video shadow-2xl">
                  {(() => {
                    const p = photos[slideIdx % photos.length];
                    const url = photoUrls[p.original_path] || photoUrls[p.thumb_path];
                    return url ? (
                      <>
                        <img
                          src={url}
                          alt={p.caption || p.participant_name}
                          className="h-full w-full object-cover transition-all duration-700"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4">
                          <p className="text-xs font-bold uppercase tracking-widest text-[#C5A059]">
                            Fotografía Destacada · {p.participant_name}
                          </p>
                          {p.caption && <p className="text-sm text-white/90">{p.caption}</p>}
                        </div>
                      </>
                    ) : null;
                  })()}
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-3xl border border-white/10 bg-black/30 text-xs text-white/60">
                  Esperando fotografías aprobadas...
                </div>
              )}

              {photos.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {photos.slice(0, 4).map((p) => {
                    const thumb = photoUrls[p.thumb_path || p.original_path];
                    return (
                      <div key={p.id} className="aspect-square overflow-hidden rounded-xl border border-[#C5A059]/30 bg-black/30">
                        {thumb && <img src={thumb} alt={p.participant_name} className="h-full w-full object-cover" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Columna Derecha: Dedicatoria + Ranking + QR e instrucciones */}
            <div className="md:col-span-5 flex flex-col justify-between gap-3">
              <div className="rounded-3xl border border-[#C5A059]/35 bg-black/35 p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C5A059]">
                  Dedicatorias en Vivo
                </p>
                {messages.length > 0 ? (
                  <div className="mt-2">
                    <p className={compact ? 'text-xs italic text-white/90' : 'font-serif text-xl italic text-white'}>
                      "{messages[msgIdx % messages.length].message_text}"
                    </p>
                    <p className="mt-2 text-xs font-bold text-[#C5A059]">
                      — {messages[msgIdx % messages.length].author_name}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-white/60">Escanea el QR para dejar una dedicatoria.</p>
                )}
              </div>

              {Boolean(payload.showRanking ?? true) && (rankingQuery.data?.teams?.length ?? 0) > 0 && (
                <div className="rounded-3xl border border-[#C5A059]/30 bg-black/35 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
                    Top Mesas
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {(rankingQuery.data?.teams ?? []).slice(0, 3).map((r, i) => (
                      <div key={r.team_id} className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">#{i + 1} {r.team_name}</span>
                        <span className="font-mono font-bold text-[#C5A059]">{r.total_points} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 rounded-3xl border border-[#C5A059]/40 bg-black/40 p-4">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt="QR Participación"
                    className={compact ? 'h-16 w-16 rounded-xl bg-white p-1' : 'h-24 w-24 rounded-2xl bg-white p-1.5'}
                  />
                )}
                <div>
                  <p className="text-xs font-bold text-[#F3DFA2]">¡Participa desde tu celular!</p>
                  <p className="mt-1 text-[11px] text-white/75">
                    Escanea el código QR para tomar fotos con marco, dejar mensajes de voz o dedicatorias.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {scene?.scene_type === 'dj_poll' && (
          <div className="w-full max-w-3xl space-y-3">
            <div className="flex items-center justify-center gap-2 text-[#C5A059]">
              <Disc3 className="h-8 w-8" />
              <h2 className={`font-serif font-bold ${compact ? 'text-lg' : 'text-4xl'}`}>
                Cabina DJ · Más Votadas
              </h2>
            </div>
            <div className="space-y-2">
              {(djQuery.data ?? []).slice(0, 5).map((s, i) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-2xl border border-[#C5A059]/30 bg-black/30 px-5 py-3"
                >
                  <span className={compact ? 'text-xs font-bold' : 'text-xl font-bold'}>
                    #{i + 1} · {s.title} — {s.artist}
                  </span>
                  <span className="font-mono font-bold text-[#C5A059]">{s.votes_count} votos</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pie discreto */}
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-white/45">
        <span>AUREVIA LIVE</span>
        <span>Rev #{program?.revision ?? 1}</span>
      </div>
    </div>
  );
}

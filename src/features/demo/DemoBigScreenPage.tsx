import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Award,
  Crown,
  Disc3,
  Gift,
  Heart,
  Maximize2,
  Minimize2,
  PartyPopper,
  Sparkles,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import {
  loadDemoSession,
  saveDemoSession,
  type DemoLiveSceneKey,
  type DemoSessionState,
} from '@/features/demo/demoSessionStore';

const SCENE_BUTTONS: Array<{ key: DemoLiveSceneKey; label: string }> = [
  { key: 'welcome', label: 'Bienvenida' },
  { key: 'photo_mosaic', label: 'Mosaico de Fotos' },
  { key: 'audiovisual_mural', label: 'Mural Audiovisual' },
  { key: 'guest_messages', label: 'Dedicatorias' },
  { key: 'trivia', label: 'Preguntas en Vivo' },
  { key: 'leaderboard', label: 'Tabla de Puntos' },
  { key: 'raffle', label: 'Ruleta de Premios' },
  { key: 'dj_poll', label: 'Cabina Musical' },
  { key: 'countdown', label: 'Hora Loca' },
  { key: 'qr_display', label: 'Código QR para Fotos' },
];

export function DemoBigScreenPage({
  forcedSlug,
}: {
  forcedSlug?: DemoSlug;
} = {}) {
  const { demoSlug = 'boda-valeria-alejandro' } = useParams<{ demoSlug: string }>();
  const resolvedSlug = forcedSlug ?? demoSlug;
  const def = DEMO_EVENTS[(resolvedSlug as DemoSlug) in DEMO_EVENTS ? (resolvedSlug as DemoSlug) : 'boda-valeria-alejandro'];
  const [state, setState] = useState<DemoSessionState>(() => loadDemoSession(def.slug));
  const [qrUrl, setQrUrl] = useState('');
  const [countdownLeft, setCountdownLeft] = useState(180);
  const [isFs, setIsFs] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setState(loadDemoSession(def.slug));
  }, [def.slug]);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(`aurevia-demo-${def.slug}-${state.sessionId}`);
    ch.onmessage = (ev) => {
      if (ev.data) setState(ev.data as DemoSessionState);
    };
    return () => ch.close();
  }, [def.slug, state.sessionId]);

  useEffect(() => {
    const target = `${window.location.origin}/demo/${def.slug}`;
    void QRCode.toDataURL(target, {
      width: 420,
      margin: 2,
      color: { dark: '#193B32', light: '#FAF8F3' },
    }).then(setQrUrl);
  }, [def.slug]);

  useEffect(() => {
    if (!state.countdownEndsAt) {
      setCountdownLeft(180);
      return;
    }
    const tick = () => {
      setCountdownLeft(Math.max(0, Math.ceil((state.countdownEndsAt! - Date.now()) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [state.countdownEndsAt]);

  const setScene = (scene: DemoLiveSceneKey) => {
    const next: DemoSessionState = {
      ...state,
      liveScene: scene,
      countdownEndsAt: scene === 'countdown' ? Date.now() + 180_000 : state.countdownEndsAt,
    };
    setState(next);
    saveDemoSession(def.slug, next);
  };

  const toggleFs = async () => {
    try {
      if (!document.fullscreenElement && rootRef.current) {
        await rootRef.current.requestFullscreen();
        setIsFs(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFs(false);
      }
    } catch {
      // ignore
    }
  };

  const theme = def.config.theme;
  const getTableTotal = (t: (typeof def.tables)[number]) =>
    t.basePoints + (t.id === def.tables[2]?.id ? state.myPoints : 0);
  const sortedTables = [...def.tables].sort((a, b) => getTableTotal(b) - getTableTotal(a));

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-screen flex-col justify-between overflow-hidden p-6 sm:p-10 select-none"
      style={{
        background: `radial-gradient(circle at top, ${theme.primaryColor} 0%, #090C0B 90%)`,
        color: '#FAF8F3',
      }}
    >
      {/* Cabecera de pantalla */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to={`/demo/${def.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/30 px-3 py-1.5 text-xs font-semibold text-white/90 hover:bg-black/50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a la invitación de prueba
          </Link>
          <span className="text-xs font-bold uppercase tracking-[0.25em]" style={{ color: theme.accentColor }}>
            {def.headline} · Pantalla Gigante de Prueba
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 rounded-full border border-white/15 bg-black/35 px-4 py-1.5 font-mono text-xs sm:flex">
            <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5 text-rose-400" /> {state.reactions.heart}</span>
            <span className="inline-flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5 text-amber-300" /> {state.reactions.clap}</span>
            <span className="inline-flex items-center gap-1"><PartyPopper className="h-3.5 w-3.5 text-emerald-300" /> {state.reactions.party}</span>
            <span className="inline-flex items-center gap-1"><Sparkles className="h-3.5 w-3.5 text-[#B99A61]" /> {state.reactions.star}</span>
          </div>
          <button
            type="button"
            onClick={() => void toggleFs()}
            className="rounded-full bg-black/40 p-2 text-white/80 hover:bg-black/70"
            title="Pantalla completa"
          >
            {isFs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Escena Proyectada */}
      <div className="my-auto flex flex-col items-center justify-center py-8 text-center">
        {state.liveScene === 'welcome' && (
          <div className="max-w-4xl space-y-4">
            <Crown className="mx-auto h-10 w-10" style={{ color: theme.accentColor }} />
            <p className="text-xs font-bold uppercase tracking-[0.3em]" style={{ color: theme.accentColor }}>
              {def.categoryLabel}
            </p>
            <h1 className="font-serif text-5xl font-bold sm:text-7xl">{def.headline}</h1>
            <p className="mx-auto max-w-2xl text-base text-white/80 sm:text-xl">
              {def.config.subtitle}
            </p>
          </div>
        )}

        {state.liveScene === 'photo_mosaic' && (
          <div className="w-full max-w-5xl space-y-4">
            <h2 className="font-serif text-3xl font-bold sm:text-4xl" style={{ color: theme.accentColor }}>
              Mosaico de Recuerdos en Vivo
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {state.photos.slice(0, 8).map((p) => (
                <div key={p.id} className="overflow-hidden rounded-2xl border border-white/20 bg-black/40">
                  <img src={p.dataUrl} alt={p.title} className="aspect-[4/3] w-full object-cover" />
                  <p className="truncate px-2 py-1.5 text-[11px] text-white/80">{p.author}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {state.liveScene === 'guest_messages' && (
          <div className="max-w-3xl space-y-4">
            <h2 className="font-serif text-3xl font-bold" style={{ color: theme.accentColor }}>
              Dedicatorias de Nuestros Invitados
            </h2>
            {state.messages[0] && (
              <div className="rounded-3xl border border-white/20 bg-black/35 p-8">
                <p className="font-serif text-2xl italic leading-relaxed sm:text-4xl">
                  “{state.messages[0].text}”
                </p>
                <p className="mt-4 text-sm font-bold uppercase tracking-widest" style={{ color: theme.accentColor }}>
                  — {state.messages[0].author}
                </p>
              </div>
            )}
          </div>
        )}

        {state.liveScene === 'trivia' && def.trivia[0] && (
          <div className="w-full max-w-4xl space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.25em]" style={{ color: theme.accentColor }}>
              Trivia Live en Pantalla
            </p>
            <h2 className="font-serif text-3xl font-bold sm:text-5xl">{def.trivia[0].question}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {def.trivia[0].options.map((opt, idx) => (
                <div
                  key={opt}
                  className="rounded-2xl border border-white/20 bg-black/35 p-4 text-left text-lg font-semibold"
                >
                  <span className="mr-2 font-bold" style={{ color: theme.accentColor }}>
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  {opt}
                </div>
              ))}
            </div>
          </div>
        )}

        {state.liveScene === 'leaderboard' && (
          <div className="w-full max-w-3xl space-y-4">
            <div className="flex items-center justify-center gap-2" style={{ color: theme.accentColor }}>
              <Trophy className="h-8 w-8" />
              <h2 className="font-serif text-4xl font-bold">Batalla de Mesas · Ranking</h2>
            </div>
            <div className="space-y-2.5">
              {sortedTables.map((t, i) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-2xl border border-white/15 bg-black/35 px-5 py-3.5 text-lg font-bold"
                >
                  <span>#{i + 1} · {t.name}</span>
                  <span className="font-mono" style={{ color: theme.accentColor }}>
                    {t.basePoints + (t.id === def.tables[2]?.id ? state.myPoints : 0)} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {state.liveScene === 'raffle' && (
          <div className="space-y-4">
            <Gift className="mx-auto h-16 w-16" style={{ color: theme.accentColor }} />
            <p className="text-xs font-bold uppercase tracking-[0.25em]" style={{ color: theme.accentColor }}>
              Ruleta VIP · Sorteo Demo
            </p>
            {state.lastRaffleWinner ? (
              <>
                <h2 className="font-serif text-5xl font-bold">¡{state.lastRaffleWinner.winner}!</h2>
                <p className="text-xl" style={{ color: theme.accentColor }}>
                  <Award className="mr-1.5 inline h-5 w-5" />
                  {state.lastRaffleWinner.prize}
                </p>
              </>
            ) : (
              <p className="text-lg text-white/80">Gira la Ruleta VIP desde el portal para ver al ganador aquí.</p>
            )}
          </div>
        )}

        {state.liveScene === 'dj_poll' && (
          <div className="w-full max-w-3xl space-y-4">
            <div className="flex items-center justify-center gap-2" style={{ color: theme.accentColor }}>
              <Disc3 className="h-8 w-8" />
              <h2 className="font-serif text-4xl font-bold">Cabina DJ · Votaciones</h2>
            </div>
            <div className="space-y-2">
              {[...def.songs, ...state.songs.filter((s) => !def.songs.some((d) => d.id === s.id))]
                .sort((a, b) => b.votes - a.votes)
                .slice(0, 4)
                .map((s, i) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-2xl border border-white/15 bg-black/35 px-5 py-3 text-lg"
                  >
                    <span className="font-bold">#{i + 1} · {s.title} — {s.artist}</span>
                    <span className="font-mono font-bold" style={{ color: theme.accentColor }}>
                      {state.songs.find((x) => x.id === s.id)?.votes ?? s.votes} votos
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {state.liveScene === 'countdown' && (
          <div className="space-y-4">
            <p className="text-sm font-bold uppercase tracking-[0.3em]" style={{ color: theme.accentColor }}>
              Hora Loca · Cuenta Regresiva
            </p>
            <div className="font-mono text-7xl font-bold sm:text-9xl">
              {Math.floor(countdownLeft / 60).toString().padStart(2, '0')}:
              {(countdownLeft % 60).toString().padStart(2, '0')}
            </div>
          </div>
        )}

        {state.liveScene === 'audiovisual_mural' && (
          <div className="grid w-full max-w-6xl gap-4 md:grid-cols-12 items-stretch text-left">
            <div className="md:col-span-7 flex flex-col gap-3">
              {state.photos[0] && (
                <div className="relative overflow-hidden rounded-3xl border bg-black/40 aspect-video shadow-2xl" style={{ borderColor: theme.accentColor }}>
                  <img src={state.photos[0].dataUrl} alt={state.photos[0].title} className="h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4">
                    <p className="text-xs font-bold uppercase tracking-widest" style={{ color: theme.accentColor }}>
                      Fotografía Destacada · {state.photos[0].author}
                    </p>
                    <p className="text-sm text-white/90">{state.photos[0].title}</p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                {state.photos.slice(0, 3).map((p) => (
                  <div key={p.id} className="aspect-video overflow-hidden rounded-xl border border-white/15 bg-black/30">
                    <img src={p.dataUrl} alt={p.title} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
            <div className="md:col-span-5 flex flex-col justify-between gap-3">
              {state.messages[0] && (
                <div className="rounded-3xl border border-white/15 bg-black/40 p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.accentColor }}>
                    Dedicatorias en Vivo
                  </p>
                  <p className="mt-2 font-serif text-xl italic text-white">“{state.messages[0].text}”</p>
                  <p className="mt-2 text-xs font-bold" style={{ color: theme.accentColor }}>
                    — {state.messages[0].author}
                  </p>
                </div>
              )}
              <div className="rounded-3xl border border-white/15 bg-black/40 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.accentColor }}>
                  Top Mesas
                </p>
                <div className="mt-2 space-y-1.5">
                  {sortedTables.slice(0, 3).map((t, i) => (
                    <div key={t.id} className="flex items-center justify-between text-xs font-semibold">
                      <span>#{i + 1} · {t.name}</span>
                      <span className="font-mono" style={{ color: theme.accentColor }}>{getTableTotal(t)} pts</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-3xl border border-white/15 bg-black/40 p-4">
                {qrUrl && <img src={qrUrl} alt="QR Demo" className="h-20 w-20 rounded-xl bg-[#FAF8F3] p-1" />}
                <div>
                  <p className="text-xs font-bold" style={{ color: theme.accentColor }}>Escanea y Participa</p>
                  <p className="mt-1 text-[11px] text-white/75">Toma fotos con marcos, deja tu mensaje de voz y juega en vivo.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {state.liveScene === 'qr_display' && (
          <div className="flex flex-col items-center gap-4">
            {qrUrl && (
              <div className="rounded-3xl border-4 bg-[#FAF8F3] p-4 shadow-2xl" style={{ borderColor: theme.accentColor }}>
                <img src={qrUrl} alt="QR Demo" className="h-60 w-60" />
              </div>
            )}
            <h2 className="font-serif text-3xl font-bold" style={{ color: theme.accentColor }}>
              Escanea y Participa en Vivo
            </h2>
          </div>
        )}
      </div>

      {/* Selector rápido de escenas (controles limitados de demostración) */}
      <div className="flex flex-wrap items-center justify-center gap-2 border-t border-white/10 pt-4 pb-8">
        {SCENE_BUTTONS.map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => setScene(btn.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              state.liveScene === btn.key
                ? 'bg-[#B99A61] text-[#193B32] font-bold'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Award,
  CheckCircle2,
  Crown,
  Gamepad2,
  Lock,
  Radio,
  Trophy,
  Users,
} from 'lucide-react';
import { joinPlayEvent } from '@/features/play/api/playApi';
import { DjBoothView } from '@/features/play/components/DjBoothView';
import { LiveBuzzerView } from '@/features/play/components/LiveBuzzerView';
import { LiveReactionsBar } from '@/features/play/components/LiveReactionsBar';
import { PhotoBingoView } from '@/features/play/components/PhotoBingoView';
import { QrHunterView } from '@/features/play/components/QrHunterView';
import { TableBattleView } from '@/features/play/components/TableBattleView';
import { TriviaLiveView } from '@/features/play/components/TriviaLiveView';
import { VipRaffleView } from '@/features/play/components/VipRaffleView';
import { usePlayRealtime } from '@/features/play/hooks/usePlayRealtime';
import {
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_TYPE_META,
  type ActivityLiveState,
  type PlayActivity,
} from '@/types/play.types';

interface PlayPortalPageProps {
  forceDjMode?: boolean;
}

export function PlayPortalPage({ forceDjMode = false }: PlayPortalPageProps) {
  const { slug = '', activityId } = useParams<{ slug: string; activityId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const tokenParam = searchParams.get('t');
  const tableNumRaw = searchParams.get('mesa');
  const tableNumberParam = tableNumRaw && Number.isFinite(Number(tableNumRaw)) ? Number(tableNumRaw) : null;

  const [displayNameInput, setDisplayNameInput] = useState('');
  const [joinErr, setJoinErr] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [liveStateOverride, setLiveStateOverride] = useState<ActivityLiveState | null>(null);

  const portalQuery = useQuery({
    queryKey: ['play', 'portal', slug, tokenParam, tableNumberParam],
    queryFn: () =>
      joinPlayEvent({
        slug,
        guestToken: tokenParam,
        tableNumber: tableNumberParam,
      }),
    enabled: Boolean(slug),
  });

  const ctx = portalQuery.data;
  const eventId = ctx?.event?.id;

  const { connectionStatus } = usePlayRealtime(
    eventId,
    (next) => {
      setLiveStateOverride(next);
      void queryClient.invalidateQueries({ queryKey: ['play', 'portal', slug] });
    },
    () => {
      void queryClient.invalidateQueries({ queryKey: ['play', 'portal', slug] });
    },
  );

  const liveState = liveStateOverride ?? ctx?.live_state ?? null;

  const theme = useMemo(() => {
    const pub = (ctx?.event?.published_config ?? {}) as {
      theme?: { primaryColor?: string; secondaryColor?: string; backgroundColor?: string };
    };
    return {
      primary: pub.theme?.primaryColor || '#14261F',
      accent: pub.theme?.secondaryColor || '#C5A059',
      bg: pub.theme?.backgroundColor || '#FAF7F2',
    };
  }, [ctx?.event?.published_config]);

  const activities = ctx?.activities ?? [];

  const selectedActivity: PlayActivity | undefined = useMemo(() => {
    if (forceDjMode) {
      return activities.find((a) => a.activity_type === 'dj_booth');
    }
    if (activityId) {
      return activities.find((a) => a.id === activityId);
    }
    if (liveState?.active_activity_id) {
      const liveAct = activities.find((a) => a.id === liveState.active_activity_id);
      if (liveAct) return liveAct;
    }
    return activities.find((a) => a.status === 'active') ?? activities[0];
  }, [activities, activityId, forceDjMode, liveState?.active_activity_id]);

  useEffect(() => {
    setLiveStateOverride(null);
  }, [slug]);

  const handleJoinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (displayNameInput.trim().length < 2) {
      setJoinErr('Ingresa un nombre o alias de al menos 2 caracteres.');
      return;
    }
    setJoining(true);
    setJoinErr(null);
    try {
      await joinPlayEvent({
        slug,
        displayName: displayNameInput.trim(),
        guestToken: tokenParam,
        tableNumber: tableNumberParam,
      });
      await queryClient.invalidateQueries({ queryKey: ['play', 'portal', slug] });
    } catch (err) {
      setJoinErr(err instanceof Error ? err.message : 'No fue posible registrarte.');
    } finally {
      setJoining(false);
    }
  };

  if (portalQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C5A059] border-t-[#14261F]" />
      </div>
    );
  }

  if (!ctx || ctx.error || !ctx.event) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] p-4">
        <div className="max-w-md rounded-2xl border border-[#C5A059]/40 bg-white p-6 text-center shadow-sm">
          <Gamepad2 className="mx-auto h-10 w-10 text-[#C5A059]" />
          <h1 className="mt-3 font-serif text-2xl font-bold text-[#14261F]">
            AUREVIA PLAY no disponible
          </h1>
          <p className="mt-2 text-xs text-[#5C6660]">
            {ctx?.error || 'Este evento no se encuentra publicado o en vivo.'}
          </p>
          <Link
            to={`/e/${slug}`}
            className="mt-4 inline-block rounded-full bg-[#14261F] px-5 py-2 text-xs font-bold text-[#FAF7F2]"
          >
            Volver a la invitación
          </Link>
        </div>
      </div>
    );
  }

  const refreshPortal = () => {
    void queryClient.invalidateQueries({ queryKey: ['play', 'portal', slug] });
  };

  return (
    <div className="min-h-screen pb-16" style={{ backgroundColor: theme.bg }}>
      {/* Header integrado con identidad visual del evento */}
      <header
        className="px-4 py-6 text-[#FAF7F2] shadow-md"
        style={{ background: `linear-gradient(135deg, ${theme.primary} 0%, #0C1713 100%)` }}
      >
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-[#C5A059]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C5A059]">
                AUREVIA PLAY
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold">
              <Radio
                className={`h-3 w-3 ${
                  connectionStatus === 'connected' ? 'text-emerald-400' : 'text-amber-300'
                }`}
              />
              {connectionStatus === 'connected' ? 'En Vivo' : 'Sincronizando'}
            </span>
          </div>

          <h1 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">{ctx.event.title}</h1>

          {ctx.participant && (
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-black/25 p-3 text-center backdrop-blur-sm">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/60">Participante</p>
                <p className="truncate text-xs font-bold text-white">{ctx.participant.display_name}</p>
                {ctx.team && (
                  <p className="truncate text-[10px] text-[#C5A059]">{ctx.team.name}</p>
                )}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/60">Tus Puntos</p>
                <p className="font-mono text-base font-bold text-[#C5A059]">{ctx.total_points}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/60">Posición</p>
                <p className="font-mono text-sm font-bold text-white">
                  {ctx.individual_rank ? `#${ctx.individual_rank}` : '—'}
                  {ctx.team_rank ? ` · Mesa #${ctx.team_rank}` : ''}
                </p>
              </div>
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
            <Link
              to={`/e/${slug}/ranking${tokenParam ? `?t=${tokenParam}` : ''}`}
              className="inline-flex items-center gap-1 rounded-full border border-[#C5A059]/60 bg-[#C5A059]/15 px-3 py-1 font-semibold text-[#C5A059] hover:bg-[#C5A059]/25"
            >
              <Trophy className="h-3.5 w-3.5" />
              Ver Ranking Completo
            </Link>
            <Link
              to={`/e/${slug}${tokenParam ? `?t=${tokenParam}` : ''}`}
              className="rounded-full border border-white/25 px-3 py-1 text-white/90 hover:bg-white/10"
            >
              Invitación →
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        {/* Registro ligero de participante si aún no ha ingresado alias */}
        {!ctx.participant ? (
          <div className="rounded-2xl border border-[#C5A059]/40 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-xl font-bold text-[#14261F]">
              Únete a las Experiencias Interactivas
            </h2>
            <p className="mt-1 text-xs text-[#5C6660]">
              No necesitas crear contraseña. Ingresa tu nombre o alias para acumular puntos y participar con tu mesa.
            </p>
            <form onSubmit={handleJoinSubmit} className="mt-4 space-y-3">
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder="Tu nombre o alias (ej. Camila · Mesa 3)"
                className="w-full rounded-xl border border-[#14261F]/20 px-3.5 py-2.5 text-sm focus:border-[#C5A059] focus:outline-none"
              />
              {joinErr && <p className="text-xs font-semibold text-red-600">{joinErr}</p>}
              <button
                type="submit"
                disabled={joining}
                className="w-full rounded-xl bg-[#14261F] py-3 text-xs font-bold uppercase tracking-wider text-[#FAF7F2] hover:bg-[#1F3A30] disabled:opacity-60"
              >
                {joining ? 'Ingresando...' : 'Entrar a AUREVIA PLAY'}
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Barra de Reacciones en Vivo */}
            <LiveReactionsBar
              slug={slug}
              reactions={liveState?.payload_json?.reactions}
            />

            {/* Selector horizontal de actividades del evento */}
            {!forceDjMode && (
              <div className="space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#14261F]">
                  Actividades del Evento ({activities.length})
                </h2>
                {activities.length === 0 ? (
                  <div className="rounded-2xl border border-[#C5A059]/30 bg-white p-6 text-center text-xs text-[#5C6660]">
                    El anfitrión aún no ha habilitado actividades en este evento.
                  </div>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {activities.map((act) => {
                      const isSel = selectedActivity?.id === act.id;
                      const meta = ACTIVITY_TYPE_META[act.activity_type];
                      const isActive = act.status === 'active';
                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() =>
                            navigate(`/e/${slug}/play/${act.id}${tokenParam ? `?t=${tokenParam}` : ''}`)
                          }
                          className={`flex shrink-0 flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition ${
                            isSel
                              ? 'border-[#14261F] bg-[#14261F] text-[#FAF7F2] shadow-sm'
                              : 'border-[#C5A059]/30 bg-white text-[#1F2421] hover:border-[#C5A059]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                            {isActive ? (
                              <Activity className="h-3 w-3 text-emerald-400" />
                            ) : act.status === 'closed' ? (
                              <CheckCircle2 className="h-3 w-3 opacity-70" />
                            ) : (
                              <Lock className="h-3 w-3 opacity-70" />
                            )}
                            <span>{meta.shortLabel}</span>
                          </div>
                          <span className="mt-0.5 text-xs font-bold">{act.title}</span>
                          <span className="text-[10px] opacity-75">
                            {ACTIVITY_STATUS_LABELS[act.status]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Renderizador de la actividad seleccionada */}
            {selectedActivity && (
              <div className="space-y-4">
                {selectedActivity.instructions && (
                  <div className="rounded-2xl border border-[#C5A059]/25 bg-white px-4 py-3 text-xs text-[#5C6660]">
                    <strong className="text-[#14261F]">Instrucciones: </strong>
                    {selectedActivity.instructions}
                  </div>
                )}

                {selectedActivity.activity_type === 'trivia_live' && (
                  <TriviaLiveView
                    activity={selectedActivity}
                    liveState={liveState}
                    onScored={refreshPortal}
                  />
                )}
                {selectedActivity.activity_type === 'table_battle' && (
                  <TableBattleView
                    slug={slug}
                    activity={selectedActivity}
                    myTeamId={ctx.participant.team_id}
                  />
                )}
                {selectedActivity.activity_type === 'vip_raffle' && (
                  <VipRaffleView activity={selectedActivity} liveState={liveState} />
                )}
                {selectedActivity.activity_type === 'photo_bingo' && (
                  <PhotoBingoView
                    slug={slug}
                    activity={selectedActivity}
                    tokenParam={tokenParam}
                  />
                )}
                {selectedActivity.activity_type === 'dj_booth' && (
                  <DjBoothView activity={selectedActivity} />
                )}
                {selectedActivity.activity_type === 'live_buzzer' && (
                  <LiveBuzzerView activity={selectedActivity} liveState={liveState} />
                )}
                {selectedActivity.activity_type === 'qr_hunter' && (
                  <QrHunterView activity={selectedActivity} onScored={refreshPortal} />
                )}
                {selectedActivity.activity_type === 'live_reactions' && (
                  <div className="rounded-2xl border border-[#C5A059]/30 bg-white p-6 text-center text-xs text-[#5C6660]">
                    Usa la barra superior de <strong>Reacciones en Vivo</strong> para animar el evento en tiempo real.
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Pie informativo */}
        <div className="flex items-center justify-center gap-4 pt-4 text-[11px] text-[#5C6660]">
          <span className="inline-flex items-center gap-1">
            <Award className="h-3.5 w-3.5 text-[#C5A059]" /> Puntuación en servidor
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-[#C5A059]" /> Privacidad protegida
          </span>
        </div>
      </main>
    </div>
  );
}

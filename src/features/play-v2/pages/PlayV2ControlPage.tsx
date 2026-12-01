/**
 * PlayV2ControlPage — Centro Profesional de Dirección del Evento (DJ / Presentador / Organizador)
 * Ruta demo: /demo/play/control
 * Optimizado para iPad (768×1024) y Escritorio (1440×900) con separación clara entre
 * Vista Previa (preparación) y Programa en Emisión (ON AIR), más prevención de errores.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  Eye,
  FastForward,
  Layers,
  Lock,
  MailOpen,
  Palette,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Tv,
  Users,
  Wifi,
  XCircle,
} from 'lucide-react';
import type { StylePresetId } from '@/lib/stylePresets';
import { useAuth } from '@/features/auth/AuthContext';
import type { InvitationConfig } from '@/types/template.types';
import {
  getAuthorizedPlayOperatorConfig,
  getServerPlaySessionStatus,
  type ServerPlaySessionStatus,
  setServerPlaySessionStatus,
} from '../clientPortalApi';
import {
  createDefaultPlayV2Config,
  PLAY_V2_DEMO_PROFILES,
  PLAY_V2_GAME_META,
  PLAY_V2_OFFICIAL_ORDER,
  type PlayV2MissionKey,
} from '../types';
import { useResolvedPlayEvent } from '../eventResolver';
import { getParticipantGameProgress } from '../playV2LocalEngine';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';
import { resolvePlayV2Theme } from '../themeAdapter';
import { validatePlayV2Configuration } from '../playV2Validator';

type DirectorDeck = 'program' | 'trivia' | 'dilemma' | 'photos' | 'secret' | 'ceremony';

const PHASE_LABELS: Record<string, string> = {
  idle: 'En preparación',
  open: 'Abierta',
  voting: 'Votación abierta',
  percentages: 'Porcentajes cerrados',
  reveal: 'Revelada',
  revealed: 'Revelada',
  finished: 'Finalizada',
};

function formatElapsed(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PlayV2ControlPage() {
  const { eventSlug } = useParams<{ eventSlug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdminAuthorized, isLoading: authLoading, user } = useAuth();

  const isRealEventRoute = Boolean(eventSlug);
  const resolvedEvent = useResolvedPlayEvent(eventSlug);
  const localEvent = resolvedEvent.event;
  const effectiveSlug = isRealEventRoute ? eventSlug! : 'xv-isabella';
  const djTokenParam = searchParams.get('dj') ?? '';
  const [djKeyInput, setDjKeyInput] = useState('');
  const [controlBanner, setControlBanner] = useState<string | null>(null);
  const [remoteOperatorConfig, setRemoteOperatorConfig] = useState<InvitationConfig | null>(null);
  const transitionInFlight = useRef(false);
  const [transitionBusy, setTransitionBusy] = useState(false);

  const isRemoteSupabaseEvent =
    resolvedEvent.source === 'supabase_public' ||
    resolvedEvent.source === 'supabase_owner_draft';

  useEffect(() => {
    let active = true;
    if (!isRealEventRoute || !isRemoteSupabaseEvent) {
      setRemoteOperatorConfig(null);
      return;
    }
    if (!isAdminAuthorized) {
      setRemoteOperatorConfig(null);
      return;
    }
    getAuthorizedPlayOperatorConfig({
      slug: effectiveSlug,
      role: 'dj',
      token: djTokenParam || null,
    })
      .then((res) => {
        if (!active) return;
        setRemoteOperatorConfig(res.config);
      })
      .catch(() => {
        if (!active) return;
        setRemoteOperatorConfig(null);
        });
    return () => {
      active = false;
    };
  }, [djTokenParam, effectiveSlug, isAdminAuthorized, isRealEventRoute, isRemoteSupabaseEvent]);

  const effectiveEventConfig = remoteOperatorConfig ?? localEvent?.config;

  const baseConfig = useMemo(() => {
    if (isRealEventRoute) {
      return (
        effectiveEventConfig?.playV2 ??
        createDefaultPlayV2Config('Anfitriones', 'Celebración Aurevia', { enabled: false })
      );
    }
    return createDefaultPlayV2Config('Isabella Restrepo', 'Mis XV Años', { enabled: true });
  }, [effectiveEventConfig?.playV2, isRealEventRoute]);

  const session = usePlayV2LocalSession({
    slug: effectiveSlug,
    eventTitle: isRealEventRoute
      ? localEvent?.config.title || localEvent?.title || 'Celebración Aurevia'
      : 'XV de Isabella',
    honorees: isRealEventRoute
      ? localEvent?.config.honorees || 'Anfitriones'
      : 'Isabella Restrepo',
    eventDateLabel: isRealEventRoute ? 'Operación Oficial' : 'Sábado · Noche de Gala',
    config: baseConfig,
    pausedPolling: isRealEventRoute && resolvedEvent.status !== 'ready',
  });

  const { state, effectiveElapsedMs, unlockStatus, leaderboard, podiumEvaluation } = session;

  const activePresetId = (
    isRealEventRoute
      ? localEvent?.config.stylePresetId ?? 'romantic_ivory'
      : state.demoPresetId ?? 'royal_emerald'
  ) as StylePresetId;

  const activeProfile = useMemo(() => {
    if (isRealEventRoute && localEvent) {
      const presetFallback =
        PLAY_V2_DEMO_PROFILES[activePresetId] ?? PLAY_V2_DEMO_PROFILES.romantic_ivory;
      return {
        presetId: activePresetId,
        label: localEvent.title,
        occasionTag: localEvent.config.title || 'Celebración',
        eventTitle: localEvent.config.honorees || localEvent.title,
        honorees: localEvent.config.honorees || localEvent.title,
        monogram: localEvent.config.monogram || presetFallback.monogram,
        eventDateLabel: 'Cabina Autorizada',
        heroImageUrl: presetFallback.heroImageUrl,
      };
    }
    return PLAY_V2_DEMO_PROFILES[activePresetId] ?? PLAY_V2_DEMO_PROFILES.royal_emerald;
  }, [activePresetId, isRealEventRoute, localEvent]);

  const config = useMemo(() => {
    if (isRealEventRoute) {
      return (
        effectiveEventConfig?.playV2 ??
        createDefaultPlayV2Config(activeProfile.honorees, activeProfile.occasionTag, {
          enabled: false,
        })
      );
    }
    return createDefaultPlayV2Config(activeProfile.honorees, activeProfile.occasionTag, {
      enabled: true,
    });
  }, [activeProfile.honorees, activeProfile.occasionTag, effectiveEventConfig?.playV2, isRealEventRoute]);

  const theme = useMemo(() => {
    if (isRealEventRoute && localEvent) {
      return resolvePlayV2Theme(localEvent.config, config, activePresetId);
    }
    return resolvePlayV2Theme(
      {
        title: activeProfile.eventTitle,
        honorees: activeProfile.honorees,
        monogram: activeProfile.monogram,
        stylePresetId: activePresetId,
      },
      config,
      activePresetId,
    );
  }, [activeProfile, activePresetId, config, isRealEventRoute, localEvent]);

  const [deck, setDeck] = useState<DirectorDeck>('program');
  // Controles Preview (preparar antes de emitir)
  const [previewTriviaIdx, setPreviewTriviaIdx] = useState<number>(0);
  const [previewDilemmaIdx, setPreviewDilemmaIdx] = useState<number>(0);

  // Confirmaciones de seguridad para evitar pulsaciones accidentales en vivo
  const [confirmHoraLoca, setConfirmHoraLoca] = useState(false);
  const [confirmFreezePodium, setConfirmFreezePodium] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [simDrawerOpen, setSimDrawerOpen] = useState(false);
  const [simSpeed, setSimSpeed] = useState(state.localSpeedMultiplier || 1);

  const pendingPhotos = useMemo(() => {
    const items: Array<{
      participantId: string;
      participantName: string;
      deviceCode: string;
      missionKey: PlayV2MissionKey;
      missionTitle: string;
      dataUrl: string;
    }> = [];
    for (const p of Object.values(state.participants)) {
      for (const m of config.fourMoments.missions) {
        const sub = p.moments[m.key];
        if (sub && sub.validationStatus === 'pending') {
          items.push({
            participantId: p.id,
            participantName: p.displayName,
            deviceCode: p.deviceCode,
            missionKey: m.key,
            missionTitle: m.title,
            dataUrl: sub.previewDataUrl,
          });
        }
      }
    }
    return items;
  }, [state.participants, config.fourMoments.missions]);

  const statusMeta =
    state.status === 'running'
      ? { label: 'EN EMISIÓN', color: '#10B981' }
      : state.status === 'paused'
        ? { label: 'EN PAUSA', color: '#F59E0B' }
        : state.status === 'closed'
          ? { label: 'CEREMONIA FINAL', color: theme.accentColor }
          : { label: 'LISTO EN CABINA', color: '#94A3B8' };

  const expectedDjToken = localEvent?.config.playV2?.accessControl?.djToken;
  const isDjAuthorized =
    !isRealEventRoute ||
    isAdminAuthorized ||
    (!isRemoteSupabaseEvent && Boolean(djTokenParam && expectedDjToken && djTokenParam === expectedDjToken));

  // El estado oficial se confirma ANTES de modificar la sesión local.
  async function changeOfficialStatus(
    expected: ServerPlaySessionStatus,
    next: ServerPlaySessionStatus,
    applyLocal: () => void,
  ) {
    if (transitionInFlight.current) return;
    if (!isRemoteSupabaseEvent) {
      applyLocal();
      return;
    }
    if (!isAdminAuthorized) {
      setControlBanner('El control oficial requiere una sesión de superadministrador.');
      return;
    }
    if (state.status !== expected) {
      setControlBanner('El estado local cambió. Verifica la cabina antes de continuar.');
      return;
    }
    transitionInFlight.current = true;
    setTransitionBusy(true);
    setControlBanner(null);
    try {
      let official = await getServerPlaySessionStatus(effectiveSlug);
      if (official === null && expected === 'idle' && next === 'running') {
        // La RPC solo permite crear idle o conservar idle; nunca reinicia una sesión activa.
        official = await setServerPlaySessionStatus({ slug: effectiveSlug, nextStatus: 'idle' });
      }
      if (official !== expected) {
        throw new Error('El estado oficial no coincide con la cabina. No se modificó la sesión local.');
      }
      const confirmed = await setServerPlaySessionStatus({ slug: effectiveSlug, nextStatus: next });
      if (confirmed !== next) throw new Error('Supabase no confirmó el estado solicitado.');
      applyLocal();
    } catch (error) {
      setControlBanner(error instanceof Error ? error.message : 'No se pudo sincronizar con Supabase.');
    } finally {
      transitionInFlight.current = false;
      setTransitionBusy(false);
    }
  }

  function startEmission() {
    if (isRemoteSupabaseEvent) {
      const report = validatePlayV2Configuration(baseConfig, state, effectiveSlug);
      if (report.criticalErrorsCount > 0) {
        setControlBanner(report.issues.find((issue) => issue.severity === 'error')?.message ?? 'Configuración incompleta.');
        return;
      }
    }
    void changeOfficialStatus('idle', 'running', () => {
      const result = session.startPlayV2();
      if (!result.ok) throw new Error(result.error ?? 'No se pudo iniciar la sesión local.');
      setControlBanner(null);
    });
  }

  if (isRealEventRoute && (authLoading || resolvedEvent.status === 'loading')) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D1110] px-6 text-center text-[#F4F3EF]">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#B99A61] border-t-transparent" />
        <p className="mt-4 text-xs uppercase tracking-[0.26em] text-[#B99A61]">
          Cargando cabina Play Control…
        </p>
      </div>
    );
  }

  if (isRealEventRoute && resolvedEvent.status !== 'ready') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D1110] px-6 text-center text-[#F4F3EF]">
        <ShieldAlert className="h-9 w-9 text-amber-400" />
        <h1 className="mt-3 font-serif text-3xl font-semibold">
          {resolvedEvent.status === 'not_published'
            ? 'Celebración sin publicar'
            : resolvedEvent.status === 'play_disabled'
              ? 'Aurevia Play deshabilitado'
              : resolvedEvent.status === 'connection_error'
                ? 'Error de conexión'
                : 'Celebración no encontrada'}
        </h1>
        <p className="mt-2 max-w-sm text-xs text-stone-400">
          {resolvedEvent.detailMessage ||
            'El código de evento solicitado no existe en el registro activo.'}
        </p>
      </div>
    );
  }

  if (!isDjAuthorized && isRemoteSupabaseEvent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0D1110] px-6 text-[#F4F3EF]">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#141B19] p-8 text-center shadow-2xl">
          <Lock className="mx-auto h-7 w-7" style={{ color: theme.accentColor }} />
          <h1 className="mt-3 font-serif text-3xl font-semibold">Acceso administrativo requerido</h1>
          <p className="mt-3 text-xs leading-relaxed text-stone-400">
            {user ? 'La sesión actual no tiene un perfil de superadministrador verificado.' : 'Inicia sesión en Aurevia Studio para abrir la cabina oficial.'}
          </p>
          <a href="/admin" className="mt-6 inline-block rounded-full bg-white px-6 py-3 text-xs font-semibold text-[#141B19]">Ir a Aurevia Studio</a>
        </div>
      </div>
    );
  }

  if (!isDjAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0D1110] px-6 text-[#F4F3EF]">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#141B19] p-8 text-center shadow-2xl">
          <Lock className="mx-auto h-7 w-7" style={{ color: theme.accentColor }} />
          <p
            className="mt-3 text-[10px] font-bold uppercase tracking-[0.28em]"
            style={{ color: theme.accentColor }}
          >
            Aurevia Play Control · Acceso Restringido
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold">
            Consola exclusiva de operador o DJ
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-stone-400">
            Ingresa el token operativo asignado para controlar únicamente la celebración{' '}
            <strong className="text-white">{activeProfile.honorees}</strong>.
          </p>
          <div className="mt-6 space-y-3">
            <input
              type="password"
              value={djKeyInput}
              onChange={(e) => setDjKeyInput(e.target.value)}
              placeholder="Token de operador (ej. dj_...)"
              className="w-full rounded-2xl border border-white/20 bg-[#0D1110] px-4 py-3 text-sm text-white outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (djKeyInput.trim()) setSearchParams({ dj: djKeyInput.trim() });
              }}
              className="w-full rounded-full py-3 text-xs font-bold uppercase tracking-widest"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentButtonTextColor,
              }}
            >
              Desbloquear Cabina
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tvHref = isRealEventRoute
    ? `/play/${effectiveSlug}/tv?tv=${localEvent?.config.playV2?.accessControl?.tvToken ?? ''}`
    : '/demo/play/tv';
  const guestHref = isRealEventRoute ? `/play/${effectiveSlug}` : '/demo/play';
  const showDevSimulationDrawer = !isRemoteSupabaseEvent && (import.meta.env.DEV || !isRealEventRoute);

  return (
    <div
      className="min-h-screen bg-[#0D1110] text-[#F4F3EF]"
      style={{ fontFamily: `"${theme.fontBody}", sans-serif` }}
    >
      {/* ── BARRA SUPERIOR DE TELEMETRÍA EN VIVO ── */}
      <header
        className="sticky top-0 z-30 border-b bg-[#111715]/95 px-4 py-3.5 backdrop-blur-md sm:px-6"
        style={{ borderColor: 'rgba(185, 154, 97, 0.22)' }}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold tracking-wider"
              style={{
                backgroundColor: `${theme.accentColor}20`,
                color: theme.accentColor,
                border: `1px solid ${theme.accentColor}55`,
                fontFamily: `"${theme.fontHeading}", Georgia, serif`,
              }}
            >
              {activeProfile.monogram}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="text-[10px] font-bold uppercase tracking-[0.26em]"
                  style={{ color: theme.accentColor }}
                >
                  Aurevia Play Control
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  <Wifi className="h-3 w-3" />
                  Sincronizado
                </span>
              </div>
              <h1
                className="text-lg font-semibold leading-tight sm:text-xl"
                style={{ fontFamily: theme.fontEditorial }}
              >
                {activeProfile.eventTitle} · {theme.presetName}
              </h1>
            </div>
          </div>

          {/* Métricas operativas */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-stone-400">Reloj efectivo</p>
              <p className="play-tabular text-sm font-bold text-stone-100">
                {formatElapsed(effectiveElapsedMs)}
                {state.localSpeedMultiplier > 1 && (
                  <span className="ml-1 text-[10px] text-amber-400">
                    ({state.localSpeedMultiplier}×)
                  </span>
                )}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-stone-400">Próximo acto</p>
              <p className="play-tabular text-sm font-bold" style={{ color: theme.accentColor }}>
                {unlockStatus.nextLocked
                  ? `${PLAY_V2_GAME_META[unlockStatus.nextLocked.game].roman} en ${formatElapsed(
                      unlockStatus.nextLocked.remainingMs,
                    )}`
                  : '4/4 Abiertos'}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-stone-400">Invitados</p>
              <p className="play-tabular text-sm font-bold text-stone-100">{leaderboard.length}</p>
            </div>

            <span
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em]"
              style={{
                backgroundColor: `${statusMeta.color}20`,
                color: statusMeta.color,
                border: `1px solid ${statusMeta.color}55`,
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: statusMeta.color }}
              />
              {statusMeta.label}
            </span>

            {/* Controles maestros de emisión */}
            {state.status === 'idle' && (
              <button
                type="button"
                disabled={transitionBusy}
                onClick={startEmission}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.18em] transition hover:opacity-95"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                }}
              >
                <Play className="h-3.5 w-3.5" />
                Iniciar Emisión
              </button>
            )}

            {state.status === 'running' && (
              <button
                type="button"
                disabled={transitionBusy}
                onClick={() => void changeOfficialStatus('running', 'paused', session.pausePlayV2)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-amber-300"
              >
                <Pause className="h-3.5 w-3.5" />
                Pausar
              </button>
            )}

            {state.status === 'paused' && (
              <button
                type="button"
                disabled={transitionBusy}
                onClick={() => void changeOfficialStatus('paused', 'running', session.resumePlayV2)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-emerald-500 px-5 py-2 text-xs font-bold uppercase tracking-[0.16em] text-stone-950"
              >
                <Play className="h-3.5 w-3.5" />
                Reanudar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── CUERPO DE CABINA (OPTIMIZADO IPAD 768px & ESCRITORIO 1440px) ── */}
      {controlBanner && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="rounded-2xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-xs font-semibold text-rose-200">
            Aviso de operación: {controlBanner}
          </div>
        </div>
      )}
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* COLUMNA PRINCIPAL DE OPERACIÓN (8 cols en desktop) */}
        <div className="space-y-5 lg:col-span-8">
          {/* Pestañas limpias con iconos vectoriales */}
          <nav className="play-no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#141B19] p-1.5">
            {(
              [
                { id: 'program', label: 'Escaleta', Icon: Layers },
                { id: 'trivia', label: 'I · Trivia', Icon: Radio },
                { id: 'dilemma', label: 'II · Dilema', Icon: Sparkles },
                {
                  id: 'photos',
                  label: `III · Fotos${pendingPhotos.length ? ` (${pendingPhotos.length})` : ''}`,
                  Icon: Camera,
                },
                { id: 'secret', label: 'IV · Secreto', Icon: MailOpen },
                { id: 'ceremony', label: 'Premiación', Icon: Crown },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = deck === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDeck(id)}
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold tracking-wide transition-all"
                  style={{
                    backgroundColor: active ? theme.accentColor : 'transparent',
                    color: active ? theme.accentButtonTextColor : '#CBD5E1',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* ── 1. ESCALETA & ACTIVACIÓN DE CAPÍTULOS ── */}
          {deck === 'program' && (
            <div className="space-y-5">
              <section className="rounded-3xl border border-white/10 bg-[#141B19] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p
                      className="text-[10px] font-bold uppercase tracking-[0.24em]"
                      style={{ color: theme.accentColor }}
                    >
                      Programa de la Celebración
                    </p>
                    <h2
                      className="mt-0.5 text-2xl font-semibold"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      Secuencia de desbloqueo (intervalo oficial: {config.unlockIntervalMinutes} min)
                    </h2>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {PLAY_V2_OFFICIAL_ORDER.map((gk) => {
                    const meta = PLAY_V2_GAME_META[gk];
                    const unlocked = unlockStatus.unlocked.includes(gk);
                    const onAir = state.activeSpotlightGame === gk;

                    return (
                      <div
                        key={gk}
                        className="flex flex-col justify-between rounded-2xl p-4 transition-all"
                        style={{
                          backgroundColor: onAir ? `${theme.accentColor}16` : '#0F1513',
                          border: onAir
                            ? `1.5px solid ${theme.accentColor}`
                            : '1px solid rgba(255,255,255,0.08)',
                        }}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span
                              className="text-[10px] font-bold uppercase tracking-[0.22em]"
                              style={{ color: theme.accentColor }}
                            >
                              {meta.code}
                            </span>
                            {onAir ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                                En emisión
                              </span>
                            ) : unlocked ? (
                              <span className="text-[10px] uppercase tracking-wider text-stone-400">
                                Desbloqueado
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-stone-500">
                                <Lock className="h-3 w-3" />+{meta.defaultOffsetMinutes}m
                              </span>
                            )}
                          </div>
                          <h3
                            className="mt-1 text-xl font-semibold"
                            style={{ fontFamily: theme.fontEditorial }}
                          >
                            {meta.title}
                          </h3>
                          <p className="mt-1 text-xs text-stone-400">
                            {gk === 'trivia'
                              ? `${config.trivia.questions.length} preguntas · Racha creciente`
                              : gk === 'dilemma'
                                ? `${config.dilemma.items.length} dilemas · 500 pts por acierto`
                                : meta.maxSummary}
                          </p>
                        </div>

                        <div className="mt-4 flex gap-2">
                          <button
                            type="button"
                            disabled={transitionBusy || (isRemoteSupabaseEvent && state.status !== 'running')}
                            onClick={() => session.unlockGameManually(gk)}
                            className="min-h-[40px] flex-1 rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] transition"
                            style={{
                              backgroundColor: onAir ? 'rgba(255,255,255,0.08)' : theme.accentColor,
                              color: onAir ? '#FAF8F3' : theme.accentButtonTextColor,
                            }}
                          >
                            {unlocked ? (onAir ? 'En Pantalla' : 'Poner en Emisión') : 'Emitir Ahora'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeck(
                                gk === 'trivia'
                                  ? 'trivia'
                                  : gk === 'dilemma'
                                    ? 'dilemma'
                                    : gk === 'four_moments'
                                      ? 'photos'
                                      : 'secret',
                              )
                            }
                            className="min-h-[40px] rounded-full border border-white/15 px-3.5 py-2 text-[11px] font-semibold text-stone-300 hover:bg-white/5"
                          >
                            Operar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Activación protegida de Hora Loca */}
              <section className="rounded-3xl border border-white/10 bg-[#141B19] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p
                      className="text-[10px] font-bold uppercase tracking-[0.24em]"
                      style={{ color: theme.accentColor }}
                    >
                      Momento Especial de Pista
                    </p>
                    <h3
                      className="mt-0.5 text-xl font-semibold"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      Activación Oficial de la Hora Loca
                    </h3>
                    <p className="mt-1 text-xs text-stone-400">
                      Desbloquea la 4.ª misión fotográfica en Cuatro Momentos y lanza el aviso especial en pantallas.
                    </p>
                  </div>

                  {state.horaLocaActive ? (
                    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      Hora Loca Activa
                    </span>
                  ) : confirmHoraLoca ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          session.triggerHoraLoca();
                          setConfirmHoraLoca(false);
                        }}
                        className="rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider"
                        style={{
                          backgroundColor: theme.accentColor,
                          color: theme.accentButtonTextColor,
                        }}
                      >
                        Confirmar Emisión
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmHoraLoca(false)}
                        className="rounded-full border border-white/20 px-3.5 py-2 text-xs text-stone-300"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmHoraLoca(true)}
                      className="min-h-[42px] rounded-full border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition hover:bg-white/5"
                      style={{ borderColor: theme.accentColor, color: theme.accentColor }}
                    >
                      Preparar Hora Loca
                    </button>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* ── 2. CABINA PREVIEW / PROGRAM DE TRIVIA ── */}
          {deck === 'trivia' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {/* PROGRAMA EN EMISIÓN */}
              <div
                className="rounded-3xl p-5"
                style={{
                  backgroundColor: '#141B19',
                  border: `1.5px solid ${theme.accentColor}`,
                }}
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                  Programa en Emisión (ON AIR)
                </span>
                <p className="mt-3 text-xs text-stone-400">
                  Pregunta {state.triviaCursor.questionIndex + 1} de {config.trivia.questions.length} · Estado:{' '}
                  <strong className="text-white">
                    {PHASE_LABELS[state.triviaCursor.phase] ?? state.triviaCursor.phase}
                  </strong>
                </p>
                <h3
                  className="mt-2 text-xl font-semibold leading-snug"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  {config.trivia.questions[state.triviaCursor.questionIndex]?.prompt}
                </h3>

                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => session.setTriviaStep(state.triviaCursor.questionIndex, 'open')}
                    className="min-h-[40px] flex-1 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider"
                    style={{
                      backgroundColor: theme.accentColor,
                      color: theme.accentButtonTextColor,
                    }}
                  >
                    Abrir Reloj
                  </button>
                  <button
                    type="button"
                    onClick={() => session.setTriviaStep(state.triviaCursor.questionIndex, 'reveal')}
                    className="min-h-[40px] flex-1 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white"
                  >
                    Revelar Correcta
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = state.triviaCursor.questionIndex + 1;
                    if (next < config.trivia.questions.length) {
                      session.setTriviaStep(next, 'open');
                      setPreviewTriviaIdx(Math.min(config.trivia.questions.length - 1, next + 1));
                    } else {
                      session.setTriviaStep(state.triviaCursor.questionIndex, 'finished');
                    }
                  }}
                  className="mt-2.5 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-white/15 py-2 text-xs font-semibold text-stone-200 hover:bg-white/5"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  Avanzar a siguiente pregunta en vivo
                </button>
              </div>

              {/* VISTA PREVIA (PREPARACIÓN) */}
              <div className="rounded-3xl border border-white/10 bg-[#111615] p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-300">
                    <Eye className="h-3 w-3" />
                    Vista Previa (Cue)
                  </span>
                  <select
                    value={previewTriviaIdx}
                    onChange={(e) => setPreviewTriviaIdx(Number(e.target.value))}
                    className="rounded-lg border border-white/15 bg-[#0D1110] px-2.5 py-1 text-xs text-stone-200"
                  >
                    {config.trivia.questions.map((q, i) => (
                      <option key={q.id} value={i}>
                        Pregunta {i + 1} {i === config.trivia.questions.length - 1 ? '(×2)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <h4
                  className="mt-3 text-lg font-medium leading-snug text-stone-200"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  {config.trivia.questions[previewTriviaIdx]?.prompt}
                </h4>

                <ul className="mt-3 space-y-1.5 text-xs text-stone-400">
                  {config.trivia.questions[previewTriviaIdx]?.options.map((opt, idx) => {
                    const isCorr =
                      config.trivia.questions[previewTriviaIdx]?.correctIndex === idx;
                    return (
                      <li
                        key={idx}
                        className={`rounded-lg px-2.5 py-1.5 ${
                          isCorr ? 'bg-emerald-500/15 font-semibold text-emerald-300' : 'bg-white/5'
                        }`}
                      >
                        {['A', 'B', 'C', 'D'][idx]}. {opt} {isCorr ? '· (Oficial)' : ''}
                      </li>
                    );
                  })}
                </ul>

                <button
                  type="button"
                  onClick={() => session.setTriviaStep(previewTriviaIdx, 'open')}
                  className="mt-4 min-h-[40px] w-full rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-wider transition hover:bg-white/5"
                  style={{ borderColor: theme.accentColor, color: theme.accentColor }}
                >
                  Enviar esta pregunta a Emisión
                </button>
              </div>
            </div>
          )}

          {/* ── 3. CABINA PREVIEW / PROGRAM DE EL GRAN DILEMA ── */}
          {deck === 'dilemma' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div
                className="rounded-3xl p-5"
                style={{
                  backgroundColor: '#141B19',
                  border: `1.5px solid ${theme.accentColor}`,
                }}
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                  Duelo en Emisión
                </span>
                <p className="mt-3 text-xs text-stone-400">
                  Dilema {state.dilemmaCursor.dilemmaIndex + 1} de {config.dilemma.items.length} · Estado:{' '}
                  <strong className="text-white">
                    {PHASE_LABELS[state.dilemmaCursor.phase] ?? state.dilemmaCursor.phase}
                  </strong>
                </p>
                <h3
                  className="mt-2 text-xl font-semibold"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  {config.dilemma.items[state.dilemmaCursor.dilemmaIndex]?.prompt}
                </h3>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      session.setDilemmaStep(state.dilemmaCursor.dilemmaIndex, 'voting')
                    }
                    className="min-h-[40px] rounded-full px-3 py-2 text-[11px] font-bold uppercase"
                    style={{
                      backgroundColor: theme.accentColor,
                      color: theme.accentButtonTextColor,
                    }}
                  >
                    1. Votar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      session.setDilemmaStep(state.dilemmaCursor.dilemmaIndex, 'percentages')
                    }
                    className="min-h-[40px] rounded-full border border-white/20 bg-white/10 px-3 py-2 text-[11px] font-bold uppercase"
                  >
                    2. Cerrar %
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      session.setDilemmaStep(state.dilemmaCursor.dilemmaIndex, 'reveal')
                    }
                    className="min-h-[40px] rounded-full border border-emerald-400/50 bg-emerald-500/20 px-3 py-2 text-[11px] font-bold uppercase text-emerald-300"
                  >
                    3. Veredicto
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#111615] p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-300">
                    <Eye className="h-3 w-3" />
                    Vista Previa de Dilemas
                  </span>
                  <select
                    value={previewDilemmaIdx}
                    onChange={(e) => setPreviewDilemmaIdx(Number(e.target.value))}
                    className="rounded-lg border border-white/15 bg-[#0D1110] px-2.5 py-1 text-xs text-stone-200"
                  >
                    {config.dilemma.items.map((d, i) => (
                      <option key={d.id} value={i}>
                        Dilema {i + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <h4
                  className="mt-3 text-lg font-medium text-stone-200"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  {config.dilemma.items[previewDilemmaIdx]?.prompt}
                </h4>
                <p className="mt-2 text-xs text-stone-400">
                  Opción I: <strong>{config.dilemma.items[previewDilemmaIdx]?.optionALabel}</strong>
                  {' · '}Opción II:{' '}
                  <strong>{config.dilemma.items[previewDilemmaIdx]?.optionBLabel}</strong>
                </p>

                <button
                  type="button"
                  onClick={() => session.setDilemmaStep(previewDilemmaIdx, 'voting')}
                  className="mt-5 min-h-[40px] w-full rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-wider"
                  style={{ borderColor: theme.accentColor, color: theme.accentColor }}
                >
                  Emitir este Dilema en Vivo
                </button>
              </div>
            </div>
          )}

          {/* ── 4. MODERACIÓN FOTOGRÁFICA EN TIEMPO REAL ── */}
          {deck === 'photos' && (
            <section className="rounded-3xl border border-white/10 bg-[#141B19] p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.24em]"
                    style={{ color: theme.accentColor }}
                  >
                     Moderación Fotográfica · Cuatro Momentos
                  </p>
                  <h3
                    className="mt-0.5 text-2xl font-semibold"
                    style={{ fontFamily: theme.fontEditorial }}
                  >
                    Cola de validación ({pendingPhotos.length} pendientes)
                  </h3>
                </div>
              </div>

              {pendingPhotos.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-white/10 py-12 text-center text-xs text-stone-400">
                  No hay fotografías pendientes de revisión en este momento.
                </div>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {pendingPhotos.map((item) => (
                    <div
                      key={`${item.participantId}-${item.missionKey}`}
                      className="overflow-hidden rounded-2xl border border-white/10 bg-[#0F1513]"
                    >
                      <img
                        src={item.dataUrl}
                        alt={item.missionTitle}
                        className="h-48 w-full object-cover"
                      />
                      <div className="p-4">
                        <p className="text-sm font-semibold">{item.participantName}</p>
                        <p className="text-xs text-stone-400">
                          {item.missionTitle} · <span className="font-mono">{item.deviceCode}</span>
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              session.validateMomentPhoto(
                                item.participantId,
                                item.missionKey,
                                'approved',
                              )
                            }
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-emerald-500 py-2 text-xs font-bold text-stone-950"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Validar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              session.validateMomentPhoto(
                                item.participantId,
                                item.missionKey,
                                'rejected',
                              )
                            }
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-rose-500/20 py-2 text-xs font-bold text-rose-300"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Solicitar otra
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ── 5. EL MENSAJE SECRETO ── */}
          {deck === 'secret' && (
            <section className="rounded-3xl border border-white/10 bg-[#141B19] p-5 sm:p-6">
              <p
                className="text-[10px] font-bold uppercase tracking-[0.24em]"
                style={{ color: theme.accentColor }}
              >
                Capítulo IV · Carta de Gratitud
              </p>
              <h3
                className="mt-1 text-2xl font-semibold"
                style={{ fontFamily: theme.fontEditorial }}
              >
                “{config.secretMessage.phrase}”
              </h3>
              <p className="mt-1 text-xs text-stone-400">
                Estado actual:{' '}
                <strong className="text-white">
                  {PHASE_LABELS[state.secretMessagePhase] ?? state.secretMessagePhase}
                </strong>
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => session.setSecretMessagePhase('open')}
                  className="min-h-[42px] rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em]"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.accentButtonTextColor,
                  }}
                >
                  Abrir sobre para descifrar
                </button>
                <button
                  type="button"
                  onClick={() => session.setSecretMessagePhase('revealed')}
                  className="min-h-[42px] rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-white"
                >
                  Revelar Carta Solemne a Todos
                </button>
              </div>
            </section>
          )}

          {/* ── 6. CEREMONIA DE PREMIACIÓN & DESEMPATE SEGURO ── */}
          {deck === 'ceremony' && (
            <section className="space-y-4 rounded-3xl border border-white/10 bg-[#141B19] p-5 sm:p-6">
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.24em]"
                  style={{ color: theme.accentColor }}
                >
                  Gran Final · Ceremonia Oficial
                </p>
                <h3
                  className="mt-1 text-2xl font-semibold"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  Cierre de clasificación, desempate criptográfico y revelación de podio
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#0F1513] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-200">
                    Paso 1 · Congelar Ranking Oficial
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    Evalúa elegibilidad (4/4 capítulos). Si no hay empates, emite el podio; si detecta empate, prepara el anuncio oficial.
                  </p>

                  {state.podiumFrozenAtMs ? (
                    <p className="mt-4 text-xs font-semibold text-emerald-400">
                      Clasificación congelada correctamente.
                    </p>
                  ) : confirmFreezePodium ? (
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        disabled={transitionBusy || (isRemoteSupabaseEvent && state.status !== 'running' && state.status !== 'paused')}
                        onClick={() => {
                          if (!isRemoteSupabaseEvent) {
                            session.evaluateAndPreparePodium();
                            setConfirmFreezePodium(false);
                            return;
                          }
                          if (state.status !== 'running' && state.status !== 'paused') return;
                          void changeOfficialStatus(state.status, 'closed', () => {
                            session.evaluateAndPreparePodium();
                            setConfirmFreezePodium(false);
                          });
                        }}
                        className="flex-1 rounded-full py-2 text-xs font-bold uppercase"
                        style={{
                          backgroundColor: theme.accentColor,
                          color: theme.accentButtonTextColor,
                        }}
                      >
                        Confirmar Cierre
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmFreezePodium(false)}
                        className="rounded-full border border-white/20 px-3 py-2 text-xs"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmFreezePodium(true)}
                      className="mt-4 min-h-[40px] w-full rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: theme.accentColor,
                        color: theme.accentButtonTextColor,
                      }}
                    >
                      Congelar y Evaluar Podio
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0F1513] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-200">
                    Paso 2 · Sorteo Criptográfico Único
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    Solo se habilita cuando existe empate real en una posición del podio. Persistido de forma inmutable.
                  </p>
                  <button
                    type="button"
                    disabled={
                      !state.podiumFrozenAtMs || !state.activeTiebreakDisplay || state.podiumRevealed
                    }
                    onClick={() => session.executeTiebreakDraw()}
                    className="mt-4 min-h-[40px] w-full rounded-full border border-amber-400/50 bg-amber-500/20 px-4 py-2 text-xs font-bold uppercase tracking-wider text-amber-200 disabled:opacity-30"
                  >
                    Resolver Desempate y Revelar Podio
                  </button>
                </div>
              </div>

              {/* Resumen del cuadro de honor oficial */}
              {podiumEvaluation.podium.length > 0 && (
                <div className="rounded-2xl border border-white/10 bg-[#0F1513] p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400">
                    Cuadro de Honor Calculado
                  </p>
                  <div className="mt-2 divide-y divide-white/10">
                    {podiumEvaluation.podium.map((entry) => (
                      <div key={entry.rank} className="flex items-center justify-between py-2 text-xs">
                        <span>
                          <strong>{entry.rank}°</strong> · {entry.participant.displayName}{' '}
                          <span className="font-mono text-stone-400">
                            ({entry.participant.deviceCode})
                          </span>
                        </span>
                        <span className="play-tabular font-bold" style={{ color: theme.accentColor }}>
                          {entry.participant.totalPoints.toLocaleString('es-CO')} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        {/* COLUMNA DERECHA DE MONITORIZACIÓN Y SIMULACIÓN AISLADA (4 cols) */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Monitor de Emisión Pantalla Gigante (Preview / Program) */}
          <div className="rounded-3xl border border-white/10 bg-[#141B19] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tv className="h-4 w-4" style={{ color: theme.accentColor }} />
                <span className="text-xs font-bold uppercase tracking-[0.18em]">
                  Emisión Play TV 16:9
                </span>
              </div>
              <a
                href={tvHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold underline opacity-80 hover:opacity-100"
                style={{ color: theme.accentColor }}
              >
                Abrir TV
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'auto', label: 'Automático' },
                  { id: 'welcome', label: 'Lobby + QR' },
                  { id: 'leaderboard', label: 'Ranking Top' },
                  { id: 'podium', label: 'Podio Final' },
                ] as const
              ).map((sc) => {
                const active = (state.tvOverrideScene ?? 'auto') === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => session.setTvOverrideScene(sc.id)}
                    className="rounded-xl px-3 py-2 text-xs font-semibold transition"
                    style={{
                      backgroundColor: active ? theme.accentColor : '#0F1513',
                      color: active ? theme.accentButtonTextColor : '#CBD5E1',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    {sc.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selector de Identidad Visual Heredada de Studio */}
          {isRealEventRoute ? (
            <div className="rounded-3xl border border-white/10 bg-[#141B19] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Palette className="h-4 w-4" style={{ color: theme.accentColor }} />
                  <span className="text-xs font-bold uppercase tracking-[0.18em]">
                    Identidad Sincronizada
                  </span>
                </div>
                {localEvent && (
                  <Link
                    to={`/local/studio/${localEvent.id}`}
                    className="text-[11px] font-semibold underline"
                    style={{ color: theme.accentColor }}
                  >
                    Abrir Studio
                  </Link>
                )}
              </div>
              <p className="mt-2 text-xs text-stone-300">
                Plantilla activa: <strong>{theme.presetName}</strong> · Preguntas:{' '}
                <strong>{config.trivia.questions.length}</strong> · Dilemas:{' '}
                <strong>{config.dilemma.items.length}</strong>.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl border border-white/10 bg-[#141B19] p-5">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4" style={{ color: theme.accentColor }} />
                <span className="text-xs font-bold uppercase tracking-[0.18em]">
                  Identidad de Plantilla Activa
                </span>
              </div>
              <p className="mt-1 text-[11px] text-stone-400">
                Cambia la plantilla para comprobar cómo Invitado y TV heredan colores y tipografía al instante.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-1.5">
                {Object.values(PLAY_V2_DEMO_PROFILES).map((prof) => {
                  const selected = activePresetId === prof.presetId;
                  return (
                    <button
                      key={prof.presetId}
                      type="button"
                      onClick={() => session.setDemoPreset(prof.presetId)}
                      className="flex items-center justify-between rounded-xl px-3.5 py-2 text-left text-xs transition"
                      style={{
                        backgroundColor: selected ? `${theme.accentColor}22` : '#0F1513',
                        border: selected
                          ? `1px solid ${theme.accentColor}`
                          : '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <span className="font-medium">{prof.label}</span>
                      {selected && (
                        <span
                          className="text-[10px] font-bold uppercase"
                          style={{ color: theme.accentColor }}
                        >
                          Activa
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Lista compacta de participantes conectados */}
          <div className="rounded-3xl border border-white/10 bg-[#141B19] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" style={{ color: theme.accentColor }} />
                <span className="text-xs font-bold uppercase tracking-[0.18em]">
                  Acreditados ({leaderboard.length})
                </span>
              </div>
              <a
                href={guestHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold underline opacity-80"
                style={{ color: theme.accentColor }}
              >
                Vista Invitado
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="mt-3 max-h-52 space-y-2 overflow-y-auto pr-1">
              {leaderboard.length === 0 ? (
                <p className="py-4 text-center text-xs text-stone-500">
                  Esperando conexión de invitados…
                </p>
              ) : (
                leaderboard.map((p, i) => {
                  const prog = getParticipantGameProgress(p, config);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl bg-[#0F1513] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {i + 1}. {p.displayName}
                        </p>
                        <p className="font-mono text-[10px] text-stone-400">
                          {p.deviceCode} · {prog.eligibleForPodium ? 'Elegible 4/4' : 'En juego'}
                        </p>
                      </div>
                      <span
                        className="play-tabular font-bold"
                        style={{ color: theme.accentColor }}
                      >
                        {p.totalPoints.toLocaleString('es-CO')}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* CAJÓN AISLADO EXCLUSIVO DE SIMULACIÓN LOCAL (OCULTO EN PRODUCCIÓN REAL — SECCIÓN 31) */}
          {showDevSimulationDrawer && (
          <div className="rounded-3xl border border-amber-500/30 bg-amber-950/20 p-5">
            <button
              type="button"
              onClick={() => setSimDrawerOpen((o) => !o)}
              className="flex w-full items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
                  Simulación Acelerada (Solo Demo Local)
                </span>
              </div>
              <span className="text-xs text-amber-300">{simDrawerOpen ? 'Ocultar' : 'Abrir'}</span>
            </button>

            {simDrawerOpen && (
              <div className="mt-4 space-y-4 border-t border-amber-500/20 pt-4 text-xs">
                <p className="text-[11px] text-amber-200/80">
                  Estos controles aceleran los intervalos de 45 min para pruebas locales y nunca aparecen en las pantallas de invitados.
                </p>

                <div>
                  <div className="flex justify-between">
                    <span>Multiplicador de reloj</span>
                    <strong className="play-tabular text-amber-300">{simSpeed}×</strong>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={300}
                    value={simSpeed}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSimSpeed(val);
                      session.setLocalSpeedMultiplier(val);
                    }}
                    className="mt-1.5 w-full"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {[15, 45, 90].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => session.jumpSimulatedMinutes(m)}
                      className="rounded-lg border border-amber-400/35 bg-amber-500/15 py-1.5 font-semibold text-amber-200 hover:bg-amber-500/25"
                    >
                      +{m} min
                    </button>
                  ))}
                </div>

                <label className="flex items-center justify-between gap-2 rounded-xl bg-black/25 px-3 py-2 cursor-pointer">
                  <span>Auto-aprobar fotos de prueba</span>
                  <input
                    type="checkbox"
                    checked={state.demoAutoApprovePhotos ?? true}
                    onChange={(e) => session.setDemoAutoApprovePhotos(e.target.checked)}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => session.seedTieScenarioDemo()}
                  className="w-full rounded-full border border-amber-400/45 bg-amber-500/20 py-2 font-bold uppercase tracking-wider text-amber-200"
                >
                  Cargar Escenario de Empate 1° Puesto
                </button>

                {confirmReset ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        session.resetPlayV2();
                        setConfirmReset(false);
                      }}
                      className="flex-1 rounded-full bg-rose-600 py-2 font-bold uppercase text-white"
                    >
                      Confirmar Reinicio
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-full border border-white/20 px-3 py-2"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 py-2 font-semibold text-rose-300"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reiniciar Sesión Completa
                  </button>
                )}
              </div>
            )}
          </div>
          )}
        </aside>
      </div>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getEventDirectorReturnPath } from '@/features/events/pages/EventDirectorPage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bell,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Home,
  Monitor,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getEventById, updateEvent } from '@/features/events/api/eventsApi';
import {
  authorizeDisplayPairing,
  controlLiveTimer,
  createLiveScene,
  createTimelineItem,
  ensureLiveDefaults,
  fetchBigScreenState,
  getEventTimeline,
  getLiveProgramState,
  listDisplayDevices,
  listLiveAuditLogs,
  listLiveCommands,
  listLiveScenes,
  publishLiveProgram,
  resolveLiveCommand,
  revokeDisplayDevice,
  setLivePreview,
  saveLiveAutomationConfig,
  toggleLiveBlackScreen,
  updateLiveFlags,
  updateTimelineConfig,
  updateTimelineItemStatus,
} from '@/features/live/api/liveApi';
import { SceneRenderer } from '@/features/live/components/SceneRenderer';
import { useLiveRealtime } from '@/features/live/hooks/useLiveRealtime';
import { listAdminVoiceMessages } from '@/features/voice-memories/api/voiceMemoriesApi';
import { SCENE_TYPE_META, type LiveScene, type SceneType } from '@/types/live.types';
import { readInvitationPlayStatus } from '@/features/play-individual/playIndividualApi';
import { DEFAULT_LIVE_AUTOMATION_CONFIG, formatDateTimeInZone, normalizeLiveAutomationConfig, parseDateTimeInZone, type LiveAutomationConfig } from '@/features/live/liveAutomation.mjs';
import { usePlayParticipationUrl } from '@/features/play-individual/usePlayParticipationUrl';

export function AdminLiveControlCenterPage() {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const queryClient = useQueryClient();

  const [activeSubTab, setActiveSubTab] = useState<'scenes' | 'timeline' | 'screens' | 'logs'>(
    'scenes',
  );
  const [pairingCode, setPairingCode] = useState('');
  const [deviceName, setDeviceName] = useState('Pantalla Principal');
  const [announcementHeadline, setAnnouncementHeadline] = useState('');
  const [announcementBody, setAnnouncementBody] = useState('');
  const [timerLabel, setTimerLabel] = useState('Hora Loca');
  const [timerDuration, setTimerDuration] = useState(180);
  const [tlTitle, setTlTitle] = useState('');
  const [tlTime, setTlTime] = useState('21:00');
  const [tlSceneId, setTlSceneId] = useState('');
  const [banner, setBanner] = useState<string | null>(null);
  const [automationConfig, setAutomationConfig] = useState<LiveAutomationConfig>(DEFAULT_LIVE_AUTOMATION_CONFIG);
  const [automationDirty, setAutomationDirty] = useState(false);

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const slug = eventQuery.data?.slug ?? '';
  const participationUrl = usePlayParticipationUrl(slug);
  const eventTimeZone = eventQuery.data?.timezone || 'America/Bogota';

  useEffect(() => {
    if (eventId) {
      void ensureLiveDefaults(eventId).then(() =>
        queryClient.invalidateQueries({ queryKey: ['admin', 'live', eventId] }),
      );
    }
  }, [eventId, queryClient]);

  const scenesQuery = useQuery({
    queryKey: ['admin', 'live', eventId, 'scenes'],
    queryFn: () => listLiveScenes(eventId),
    enabled: Boolean(eventId),
  });

  const programQuery = useQuery({
    queryKey: ['admin', 'live', eventId, 'program'],
    queryFn: () => getLiveProgramState(eventId),
    enabled: Boolean(eventId),
  });

  const playStatusQuery = useQuery({
    queryKey: ['admin', 'live', eventId, 'play-status'],
    queryFn: () => readInvitationPlayStatus(eventId),
    enabled: Boolean(eventId),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!automationDirty && programQuery.data) {
      setAutomationConfig(normalizeLiveAutomationConfig(programQuery.data.automation_config));
    }
  }, [automationDirty, programQuery.data?.automation_config]);

  const screenPreviewDataQuery = useQuery({
    queryKey: ['admin', 'live', eventId, 'screen-data', slug],
    queryFn: () => fetchBigScreenState(slug),
    enabled: Boolean(slug),
  });

  const devicesQuery = useQuery({
    queryKey: ['admin', 'live', eventId, 'devices'],
    queryFn: () => listDisplayDevices(eventId),
    enabled: Boolean(eventId),
  });

  const timelineQuery = useQuery({
    queryKey: ['admin', 'live', eventId, 'timeline'],
    queryFn: () => getEventTimeline(eventId),
    enabled: Boolean(eventId),
  });

  const commandsQuery = useQuery({
    queryKey: ['admin', 'live', eventId, 'commands'],
    queryFn: () => listLiveCommands(eventId),
    enabled: Boolean(eventId),
  });

  const logsQuery = useQuery({
    queryKey: ['admin', 'live', eventId, 'logs'],
    queryFn: () => listLiveAuditLogs(eventId),
    enabled: Boolean(eventId) && activeSubTab === 'logs',
  });

  const voiceQuery = useQuery({
    queryKey: ['admin', 'live', eventId, 'voices'],
    queryFn: () => listAdminVoiceMessages(eventId),
    enabled: Boolean(eventId),
  });
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [operatorAudioEl, setOperatorAudioEl] = useState<HTMLAudioElement | null>(null);

  const toggleOperatorVoice = (id: string, url?: string | null) => {
    if (!url) return;
    if (playingVoiceId === id && operatorAudioEl) {
      operatorAudioEl.pause();
      setPlayingVoiceId(null);
      return;
    }
    if (operatorAudioEl) operatorAudioEl.pause();
    const el = new Audio(url);
    el.onended = () => setPlayingVoiceId(null);
    setOperatorAudioEl(el);
    void el.play().then(() => setPlayingVoiceId(id)).catch(() => setPlayingVoiceId(null));
  };

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'live', eventId] });
  };

  const { connectionState } = useLiveRealtime(
    eventId,
    () => refreshAll(),
    () => refreshAll(),
    () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'live', eventId, 'commands'] });
    },
  );

  const scenes = scenesQuery.data ?? [];
  const program = programQuery.data;
  const previewScene = scenes.find((s) => s.id === program?.preview_scene_id) ?? scenes[0] ?? null;
  const programScene = scenes.find((s) => s.id === program?.program_scene_id) ?? scenes[0] ?? null;

  const previewMutation = useMutation({
    mutationFn: (scene: LiveScene) => setLivePreview(eventId, scene.id, scene.config_json),
    onSuccess: refreshAll,
  });

  const publishMutation = useMutation({
    mutationFn: ({ sceneId, payload }: { sceneId: string; payload?: Record<string, unknown> }) =>
      publishLiveProgram({
        eventId,
        sceneId,
        payload,
        expectedRevision: program?.revision,
      }),
    onSuccess: () => {
      setBanner('Escena enviada a Pantalla Gigante (PROGRAM).');
      refreshAll();
    },
    onError: (err) => setBanner(err instanceof Error ? err.message : 'Error al publicar escena.'),
  });

  const blackScreenMutation = useMutation({
    mutationFn: (active: boolean) => toggleLiveBlackScreen(eventId, active),
    onSuccess: refreshAll,
  });

  const timerMutation = useMutation({
    mutationFn: (action: 'start' | 'pause' | 'resume' | 'reset' | 'cancel') =>
      controlLiveTimer({
        eventId,
        action,
        durationSeconds: timerDuration,
        label: timerLabel,
      }),
    onSuccess: refreshAll,
  });

  const pairMutation = useMutation({
    mutationFn: () => authorizeDisplayPairing(eventId, pairingCode, deviceName),
    onSuccess: () => {
      setPairingCode('');
      setBanner('Pantalla vinculada correctamente.');
      refreshAll();
    },
    onError: (err) => setBanner(err instanceof Error ? err.message : 'Código inválido o expirado.'),
  });

  const welcomeScene = scenes.find((s) => s.scene_type === 'welcome');
  const pendingCommands = (commandsQuery.data ?? []).filter((c) => c.status === 'pending');

  const automationSaveMutation = useMutation({
    mutationFn: () => {
      const next = normalizeLiveAutomationConfig(automationConfig);
      if (next.startsAt && next.endsAt && Date.parse(next.endsAt) <= Date.parse(next.startsAt)) {
        throw new Error('La hora de finalización debe ser posterior al inicio.');
      }
      return saveLiveAutomationConfig(eventId, next);
    },
    onSuccess: (saved) => {
      setAutomationDirty(false);
      setAutomationConfig(normalizeLiveAutomationConfig(saved.automation_config));
      queryClient.setQueryData(['admin', 'live', eventId, 'program'], saved);
      setBanner('La programación automática quedó guardada.');
      refreshAll();
    },
    onError: (error) => setBanner(error instanceof Error ? error.message : 'No se pudo guardar Aurevia Live.'),
  });

  const liveToggleMutation = useMutation({
    mutationFn: (enabled: boolean) => {
      const modules = eventQuery.data?.enabled_modules;
      if (!modules) throw new Error('No se cargó la configuración del evento.');
      return updateEvent(eventId, { enabled_modules: { ...modules, big_screen: enabled } });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events', 'detail', eventId] });
      setBanner('Estado de Aurevia Live actualizado.');
    },
    onError: (error) => setBanner(error instanceof Error ? error.message : 'No se pudo actualizar Aurevia Live.'),
  });

  const setAutomationField = <K extends keyof LiveAutomationConfig>(key: K, value: LiveAutomationConfig[K]) => {
    setAutomationConfig((current) => ({ ...current, [key]: value }));
    setAutomationDirty(true);
  };

  const liveProjectionUrl = slug ? new URL(`/live/${encodeURIComponent(slug)}`, participationUrl).href : '';
  const copyProjectionUrl = async () => {
    if (!liveProjectionUrl) return;
    try {
      await navigator.clipboard.writeText(liveProjectionUrl);
      setBanner('Enlace de solo proyección copiado. Conserva la privacidad del PIN si el evento es privado.');
    } catch {
      setBanner(liveProjectionUrl);
    }
  };

  // Automatización en sesión activa del director si timeline está en modo 'automatic'
  useEffect(() => {
    const tl = timelineQuery.data?.timeline;
    if (!tl || tl.mode !== 'automatic' || tl.status !== 'running') return;
    const activeItem = timelineQuery.data?.items.find((i) => i.status === 'active');
    if (!activeItem || !activeItem.started_at) return;

    const elapsedSec = (Date.now() - new Date(activeItem.started_at).getTime()) / 1000;
    if (elapsedSec >= activeItem.duration_seconds) {
      const nextItem = timelineQuery.data?.items.find(
        (i) => i.sort_order > activeItem.sort_order && i.status === 'pending',
      );
      void (async () => {
        await updateTimelineItemStatus(activeItem.id, 'completed');
        if (nextItem) {
          await updateTimelineItemStatus(nextItem.id, 'active');
          if (nextItem.scene_id) {
            await publishLiveProgram({ eventId, sceneId: nextItem.scene_id });
          }
        } else {
          await updateTimelineConfig(tl.id, { status: 'idle' });
        }
        refreshAll();
      })();
    }
  }, [timelineQuery.data, eventId]);

  const isLiveOn = Boolean(eventQuery.data?.enabled_modules.big_screen);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#342D27]">
      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5D8C5] pb-5">
          <div className="space-y-1.5">
            <Link
              to={eventId ? getEventDirectorReturnPath(eventId) : '/admin'}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#876637] transition hover:text-[#342D27]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Volver al evento
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#342D27] sm:text-4xl">
                Aurevia Live
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ${
                  isLiveOn
                    ? 'border-[#B99A65] bg-[#EDE2D2] text-[#342D27]'
                    : 'border-[#E5D8C5] bg-[#FFFDFA] text-[#716457]'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${isLiveOn ? 'bg-[#B99A65]' : 'bg-[#D9C8B3]'}`} aria-hidden="true" />
                {isLiveOn ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            <p className="text-sm text-[#716457]">{eventQuery.data?.title ?? 'Cargando celebración…'}</p>
          </div>

          <label className="inline-flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-[#E5D8C5] bg-[#FFFDFA] px-5 py-3 text-sm font-medium text-[#342D27] shadow-sm transition hover:border-[#B99A65]">
            <input
              type="checkbox"
              checked={isLiveOn}
              disabled={!eventQuery.data || liveToggleMutation.isPending}
              onChange={(event) => liveToggleMutation.mutate(event.target.checked)}
              className="h-5 w-5 accent-[#876637]"
            />
            <span>Activar Aurevia Live</span>
          </label>
        </div>

        {banner && (
          <p role="status" className="rounded-2xl border border-[#B99A65]/55 bg-[#EDE2D2]/75 px-4 py-3 text-sm font-medium text-[#342D27]">
            {banner}
          </p>
        )}

        <section className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
          <form
            onSubmit={(event) => { event.preventDefault(); automationSaveMutation.mutate(); }}
            className="space-y-6 rounded-3xl border border-[#E5D8C5] bg-[#FFFDFA] p-6 shadow-luxury sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#876637]">
                  Experiencia autónoma
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">
                  Programación automática
                </h2>
                <p className="mt-1 text-xs text-[#716457]">
                  La pantalla se adapta a tu invitación y rota los recuerdos sin operador.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#B99A65]/45 bg-[#EDE2D2]/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#876637]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Automático
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs font-medium text-[#68574A]">
                <span>Inicio opcional ({eventTimeZone})</span>
                <input
                  type="datetime-local"
                  value={formatDateTimeInZone(automationConfig.startsAt, eventTimeZone)}
                  onChange={(e) => setAutomationField('startsAt', parseDateTimeInZone(e.target.value, eventTimeZone))}
                  className="block min-h-11 w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3.5 text-sm text-[#342D27] focus:border-[#B99A65] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-[#68574A]">
                <span>Finalización opcional ({eventTimeZone})</span>
                <input
                  type="datetime-local"
                  value={formatDateTimeInZone(automationConfig.endsAt, eventTimeZone)}
                  onChange={(e) => setAutomationField('endsAt', parseDateTimeInZone(e.target.value, eventTimeZone))}
                  className="block min-h-11 w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] px-3.5 text-sm text-[#342D27] focus:border-[#B99A65] focus:outline-none"
                />
              </label>
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#876637]">
                Ritmo de presentación
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {([
                  ['tranquilo', 'Tranquilo', '14 segundos por escena'],
                  ['equilibrado', 'Equilibrado', '9 segundos por escena'],
                  ['dinamico', 'Dinámico', '6 segundos por escena'],
                ] as const).map(([paceId, title, desc]) => {
                  const selected = automationConfig.pace === paceId;
                  return (
                    <button
                      key={paceId}
                      type="button"
                      onClick={() => setAutomationField('pace', paceId)}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-[#B99A65] bg-[#EDE2D2] text-[#342D27] shadow-sm'
                          : 'border-[#E5D8C5] bg-[#FAF7F2] text-[#68574A] hover:border-[#B99A65]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{title}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-[#876637]" aria-hidden="true" />}
                      </div>
                      <p className="mt-1 text-[11px] opacity-80">{desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <fieldset className="space-y-2.5">
              <legend className="mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#876637]">
                Contenidos habilitados
              </legend>
              {([
                ['photos', 'Fotografías de Social y de la invitación', true],
                ['dedications', 'Dedicatorias aprobadas de Social', Boolean(eventQuery.data?.enabled_modules.gallery && eventQuery.data?.enabled_modules.guestbook)],
                ['qr', 'QR para participar y compartir', Boolean(eventQuery.data?.enabled_modules.gallery || playStatusQuery.data?.enabled)],
                ['playResults', 'Clasificación y premiación de Play', Boolean(playStatusQuery.data?.enabled)],
              ] as const).map(([key, label, available]) => (
                <label
                  key={key}
                  className={`flex min-h-11 items-center gap-3 rounded-xl border px-3.5 text-sm transition ${
                    available
                      ? 'border-[#E5D8C5] bg-[#FAF7F2] text-[#342D27] hover:border-[#B99A65]'
                      : 'border-transparent bg-[#F4EFE6] text-[#716457]/55'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={automationConfig.content[key]}
                    disabled={!available || !isLiveOn}
                    onChange={(e) => setAutomationField('content', { ...automationConfig.content, [key]: e.target.checked })}
                    className="h-4 w-4 accent-[#876637]"
                  />
                  <span>{label}</span>
                </label>
              ))}
              <p className="pt-1 text-[11px] leading-relaxed text-[#716457]">
                La bienvenida, la identidad visual y la despedida se conservan automáticamente.
              </p>
            </fieldset>

            <button
              type="submit"
              disabled={!isLiveOn || !automationDirty || automationSaveMutation.isPending}
              className="min-h-12 w-full rounded-full border border-[#B99A65] bg-gradient-to-r from-[#EDE2D2] via-[#E5D3B8] to-[#EDE2D2] px-5 text-xs font-bold uppercase tracking-[0.18em] text-[#342D27] shadow-sm transition hover:brightness-[1.03] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {automationSaveMutation.isPending ? 'Guardando programación…' : 'Guardar programación'}
            </button>
          </form>

          <div className="flex flex-col justify-between space-y-5 rounded-3xl border border-[#E5D8C5] bg-[#FFFDFA] p-6 shadow-luxury sm:p-7">
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#876637]">
                  Proyección 16:9
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">Pantalla gigante</h2>
                <p className="mt-1 text-xs text-[#716457]">
                  Vista previa en vivo y enlace directo de proyección.
                </p>
              </div>

              <div className="aspect-video overflow-hidden rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] shadow-md">
                {screenPreviewDataQuery.data && previewScene ? (
                  <SceneRenderer
                    data={screenPreviewDataQuery.data}
                    overrideScene={previewScene}
                    overridePayload={previewScene.config_json}
                    compact
                    ignoreBlackScreen
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-sm text-[#716457]">
                    <Monitor className="h-7 w-7 text-[#B99A65]" aria-hidden="true" />
                    <span>La vista previa estará disponible al activar Aurevia Live.</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={!isLiveOn || !slug}
                  onClick={() => window.open(liveProjectionUrl, '_blank', 'noopener,noreferrer')}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#B99A65] bg-gradient-to-r from-[#EDE2D2] via-[#E5D3B8] to-[#EDE2D2] px-5 text-xs font-bold uppercase tracking-[0.16em] text-[#342D27] shadow-sm transition hover:brightness-[1.03] disabled:opacity-45"
                >
                  <ExternalLink className="h-4 w-4 text-[#876637]" aria-hidden="true" />
                  Abrir pantalla gigante
                </button>
                <button
                  type="button"
                  disabled={!isLiveOn || !slug}
                  onClick={() => void copyProjectionUrl()}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#E5D8C5] bg-[#FAF7F2] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#68574A] transition hover:border-[#B99A65] disabled:opacity-45"
                >
                  <Copy className="h-4 w-4 text-[#B99A65]" aria-hidden="true" />
                  Copiar enlace
                </button>
              </div>
              {eventQuery.data?.require_guest_pin && (
                <p className="text-[11px] leading-relaxed text-[#716457]">
                  La proyección conserva el PIN del evento si está configurado y no concede acceso administrativo.
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      <details className="mx-auto mb-8 max-w-6xl rounded-2xl border border-[#E5D8C5] bg-[#FFFDFA] p-4 shadow-sm sm:p-6">
        <summary className="cursor-pointer select-none text-sm font-bold uppercase tracking-[0.18em] text-[#876637]">Controles avanzados · escenas, programación manual, pantallas e historial</summary>
        <div className="mt-5 rounded-2xl bg-[#12161C] p-3 text-[#F5F2EB]">
      {/* Barra superior oscura profesional */}
      <header className="border-b border-[#C5A059]/25 bg-[#12161C] px-4 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/admin/events/${eventId}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C5A059] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Director
            </Link>
            <div>
              <h1 className="font-serif text-xl font-bold text-white">
                AUREVIA LIVE · Control Center
              </h1>
              <p className="text-[11px] text-white/60">{eventQuery.data?.title}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                connectionState === 'online'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              {connectionState === 'online' ? `Realtime · Rev #${program?.revision ?? 1}` : 'Reconectando'}
            </span>

            <button
              type="button"
              onClick={() =>
                void updateLiveFlags(eventId, { is_rehearsal_mode: !program?.is_rehearsal_mode }).then(
                  refreshAll,
                )
              }
              className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                program?.is_rehearsal_mode
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-white/70'
              }`}
            >
              {program?.is_rehearsal_mode ? 'Modo Ensayo: ON' : 'Modo Ensayo: OFF'}
            </button>

            <button
              type="button"
              onClick={() =>
                void updateLiveFlags(eventId, { audio_muted: !program?.audio_muted }).then(refreshAll)
              }
              className="rounded-full border border-white/15 bg-white/5 p-2 text-white/80 hover:bg-white/10"
              title="Silenciar audio global"
            >
              {program?.audio_muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
            </button>

            {welcomeScene && (
              <button
                type="button"
                onClick={() => publishMutation.mutate({ sceneId: welcomeScene.id })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3A30] px-3.5 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#294D3F]"
              >
                <Home className="h-3.5 w-3.5" />
                Bienvenida
              </button>
            )}

            <button
              type="button"
              onClick={() => blackScreenMutation.mutate(!program?.is_black_screen)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
                program?.is_black_screen
                  ? 'bg-rose-600 text-white'
                  : 'border border-rose-500/50 bg-rose-950/50 text-rose-200 hover:bg-rose-900'
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              {program?.is_black_screen ? 'Quitar Pantalla Negra' : 'Pantalla Negra'}
            </button>

            {slug && (
              <Link
                to={`/screen/${slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5A059] px-3.5 py-2 text-xs font-bold text-[#14261F]"
              >
                <Tv className="h-3.5 w-3.5" />
                Abrir Pantalla
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        {banner && (
          <div className="rounded-xl border border-[#C5A059]/40 bg-[#C5A059]/15 px-4 py-2.5 text-xs font-semibold text-[#F5F2EB]">
            {banner}
          </div>
        )}

        {/* Alertas de Cabina DJ / Animador */}
        {pendingCommands.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-amber-400/50 bg-amber-950/40 p-4">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Bell className="h-4 w-4" />
              Avisos de Cabina DJ / Animador ({pendingCommands.length})
            </h3>
            {pendingCommands.map((cmd) => (
              <div
                key={cmd.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/40 px-3.5 py-2 text-xs"
              >
                <span>
                  <strong>{cmd.sender_label}:</strong>{' '}
                  {String(cmd.payload_json?.message ?? cmd.command_type)}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void resolveLiveCommand(cmd.id, 'accepted').then(refreshAll)}
                    className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    Entendido
                  </button>
                  <button
                    type="button"
                    onClick={() => void resolveLiveCommand(cmd.id, 'dismissed').then(refreshAll)}
                    className="rounded bg-white/10 px-2.5 py-1 text-[11px]"
                  >
                    Descartar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Monitores PREVIEW y PROGRAM */}
        <div className="grid gap-5 lg:grid-cols-2">
          {/* PREVIEW */}
          <div className="flex flex-col rounded-2xl border border-amber-500/40 bg-[#141920] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
                <Eye className="h-3.5 w-3.5" />
                PREVIEW · Siguiente Escena
              </span>
              <span className="text-xs font-semibold text-white/80">
                {previewScene?.title ?? 'Sin seleccionar'}
              </span>
            </div>

            <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
              {screenPreviewDataQuery.data && previewScene ? (
                <SceneRenderer
                  data={screenPreviewDataQuery.data}
                  overrideScene={previewScene}
                  overridePayload={previewScene.config_json}
                  compact
                  ignoreBlackScreen
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-white/40">
                  Selecciona una escena abajo para previsualizar
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!previewScene || publishMutation.isPending}
              onClick={() =>
                previewScene &&
                publishMutation.mutate({
                  sceneId: previewScene.id,
                  payload: previewScene.config_json,
                })
              }
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C5A059] py-3.5 text-sm font-bold uppercase tracking-wider text-[#14261F] shadow-lg transition hover:brightness-110 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Enviar a Pantalla (PROGRAM)
            </button>
          </div>

          {/* PROGRAM */}
          <div className="flex flex-col rounded-2xl border border-rose-500/50 bg-[#141920] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600/25 px-3 py-1 text-xs font-bold text-rose-300">
                <Monitor className="h-3.5 w-3.5" />
                PROGRAM · Al Aire Ahora
              </span>
              <span className="text-xs font-semibold text-white/80">
                {program?.is_black_screen ? 'PANTALLA NEGRA' : programScene?.title ?? 'Bienvenida'}
              </span>
            </div>

            <div className="aspect-video w-full overflow-hidden rounded-xl border border-rose-500/30 bg-black">
              {screenPreviewDataQuery.data ? (
                <SceneRenderer data={screenPreviewDataQuery.data} compact />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-white/40">
                  Cargando señal de salida...
                </div>
              )}
            </div>

            {/* Controles rápidos de temporizador / Hora Loca */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#C5A059]" />
                <input
                  type="text"
                  value={timerLabel}
                  onChange={(e) => setTimerLabel(e.target.value)}
                  className="w-28 rounded bg-white/10 px-2 py-1 text-xs text-white"
                />
                <input
                  type="number"
                  min={10}
                  max={3600}
                  value={timerDuration}
                  onChange={(e) => setTimerDuration(Number(e.target.value))}
                  className="w-16 rounded bg-white/10 px-2 py-1 font-mono text-xs text-white"
                />
                <span className="text-white/50">s</span>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => timerMutation.mutate('start')}
                  className="rounded bg-emerald-600 px-2.5 py-1.5 font-bold text-white"
                >
                  <Play className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => timerMutation.mutate('pause')}
                  className="rounded bg-amber-600 px-2.5 py-1.5 font-bold text-white"
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => timerMutation.mutate('resume')}
                  className="rounded bg-sky-600 px-2.5 py-1.5 font-bold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => timerMutation.mutate('cancel')}
                  className="rounded bg-rose-600 px-2.5 py-1.5 font-bold text-white"
                >
                  <Square className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-navegación del Control Center */}
        <div className="flex gap-2 border-b border-white/10 pb-2">
          {[
            { id: 'scenes', label: `Biblioteca de Escenas (${scenes.length})` },
            { id: 'timeline', label: 'Programador / Línea de Tiempo' },
            { id: 'screens', label: `Pantallas Vinculadas (${devicesQuery.data?.length ?? 0})` },
            { id: 'logs', label: 'Historial de Acciones' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveSubTab(t.id as typeof activeSubTab)}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeSubTab === t.id
                  ? 'bg-[#C5A059] text-[#14261F]'
                  : 'bg-white/5 text-white/70 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: BIBLIOTECA DE ESCENAS & ANUNCIOS */}
        {activeSubTab === 'scenes' && (
          <div className="space-y-5">
            {/* Acceso rápido para crear Mural Audiovisual Combinado */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C5A059]/30 bg-[#141920] p-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#C5A059]">
                  Mural Audiovisual Combinado + Voz Controlada
                </p>
                <p className="text-[11px] text-white/70">
                  Muestra simultáneamente foto destacada, mosaico, dedicatorias, QR y top mesas. Los mensajes de voz aprobados solo suenan si el operador pulsa reproducir.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await createLiveScene({
                      eventId,
                      sceneType: 'audiovisual_mural',
                      title: 'Mural Audiovisual Combinado',
                      configJson: { showRanking: true, qrTarget: 'camera' },
                    });
                    await queryClient.invalidateQueries({ queryKey: ['admin', 'live', eventId, 'scenes'] });
                    setBanner('Escena Mural Audiovisual agregada a la biblioteca.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5A059] px-3.5 py-2 text-xs font-bold text-[#14261F]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Crear Mural Audiovisual
                </button>
              </div>
              {(() => {
                const approvedVoices = (voiceQuery.data?.items ?? []).filter(
                  (v) => v.moderation_status === 'approved' && v.signedUrl,
                );
                if (approvedVoices.length === 0) return null;
                return (
                  <div className="mt-3 w-full border-t border-white/10 pt-3">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-white/60">
                      Mensajes de Voz Aprobados (Reproducción manual exclusiva del operador)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {approvedVoices.slice(0, 6).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => toggleOperatorVoice(v.id, v.signedUrl)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                            playingVoiceId === v.id
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10'
                          }`}
                        >
                          {playingVoiceId === v.id ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                          <span>{v.author_name} ({v.duration_seconds}s)</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {scenes.map((sc) => {
                const isPrev = previewScene?.id === sc.id;
                const isProg = programScene?.id === sc.id && !program?.is_black_screen;
                return (
                  <div
                    key={sc.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                      isProg
                        ? 'border-rose-500 bg-rose-950/25'
                        : isPrev
                          ? 'border-amber-400 bg-amber-950/20'
                          : 'border-white/10 bg-[#141920]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#C5A059]">
                        <span>{SCENE_TYPE_META[sc.scene_type]?.label ?? sc.scene_type}</span>
                        {isProg && <span className="text-rose-400">AL AIRE</span>}
                      </div>
                      <h4 className="mt-1 font-serif text-base font-bold text-white">{sc.title}</h4>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => previewMutation.mutate(sc)}
                        className="flex-1 rounded-lg border border-amber-400/40 bg-amber-500/10 py-2 text-[11px] font-bold text-amber-200 hover:bg-amber-500/20"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          publishMutation.mutate({ sceneId: sc.id, payload: sc.config_json })
                        }
                        className="flex-1 rounded-lg bg-[#C5A059] py-2 text-[11px] font-bold text-[#14261F] hover:brightness-110"
                      >
                        Proyectar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Creador rápido de Anuncio Personalizado */}
            <form
              onSubmit={async (e: FormEvent) => {
                e.preventDefault();
                if (!announcementHeadline.trim()) return;
                const created = await createLiveScene({
                  eventId,
                  sceneType: 'announcement' as SceneType,
                  title: announcementHeadline.trim(),
                  configJson: {
                    headline: announcementHeadline.trim(),
                    body: announcementBody.trim(),
                  },
                });
                setAnnouncementHeadline('');
                setAnnouncementBody('');
                await previewMutation.mutateAsync(created);
                setBanner('Anuncio creado y cargado en PREVIEW.');
              }}
              className="rounded-2xl border border-white/10 bg-[#141920] p-4"
            >
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#C5A059]">
                Crear Anuncio Personalizado Rápido
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={announcementHeadline}
                  onChange={(e) => setAnnouncementHeadline(e.target.value)}
                  placeholder="Título del anuncio (ej. ¡Pasamos al Salón!)"
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={announcementBody}
                  onChange={(e) => setAnnouncementBody(e.target.value)}
                  placeholder="Mensaje secundario"
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
                >
                  <Plus className="h-4 w-4" />
                  Cargar a PREVIEW
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: PROGRAMADOR / LÍNEA DE TIEMPO */}
        {activeSubTab === 'timeline' && (
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141920] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-white">
                  Programador del Evento
                </h3>
                <p className="text-xs text-white/60">
                  Nota: El modo AUTOMÁTICO ejecuta transiciones mientras la sesión del Director permanezca abierta.
                </p>
              </div>
              {timelineQuery.data?.timeline && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void updateTimelineConfig(timelineQuery.data!.timeline!.id, {
                        mode:
                          timelineQuery.data!.timeline!.mode === 'manual' ? 'automatic' : 'manual',
                      }).then(refreshAll)
                    }
                    className="rounded-xl border border-[#C5A059]/40 px-3 py-2 text-xs font-bold text-[#C5A059]"
                  >
                    Modo: {timelineQuery.data.timeline.mode.toUpperCase()}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void updateTimelineConfig(timelineQuery.data!.timeline!.id, {
                        status:
                          timelineQuery.data!.timeline!.status === 'running' ? 'paused' : 'running',
                      }).then(refreshAll)
                    }
                    className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                  >
                    {timelineQuery.data.timeline.status === 'running'
                      ? 'Pausar Línea'
                      : 'Iniciar Línea'}
                  </button>
                </div>
              )}
            </div>

            <form
              onSubmit={async (e: FormEvent) => {
                e.preventDefault();
                if (!timelineQuery.data?.timeline || !tlTitle.trim()) return;
                await createTimelineItem({
                  eventId,
                  timelineId: timelineQuery.data.timeline.id,
                  sortOrder: (timelineQuery.data.items.length ?? 0) + 1,
                  scheduledTime: tlTime,
                  durationSeconds: 300,
                  title: tlTitle.trim(),
                  sceneId: tlSceneId || null,
                  activationMode: 'manual',
                });
                setTlTitle('');
                refreshAll();
              }}
              className="grid gap-2 sm:grid-cols-4"
            >
              <input
                type="text"
                value={tlTime}
                onChange={(e) => setTlTime(e.target.value)}
                placeholder="21:00"
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                value={tlTitle}
                onChange={(e) => setTlTitle(e.target.value)}
                placeholder="Momento (ej. Entrada Novios)"
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <select
                value={tlSceneId}
                onChange={(e) => setTlSceneId(e.target.value)}
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              >
                <option value="">Escena asociada...</option>
                {scenes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-[#C5A059] px-4 py-2 text-xs font-bold text-[#14261F]"
              >
                Agregar Momento
              </button>
            </form>

            <div className="space-y-2">
              {(timelineQuery.data?.items ?? []).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-xs"
                >
                  <div>
                    <span className="font-mono text-[#C5A059]">{item.scheduled_time}</span> ·{' '}
                    <strong>{item.title}</strong> ({item.status})
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateTimelineItemStatus(item.id, 'active');
                      if (item.scene_id) {
                        await publishMutation.mutateAsync({ sceneId: item.scene_id });
                      }
                      refreshAll();
                    }}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
                  >
                    Ejecutar Ahora
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: VINCULACIÓN DE PANTALLAS */}
        {activeSubTab === 'screens' && (
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141920] p-5">
            <h3 className="font-serif text-xl font-bold text-white">
              Emparejamiento Seguro de Pantallas
            </h3>
            <p className="text-xs text-white/60">
              Abre <code className="font-mono text-[#C5A059]">/screen</code> en el televisor o proyector e introduce aquí el código de 6 caracteres.
            </p>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                pairMutation.mutate();
              }}
              className="grid gap-3 sm:grid-cols-3"
            >
              <input
                type="text"
                required
                maxLength={8}
                value={pairingCode}
                onChange={(e) => setPairingCode(e.target.value.toUpperCase())}
                placeholder="Código (ej. A7K9M2)"
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 font-mono text-sm uppercase text-white"
              />
              <input
                type="text"
                required
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="Nombre (ej. Pantalla LED Tarima)"
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                disabled={pairMutation.isPending}
                className="rounded-xl bg-[#C5A059] px-4 py-2 text-xs font-bold text-[#14261F]"
              >
                Autorizar Pantalla
              </button>
            </form>

            <div className="space-y-2">
              {(devicesQuery.data ?? []).map((dev) => (
                <div
                  key={dev.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">{dev.device_name}</p>
                    <p className="text-white/50">
                      Estado: {dev.status} · Última conexión:{' '}
                      {new Date(dev.last_seen_at).toLocaleTimeString()}
                    </p>
                  </div>
                  {dev.status === 'paired' && (
                    <button
                      type="button"
                      onClick={() => void revokeDisplayDevice(eventId, dev.id).then(refreshAll)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600/80 px-3 py-1.5 font-bold text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Revocar
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: BITÁCORA DE AUDITORÍA */}
        {activeSubTab === 'logs' && (
          <div className="space-y-2 rounded-2xl border border-white/10 bg-[#141920] p-5">
            <h3 className="font-serif text-xl font-bold text-white">Bitácora de Acciones</h3>
            {(logsQuery.data ?? []).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-xl bg-black/30 px-3.5 py-2 text-xs"
              >
                <span>
                  <strong className="text-[#C5A059]">{log.action}</strong> ·{' '}
                  {JSON.stringify(log.details_json)}
                </span>
                <span className="font-mono text-[11px] text-white/50">
                  {new Date(log.created_at).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
        </div>
      </details>
    </div>
  );
}

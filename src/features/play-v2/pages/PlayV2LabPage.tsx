/**
 * PlayV2LabPage — Laboratorio Aurevia Play (Exclusivo Desarrollo Local)
 * Ruta: /demo/play/lab
 * Permite probar individualmente los 4 juegos, Hora Loca y Gran Final sobre el evento
 * aislado "Valeria & Alejandro" (Romantic Ivory), simular 5/10/20 participantes [SIM],
 * probar triples empates criptográficos, acelerar desbloqueos y generar QR LAN real
 * (usando la IP local del computador, nunca localhost) para iPad y celular.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Award,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  FastForward,
  Flame,
  FlaskConical,
  Gamepad2,
  MailOpen,
  Pause,
  Play,
  QrCode,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tv,
  Users,
  Wifi,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { usePageSeo } from '@/lib/seo';
import { SignatureMonogramCrest } from '../components/SignaturePrimitives';
import { buildLanOrigin, fetchLocalLanInfo, type LocalLanInfo } from '../lanSyncClient';
import {
  resetValeriaAlejandroDemoEvent,
  saveLocalManagedEvent,
  useLocalEventBySlugOrId,
} from '../localEventStore';
import { getParticipantGameProgress, TIEBREAK_ANNOUNCEMENT_TEXT } from '../playV2LocalEngine';
import { resolvePlayV2Theme } from '../themeAdapter';
import {
  createDefaultPlayV2Config,
  PLAY_V2_GAME_META,
  type PlayV2GameKey,
} from '../types';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';

export function PlayV2LabPage() {
  usePageSeo({ title: 'Laboratorio Aurevia Play · Desarrollo Local', noindex: true });

  const localEvent = useLocalEventBySlugOrId('valeria-alejandro');
  const [lanInfo, setLanInfo] = useState<LocalLanInfo | null>(null);
  const [lanQrDataUrl, setLanQrDataUrl] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [simCount, setSimCount] = useState<5 | 10 | 20>(10);
  const [simTieMode, setSimTieMode] = useState<'none' | 'tie_1st' | 'tie_2nd' | 'tie_3rd'>('tie_1st');
  const [accelMode, setAccelMode] = useState<'manual' | '10s' | '30s' | '45m'>('45m');
  const [labResultsLog, setLabResultsLog] = useState<string[]>([
    'Evento aislado "Valeria & Alejandro" (Romantic Ivory) listo con motor real.',
  ]);

  useEffect(() => {
    void fetchLocalLanInfo().then(setLanInfo);
  }, []);

  const playConfig = useMemo(() => {
    const base =
      localEvent?.config.playV2 ??
      createDefaultPlayV2Config('Valeria & Alejandro', 'Nuestra Boda', { enabled: true });
    if (accelMode === '10s') {
      return { ...base, autoUnlockEnabled: true, unlockIntervalMinutes: 10 / 60 };
    }
    if (accelMode === '30s') {
      return { ...base, autoUnlockEnabled: true, unlockIntervalMinutes: 30 / 60 };
    }
    if (accelMode === 'manual') {
      return { ...base, autoUnlockEnabled: false };
    }
    return base;
  }, [accelMode, localEvent?.config.playV2]);

  const slug = localEvent?.slug || 'valeria-alejandro';
  const session = usePlayV2LocalSession({
    slug,
    eventTitle: localEvent?.config.title || 'Nuestra Boda',
    honorees: localEvent?.config.honorees || 'Valeria & Alejandro',
    eventDateLabel: 'Hacienda Santa Bárbara',
    config: playConfig,
  });

  const theme = useMemo(
    () =>
      resolvePlayV2Theme(
        localEvent?.config ?? {
          title: 'Nuestra Boda',
          honorees: 'Valeria & Alejandro',
          monogram: 'V & A',
          stylePresetId: 'romantic_ivory',
        },
        playConfig,
        'romantic_ivory',
      ),
    [localEvent?.config, playConfig],
  );

  const browserOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const lanOrigin = buildLanOrigin(lanInfo);
  const djToken = playConfig.accessControl?.djToken || 'dj_valeria_alejandro_2027';
  const tvToken = playConfig.accessControl?.tvToken || 'tv_valeria_alejandro_2027';

  // Enlaces locales (PC) y enlaces LAN reales (iPad / Celular)
  const accessLinks = useMemo(
    () => [
      {
        id: 'lab',
        label: 'Laboratorio',
        localUrl: `${browserOrigin}/demo/play/lab`,
        lanUrl: `${lanOrigin}/demo/play/lab`,
        route: '/demo/play/lab',
        Icon: FlaskConical,
      },
      {
        id: 'editor',
        label: 'Editor de preguntas',
        localUrl: `${browserOrigin}/local/studio/${localEvent?.id ?? 'local-valeria-alejandro'}`,
        lanUrl: `${lanOrigin}/local/studio/${localEvent?.id ?? 'local-valeria-alejandro'}`,
        route: `/local/studio/${localEvent?.id ?? 'local-valeria-alejandro'}`,
        Icon: Sparkles,
      },
      {
        id: 'guest',
        label: 'Vista del invitado',
        localUrl: `${browserOrigin}/play/${slug}`,
        lanUrl: `${lanOrigin}/play/${slug}`,
        route: `/play/${slug}`,
        Icon: Gamepad2,
      },
      {
        id: 'control',
        label: 'Play Control (iPad/PC)',
        localUrl: `${browserOrigin}/play/${slug}/control?dj=${djToken}`,
        lanUrl: `${lanOrigin}/play/${slug}/control?dj=${djToken}`,
        route: `/play/${slug}/control?dj=${djToken}`,
        Icon: Radio,
      },
      {
        id: 'tv',
        label: 'Play TV (16:9)',
        localUrl: `${browserOrigin}/play/${slug}/tv?tv=${tvToken}`,
        lanUrl: `${lanOrigin}/play/${slug}/tv?tv=${tvToken}`,
        route: `/play/${slug}/tv?tv=${tvToken}`,
        Icon: Tv,
      },
      {
        id: 'ranking',
        label: 'Ranking en vivo',
        localUrl: `${browserOrigin}/play/${slug}?tab=ranking`,
        lanUrl: `${lanOrigin}/play/${slug}?tab=ranking`,
        route: `/play/${slug}?tab=ranking`,
        Icon: Award,
      },
      {
        id: 'final',
        label: 'Gran final (Podio)',
        localUrl: `${browserOrigin}/play/${slug}/tv?tv=${tvToken}`,
        lanUrl: `${lanOrigin}/play/${slug}/tv?tv=${tvToken}`,
        route: `/play/${slug}/tv?tv=${tvToken}`,
        Icon: Crown,
      },
    ],
    [browserOrigin, djToken, lanOrigin, localEvent?.id, slug, tvToken],
  );

  // QR escaneable apuntando SIEMPRE a la IP LAN real (nunca localhost)
  const guestLanUrl = `${lanOrigin}/play/${slug}`;
  useEffect(() => {
    void QRCode.toDataURL(guestLanUrl, {
      width: 520,
      margin: 2,
      color: { dark: '#193B32', light: '#FAF8F3' },
    }).then(setLanQrDataUrl);
  }, [guestLanUrl]);

  if (!import.meta.env.DEV) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3] px-6 text-center">
        <div className="max-w-md rounded-3xl border border-champagne/40 bg-white p-8">
          <h1 className="font-serif text-3xl text-[#193B32]">Entorno exclusivo de desarrollo</h1>
          <p className="mt-2 text-xs text-graphite-muted">
            El Laboratorio Aurevia Play no está disponible en compilaciones de producción.
          </p>
        </div>
      </div>
    );
  }

  const logAction = (msg: string) => {
    const stamp = new Date().toLocaleTimeString('es-CO');
    setLabResultsLog((prev) => [`[${stamp}] ${msg}`, ...prev].slice(0, 12));
  };

  const copyToClipboard = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const { state, leaderboard, eligibleLeaderboard, podiumEvaluation } = session;
  const simCountInSession = leaderboard.filter((p) => p.id.startsWith('sim-')).length;
  const physicalCountInSession = leaderboard.length - simCountInSession;

  const activeGameLabel = state.podiumRevealed
    ? 'Gran Final · Podio Oficial'
    : state.activeSpotlightGame
      ? PLAY_V2_GAME_META[state.activeSpotlightGame].title
      : 'En espera de inicio';

  const handleLaunchGame = (gk: PlayV2GameKey) => {
    const res = session.unlockGameManually(gk);
    if (!res.ok && res.error) {
      logAction(`Bloqueado: ${res.error}`);
      return;
    }
    session.resetSingleGameInLab(gk);
    logAction(`Iniciado inmediatamente: ${PLAY_V2_GAME_META[gk].title}`);
  };

  const handleResetDemoEvent = () => {
    const freshEv = resetValeriaAlejandroDemoEvent();
    saveLocalManagedEvent(freshEv);
    session.resetPlayV2();
    setAccelMode('45m');
    logAction('Evento "Valeria & Alejandro" y su sesión restablecidos a su estado base.');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      {/* Cabecera Signature del Laboratorio */}
      <header
        className="border-b px-5 py-6 sm:px-8"
        style={{
          background: `linear-gradient(145deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
          color: theme.stageText,
          borderColor: theme.stageBorder,
        }}
      >
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <SignatureMonogramCrest
              monogram={theme.monogram}
              theme={theme}
              size="md"
              onStage={true}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.26em]"
                  style={{
                    backgroundColor: `${theme.accentColor}24`,
                    color: theme.accentColor,
                    border: `1px solid ${theme.accentColor}55`,
                  }}
                >
                  <FlaskConical className="h-3 w-3" />
                  Laboratorio Aurevia Play · Solo Desarrollo Local
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <Wifi className="h-3 w-3" />
                  Red LAN: {lanInfo?.lanIps?.[0] || 'Detectando IP…'}:5173
                </span>
              </div>
              <h1
                className="mt-1.5 text-3xl font-semibold sm:text-4xl"
                style={{ fontFamily: theme.fontEditorial }}
              >
                {localEvent?.config.honorees || 'Valeria & Alejandro'} · {theme.presetName}
              </h1>
              <p className="mt-1 text-xs opacity-80">
                Motor real conectado (sin datos de producción) · {playConfig.trivia.questions.length}{' '}
                preguntas Trivia · {playConfig.dilemma.items.length} dilemas ·{' '}
                {playConfig.fourMoments.missions.length} misiones
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20"
              onClick={handleResetDemoEvent}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restablecer evento demo
            </Button>
            <Link
              to={`/local/studio/${localEvent?.id ?? 'local-valeria-alejandro'}`}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentButtonTextColor,
              }}
            >
              Abrir Studio Editor
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Telemetría en tiempo real */}
        <div className="mx-auto mt-6 grid max-w-7xl gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Estado de conexión', value: 'LAN + BroadcastChannel Activo' },
            { label: 'Servidor local', value: lanOrigin.replace('http://', '') },
            {
              label: 'Participantes',
              value: `${leaderboard.length} (${simCountInSession} [SIM] · ${physicalCountInSession} reales)`,
            },
            { label: 'Juego activo', value: activeGameLabel },
            {
              label: 'Elegibles Podio (4/4)',
              value: `${eligibleLeaderboard.length} de ${leaderboard.length}`,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl px-4 py-3"
              style={{
                backgroundColor: 'rgba(255,255,255,0.06)',
                border: `1px solid ${theme.stageBorder}`,
              }}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-65">
                {stat.label}
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-white">{stat.value}</p>
            </div>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-5 py-7 sm:px-8">
        {/* ── 1. ACCESOS FUNCIONALES Y QR LAN PARA IPAD Y CELULAR ── */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                  Accesos vinculados a «Valeria & Alejandro»
                </p>
                <h2 className="font-serif text-2xl font-semibold text-emeraldDeep">
                  Abrir o copiar enlaces locales y de red Wi-Fi
                </h2>
              </div>
              <span className="rounded-full bg-ivory-soft px-3 py-1 font-mono text-[11px] text-emeraldDeep">
                IP LAN: {lanOrigin}
              </span>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {accessLinks.map(({ id, label, route, lanUrl, Icon }) => (
                <div
                  key={id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-champagne/30 bg-ivory-soft/60 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emeraldDeep text-ivory">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-emeraldDeep">{label}</p>
                      <p className="truncate font-mono text-[10px] text-graphite-muted">{lanUrl}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copyToClipboard(id, lanUrl)}
                      title="Copiar enlace LAN para iPad/celular"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-champagne/40 bg-white text-emeraldDeep hover:bg-ivory-soft"
                    >
                      {copiedId === id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <Link
                      to={route}
                      target={id === 'lab' ? undefined : '_blank'}
                      className="inline-flex items-center gap-1 rounded-full bg-emeraldDeep px-3 py-1.5 text-[11px] font-bold text-ivory hover:opacity-95"
                    >
                      Abrir
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* QR LAN real sin localhost */}
          <div className="flex flex-col items-center justify-between rounded-3xl border border-champagne/45 bg-white p-6 text-center lg:col-span-4">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                <QrCode className="h-3 w-3" />
                QR Válido en Red Local (Sin localhost)
              </span>
              <h3 className="mt-2 font-serif text-xl font-semibold text-emeraldDeep">
                Escanea desde tu iPad o celular
              </h3>
            </div>
            {lanQrDataUrl && (
              <img
                src={lanQrDataUrl}
                alt="QR LAN Aurevia Play"
                className="my-3 h-44 w-44 rounded-2xl border border-champagne/40 p-1.5"
              />
            )}
            <p className="break-all font-mono text-[11px] text-emeraldDeep">{guestLanUrl}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 w-full"
              onClick={() => void copyToClipboard('qr-lan', guestLanUrl)}
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedId === 'qr-lan' ? 'Enlace LAN copiado' : 'Copiar enlace LAN de invitados'}
            </Button>
          </div>
        </section>

        {/* ── 2. PRUEBAS INDIVIDUALES DE LOS 6 MOMENTOS + CONTROL MAESTRO ── */}
        <section className="rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-champagne/25 pb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                Pruebas Individuales con el Motor Real
              </p>
              <h2 className="font-serif text-2xl font-semibold text-emeraldDeep">
                Lanzar y controlar cada juego al instante
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {state.status === 'idle' && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    session.startPlayV2();
                    logAction('Sesión iniciada desde el Laboratorio.');
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  Iniciar
                </Button>
              )}
              {state.status === 'running' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    session.pausePlayV2();
                    logAction('Sesión pausada.');
                  }}
                >
                  <Pause className="h-3.5 w-3.5" />
                  Pausar
                </Button>
              )}
              {state.status === 'paused' && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    session.resumePlayV2();
                    logAction('Sesión reanudada.');
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  Reanudar
                </Button>
              )}
              <Button
                type="button"
                variant="champagne"
                size="sm"
                onClick={() => {
                  session.simulateResponsesForCurrentRound();
                  logAction('Respuestas simuladas inyectadas en la ronda activa.');
                }}
              >
                Simular respuestas
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  session.resetPlayV2();
                  logAction('Sesión reiniciada por completo.');
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reiniciar sesión
              </Button>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {/* 01 Trivia */}
            <div className="flex flex-col justify-between rounded-2xl border border-champagne/30 bg-ivory-soft/50 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                  01 · ¿Cuánto me conoces?
                </p>
                <h3 className="mt-0.5 font-serif text-lg font-semibold text-emeraldDeep">
                  Trivia ({playConfig.trivia.questions.length} preguntas reales)
                </h3>
                <p className="mt-1 text-xs text-graphite-muted">
                  Pregunta {state.triviaCursor.questionIndex + 1}/{playConfig.trivia.questions.length} ·
                  Fase: <strong>{state.triviaCursor.phase}</strong>
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Button type="button" size="sm" variant="primary" onClick={() => handleLaunchGame('trivia')}>
                  Iniciar / Reiniciar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const next = state.triviaCursor.questionIndex + 1;
                    if (next < playConfig.trivia.questions.length) {
                      session.setTriviaStep(next, 'open');
                      logAction(`Trivia: avanzada a pregunta ${next + 1}.`);
                    } else {
                      session.finishGameInLab('trivia');
                      logAction('Trivia finalizada.');
                    }
                  }}
                >
                  Avanzar pregunta
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    session.setTriviaStep(state.triviaCursor.questionIndex, 'reveal');
                    logAction('Trivia: respuesta oficial revelada.');
                  }}
                >
                  Revelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    session.finishGameInLab('trivia');
                    logAction('Trivia marcada como finalizada.');
                  }}
                >
                  Finalizar
                </Button>
              </div>
            </div>

            {/* 02 Dilema */}
            <div className="flex flex-col justify-between rounded-2xl border border-champagne/30 bg-ivory-soft/50 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                  02 · El gran dilema
                </p>
                <h3 className="mt-0.5 font-serif text-lg font-semibold text-emeraldDeep">
                  Duelo ({playConfig.dilemma.items.length} dilemas reales)
                </h3>
                <p className="mt-1 text-xs text-graphite-muted">
                  Dilema {state.dilemmaCursor.dilemmaIndex + 1}/{playConfig.dilemma.items.length} ·
                  Fase: <strong>{state.dilemmaCursor.phase}</strong>
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Button type="button" size="sm" variant="primary" onClick={() => handleLaunchGame('dilemma')}>
                  Iniciar / Reiniciar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const next = state.dilemmaCursor.dilemmaIndex + 1;
                    if (next < playConfig.dilemma.items.length) {
                      session.setDilemmaStep(next, 'voting');
                      logAction(`El gran dilema: avanzado a duelo ${next + 1}.`);
                    } else {
                      session.finishGameInLab('dilemma');
                    }
                  }}
                >
                  Avanzar pregunta
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    session.setDilemmaStep(state.dilemmaCursor.dilemmaIndex, 'reveal');
                    logAction('El gran dilema: veredicto revelado.');
                  }}
                >
                  Revelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    session.finishGameInLab('dilemma');
                    logAction('El gran dilema finalizado.');
                  }}
                >
                  Finalizar
                </Button>
              </div>
            </div>

            {/* 03 Cuatro Momentos */}
            <div className="flex flex-col justify-between rounded-2xl border border-champagne/30 bg-ivory-soft/50 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                  03 · Cuatro momentos
                </p>
                <h3 className="mt-0.5 font-serif text-lg font-semibold text-emeraldDeep">
                  Misiones Fotográficas y Collage
                </h3>
                <p className="mt-1 text-xs text-graphite-muted">
                  Hora Loca: <strong>{state.horaLocaActive ? 'Activa' : 'Bloqueada'}</strong>
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => handleLaunchGame('four_moments')}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Abrir misiones
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="champagne"
                  onClick={() => {
                    session.triggerHoraLoca();
                    logAction('05. Hora Loca activada inmediatamente (4.ª misión abierta).');
                  }}
                >
                  <Flame className="h-3.5 w-3.5" />
                  05. Activar Hora Loca
                </Button>
              </div>
            </div>

            {/* 04 Mensaje Secreto */}
            <div className="flex flex-col justify-between rounded-2xl border border-champagne/30 bg-ivory-soft/50 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                  04 · El mensaje secreto
                </p>
                <h3 className="mt-0.5 font-serif text-lg font-semibold text-emeraldDeep">
                  Carta de Gratitud
                </h3>
                <p className="mt-1 text-xs text-graphite-muted">
                  Estado actual: <strong>{state.secretMessagePhase}</strong>
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => handleLaunchGame('secret_message')}
                >
                  <MailOpen className="h-3.5 w-3.5" />
                  Iniciar / Abrir
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    session.setSecretMessagePhase('revealed');
                    logAction('Mensaje Secreto revelado en pantalla gigante e invitados.');
                  }}
                >
                  Revelar carta
                </Button>
              </div>
            </div>

            {/* 06 Gran Final */}
            <div className="flex flex-col justify-between rounded-2xl border border-champagne/45 bg-ivory-soft p-4 md:col-span-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                  06 · Gran Final y Desempate Criptográfico
                </p>
                <h3 className="mt-0.5 font-serif text-lg font-semibold text-emeraldDeep">
                  Evaluar elegibles (4/4), anunciar empate y ejecutar sorteo único
                </h3>
                <p className="mt-1 text-xs text-graphite-muted">
                  Estado podio:{' '}
                  <strong>
                    {state.podiumRevealed
                      ? 'Podio Oficial Revelado'
                      : state.activeTiebreakDisplay
                        ? `Empate en ${state.activeTiebreakDisplay.rank}° puesto (${state.activeTiebreakDisplay.candidateIds.length} candidatos)`
                        : 'Pendiente de cierre'}
                  </strong>
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    session.evaluateAndPreparePodium();
                    logAction('Gran Final: clasificación congelada y evaluada.');
                  }}
                >
                  <Crown className="h-3.5 w-3.5" />
                  1. Congelar y evaluar podio
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="champagne"
                  disabled={!state.activeTiebreakDisplay || state.podiumRevealed}
                  onClick={() => {
                    session.executeTiebreakDraw();
                    logAction('Gran Final: sorteo criptográfico único ejecutado y persistido.');
                  }}
                >
                  2. Ejecutar desempate criptográfico único
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ── 3. MODO ACELERADO + SIMULACIÓN DE 5 / 10 / 20 PARTICIPANTES Y EMPATES ── */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Modo Acelerado (Sección 6) */}
          <div className="space-y-4 rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6 lg:col-span-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                Modo de Prueba Acelerado (Solo Laboratorio)
              </p>
              <h3 className="font-serif text-xl font-semibold text-emeraldDeep">
                Intervalos temporales sin alterar el valor real (45 min)
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'manual', label: 'Desbloqueo manual' },
                  { id: '10s', label: 'Acelerado: 10 seg' },
                  { id: '30s', label: 'Acelerado: 30 seg' },
                  { id: '45m', label: 'Real: 45 min' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAccelMode(opt.id);
                    logAction(`Modo de intervalo cambiado a: ${opt.label}`);
                  }}
                  className={`rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                    accelMode === opt.id
                      ? 'border-emeraldDeep bg-emeraldDeep text-ivory'
                      : 'border-champagne/35 bg-ivory-soft text-emeraldDeep'
                  }`}
                >
                  <Clock className="mr-1.5 inline h-3.5 w-3.5" />
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const nextLocked = session.unlockStatus.nextLocked?.game;
                  if (nextLocked) {
                    session.unlockGameManually(nextLocked);
                    logAction(`Avance inmediato desbloqueado: ${PLAY_V2_GAME_META[nextLocked].title}`);
                  } else {
                    logAction('Los 4 juegos ya están desbloqueados.');
                  }
                }}
              >
                <FastForward className="h-3.5 w-3.5" />
                Avanzar a siguiente experiencia ahora
              </Button>
            </div>

            {/* Registro de resultados del laboratorio */}
            <div className="rounded-2xl border border-champagne/30 bg-ivory-soft p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emeraldDeep">
                Bitácora de Pruebas en Vivo
              </p>
              <div className="mt-2 max-h-44 space-y-1 overflow-y-auto font-mono text-[11px] text-graphite">
                {labResultsLog.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>
          </div>

          {/* Simulación de 5, 10 o 20 participantes + Empates (Secciones 7 y 8) */}
          <div className="space-y-4 rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6 lg:col-span-7">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                Simulación de Participantes [SIM] y Casos de Empate
              </p>
              <h3 className="font-serif text-xl font-semibold text-emeraldDeep">
                Generar masa de prueba conservando dispositivos físicos reales
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-full border border-champagne/40 bg-ivory-soft p-1">
                {([5, 10, 20] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setSimCount(cnt)}
                    className={`rounded-full px-3.5 py-1 text-xs font-bold ${
                      simCount === cnt ? 'bg-emeraldDeep text-ivory' : 'text-graphite-muted'
                    }`}
                  >
                    {cnt} participantes
                  </button>
                ))}
              </div>

              <select
                value={simTieMode}
                onChange={(e) =>
                  setSimTieMode(e.target.value as 'none' | 'tie_1st' | 'tie_2nd' | 'tie_3rd')
                }
                className="rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2 text-xs font-semibold text-emeraldDeep"
              >
                <option value="tie_1st">Triple empate en 1° puesto (3 elegibles 4/4)</option>
                <option value="tie_2nd">Empate en 2° puesto</option>
                <option value="tie_3rd">Empate en 3° puesto</option>
                <option value="none">Distribución realista sin empate</option>
              </select>

              <Button
                type="button"
                variant="champagne"
                size="sm"
                onClick={() => {
                  session.simulateLabParticipants({ count: simCount, tieMode: simTieMode });
                  logAction(`Simulados ${simCount} participantes [SIM] (modo: ${simTieMode}).`);
                }}
              >
                <Users className="h-3.5 w-3.5" />
                Inyectar simulación [SIM]
              </Button>
            </div>

            {/* Anuncio obligatorio de desempate + Resultado persistido */}
            {state.activeTiebreakDisplay && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs">
                <p className="font-bold uppercase tracking-wider text-amber-900">
                  Anuncio Oficial de Desempate ({state.activeTiebreakDisplay.rank}° puesto ·{' '}
                  {state.activeTiebreakDisplay.tiedPoints.toLocaleString('es-CO')} pts)
                </p>
                <p className="mt-1 italic text-amber-950">“{TIEBREAK_ANNOUNCEMENT_TEXT}”</p>
              </div>
            )}

            {state.podiumRevealed && podiumEvaluation.podium.length > 0 && (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-emerald-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Podio Oficial Persistido (sobrevive a recargas):
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {podiumEvaluation.podium.map((entry) => (
                    <div key={entry.rank} className="rounded-xl bg-white p-2.5 shadow-sm">
                      <p className="font-bold text-emeraldDeep">
                        {entry.rank}° · {entry.participant.displayName}
                      </p>
                      <p className="font-mono text-[11px] text-graphite-muted">
                        {entry.participant.totalPoints.toLocaleString('es-CO')} pts{' '}
                        {entry.wonByTiebreak ? '· Desempate único' : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tabla de participantes activos (diferenciando [SIM] vs Dispositivos Físicos) */}
            <div className="max-h-64 overflow-y-auto rounded-2xl border border-champagne/30">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-ivory-soft text-[10px] uppercase tracking-wider text-emeraldDeep">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Participante</th>
                    <th className="px-3 py-2">Origen</th>
                    <th className="px-3 py-2">Juegos</th>
                    <th className="px-3 py-2 text-right">Puntos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-champagne/20">
                  {leaderboard.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-graphite-muted">
                        Aún no hay participantes. Pulsa «Inyectar simulación [SIM]» o escanea el QR con tu celular.
                      </td>
                    </tr>
                  ) : (
                    leaderboard.map((p, i) => {
                      const prog = getParticipantGameProgress(p, playConfig);
                      const isSim = p.id.startsWith('sim-');
                      return (
                        <tr key={p.id}>
                          <td className="px-3 py-2 font-mono">{i + 1}</td>
                          <td className="px-3 py-2 font-semibold text-emeraldDeep">
                            {p.displayName}
                            <span className="ml-1.5 font-mono text-[10px] text-graphite-muted">
                              ({p.deviceCode})
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            {isSim ? (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                Ficticio [SIM]
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                Dispositivo real
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            {prog.completedCount}/4 {prog.eligibleForPodium ? '· Elegible' : ''}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-emeraldDeep">
                            {p.totalPoints.toLocaleString('es-CO')}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── 4. REFLEJO REAL DEL EDITOR DE PREGUNTAS (SECCIÓN 9) ── */}
        <section className="rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                Sincronización Real con el Editor de Studio
              </p>
              <h2 className="font-serif text-2xl font-semibold text-emeraldDeep">
                Preguntas activas leídas directamente desde el evento «Valeria & Alejandro»
              </h2>
            </div>
            <Link
              to={`/local/studio/${localEvent?.id ?? 'local-valeria-alejandro'}`}
              className="rounded-full border border-emeraldDeep/25 bg-ivory-soft px-4 py-2 text-xs font-bold text-emeraldDeep"
            >
              Editar preguntas en Studio →
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {playConfig.trivia.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-2xl border border-champagne/25 bg-ivory-soft/50 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emeraldDeep">Pregunta {idx + 1}</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                </div>
                <p className="mt-1 font-semibold text-graphite">{q.prompt}</p>
                <p className="mt-1 text-[11px] text-emerald-700">
                  Oficial: {['A', 'B', 'C', 'D'][q.correctIndex]}. {q.options[q.correctIndex]}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

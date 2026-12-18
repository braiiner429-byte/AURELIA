import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  Lock,
  MessageCircle,
  Pause,
  Play,
  QrCode,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tv,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { EnabledModules } from '@/types/event.types';
import type { InvitationConfig } from '@/types/template.types';
import { buildEventPlayAccessLinks } from '@/lib/publicLinks';
import { generateSecureAccessToken } from '../../localEventStore';
import { buildLanOrigin, fetchLocalLanInfo, type LocalLanInfo } from '../../lanSyncClient';
import {
  PREPARATION_STATUS_LABELS,
  type PlayValidationReport,
} from '../../playV2Validator';
import type {
  PlayV2Config,
  PlayV2GameKey,
} from '../../types';

function addMinutesToIsoTime(isoLocal: string | undefined, addMin: number): string {
  if (!isoLocal) {
    const h = Math.floor(addMin / 60);
    const m = addMin % 60;
    return `+${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const parsed = new Date(isoLocal);
  if (Number.isNaN(parsed.getTime())) return `+${addMin} min`;
  const target = new Date(parsed.getTime() + addMin * 60_000);
  return target.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * FASE 5 — LÍNEA TEMPORAL Y MOTOR DE DESBLOQUEO (SECCIÓN 17)
 * ═══════════════════════════════════════════════════════════════════════════ */
export function PlayEditorScheduleSection({
  playConfig,
  isCompetitiveLocked,
  liveSessionStatus,
  nextUnlockLabel,
  onUpdatePlay,
  onStartLive,
  onPauseLive,
  onResumeLive,
  onManualUnlockGame,
  onTriggerHoraLoca,
  onOpenPlayControl,
}: {
  playConfig: PlayV2Config;
  isCompetitiveLocked: boolean;
  liveSessionStatus: 'idle' | 'running' | 'paused' | 'closed';
  nextUnlockLabel: string;
  onUpdatePlay: (patch: Partial<PlayV2Config>) => void;
  onStartLive?: () => { ok: boolean; error?: string };
  onPauseLive?: () => void;
  onResumeLive?: () => void;
  onManualUnlockGame?: (gk: PlayV2GameKey) => { ok: boolean; error?: string };
  onTriggerHoraLoca?: () => void;
  onOpenPlayControl?: () => void;
}) {
  const [confirmManualGame, setConfirmManualGame] = useState<PlayV2GameKey | null>(null);
  const [scheduleAlert, setScheduleAlert] = useState<string | null>(null);

  const interval = playConfig.unlockIntervalMinutes || 45;
  const timelineNodes = useMemo(
    () => [
      {
        id: 'trivia',
        timeTag: addMinutesToIsoTime(playConfig.scheduledStartIso, 0),
        offsetTag: '00:00',
        title: '¿Cuánto me conoces?',
        detail: 'Apertura oficial de Aurevia Play · Concurso de preguntas con racha',
        gameKey: 'trivia' as PlayV2GameKey,
      },
      {
        id: 'dilemma',
        timeTag: addMinutesToIsoTime(playConfig.scheduledStartIso, interval),
        offsetTag: `00:${String(interval).padStart(2, '0')}`,
        title: 'El gran dilema',
        detail: 'Duelo de predicción colectiva y revelación del veredicto',
        gameKey: 'dilemma' as PlayV2GameKey,
      },
      {
        id: 'four_moments',
        timeTag: addMinutesToIsoTime(playConfig.scheduledStartIso, interval * 2),
        offsetTag: addMinutesToIsoTime(undefined, interval * 2).replace('+', ''),
        title: 'Cuatro momentos',
        detail: 'Primeras tres misiones abiertas; la cuarta aguarda la Hora Loca',
        gameKey: 'four_moments' as PlayV2GameKey,
      },
      {
        id: 'secret_message',
        timeTag: addMinutesToIsoTime(playConfig.scheduledStartIso, interval * 3),
        offsetTag: addMinutesToIsoTime(undefined, interval * 3).replace('+', ''),
        title: 'El mensaje secreto',
        detail: 'Palabras desordenadas y revelación cinematográfica de gratitud',
        gameKey: 'secret_message' as PlayV2GameKey,
      },
      {
        id: 'hora_loca',
        timeTag: playConfig.fourMoments.hasHoraLoca ? 'Hora Loca' : 'Momento Especial',
        offsetTag: 'En pista',
        title: playConfig.fourMoments.hasHoraLoca
          ? 'Cuarta fotografía — La Hora Loca'
          : playConfig.fourMoments.equivalentTitle,
        detail: 'Desbloquea la cuarta misión para completar el collage oficial',
      },
      {
        id: 'finale',
        timeTag: playConfig.scheduledCloseIso
          ? new Date(playConfig.scheduledCloseIso).toLocaleTimeString('es-CO', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Cierre',
        offsetTag: 'Gran Final',
        title: 'Ceremonia de Podio Oficial',
        detail: 'Elegibles quienes completaron los 4 desafíos · Sorteo único ante empates',
      },
    ],
    [
      interval,
      playConfig.fourMoments.equivalentTitle,
      playConfig.fourMoments.hasHoraLoca,
      playConfig.scheduledCloseIso,
      playConfig.scheduledStartIso,
    ],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-champagne/25 pb-3.5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
            Fase 5 · Programación de la Celebración
          </p>
          <h3 className="font-serif text-2xl font-semibold text-emeraldDeep">
            Horarios y secuencia oficial de desbloqueos
          </h3>
        </div>
        {onOpenPlayControl && (
          <Button type="button" variant="primary" size="sm" onClick={onOpenPlayControl}>
            <Radio className="h-3.5 w-3.5" />
            Abrir cabina Play Control
          </Button>
        )}
      </div>

      {scheduleAlert && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {scheduleAlert}
        </div>
      )}

      {/* Parámetros de programación */}
      <div className="grid gap-4 rounded-3xl border border-champagne/35 bg-ivory-soft p-5 sm:grid-cols-3">
        <Input
          label="Hora estimada de inicio"
          type="datetime-local"
          value={playConfig.scheduledStartIso ?? ''}
          onChange={(e) => onUpdatePlay({ scheduledStartIso: e.target.value || undefined })}
          hint="Los intervalos corren al activar Aurevia Play"
        />

        <Input
          label="Intervalo entre juegos (minutos)"
          type="number"
          min={5}
          max={180}
          disabled={isCompetitiveLocked}
          value={String(playConfig.unlockIntervalMinutes)}
          onChange={(e) =>
            onUpdatePlay({
              unlockIntervalMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 45)),
            })
          }
          hint="Predeterminado aprobado: 45 minutos"
        />

        <Input
          label="Horario estimado de cierre"
          type="datetime-local"
          value={playConfig.scheduledCloseIso ?? ''}
          onChange={(e) => onUpdatePlay({ scheduledCloseIso: e.target.value || undefined })}
          hint="Referencia para Gran Final"
        />
      </div>

      {/* Estado actual y controles rápidos sincronizados */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-champagne/35 bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <Clock className="h-5 w-5 text-champagne-dark" />
          <div>
            <p className="text-xs font-bold text-emeraldDeep">
              Estado en vivo:{' '}
              {liveSessionStatus === 'running'
                ? 'En celebración (reloj activo)'
                : liveSessionStatus === 'paused'
                  ? 'En pausa (sin desbloqueos accidentales)'
                  : liveSessionStatus === 'closed'
                    ? 'Gran Final / Cerrado'
                    : 'En espera de activación'}
            </p>
            <p className="text-[11px] text-graphite-muted">Próxima experiencia: {nextUnlockLabel}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {liveSessionStatus === 'idle' && onStartLive && (
            <Button
              type="button"
              variant="champagne"
              size="sm"
              onClick={() => {
                const res = onStartLive();
                if (!res.ok && res.error) setScheduleAlert(res.error);
                else setScheduleAlert(null);
              }}
            >
              <Play className="h-3.5 w-3.5" />
              Activar Aurevia Play
            </Button>
          )}
          {liveSessionStatus === 'running' && onPauseLive && (
            <Button type="button" variant="outline" size="sm" onClick={onPauseLive}>
              <Pause className="h-3.5 w-3.5" />
              Pausar reloj
            </Button>
          )}
          {liveSessionStatus === 'paused' && onResumeLive && (
            <Button type="button" variant="primary" size="sm" onClick={onResumeLive}>
              <Play className="h-3.5 w-3.5" />
              Reanudar
            </Button>
          )}
          {onTriggerHoraLoca && (
            <Button type="button" variant="outline" size="sm" onClick={onTriggerHoraLoca}>
              <Sparkles className="h-3.5 w-3.5" />
              Activar Hora Loca
            </Button>
          )}
        </div>
      </div>

      {/* Línea temporal visual dentro de Studio */}
      <div className="relative space-y-3 rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6">
        <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
          Escaleta visual de la celebración (no exige completar un juego para abrir el siguiente; sí exige los 4 para el podio)
        </p>

        <div className="space-y-3 pt-2">
          {timelineNodes.map((node, idx) => (
            <div
              key={node.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-champagne/25 bg-ivory-soft/60 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="min-w-[74px] rounded-xl bg-emeraldDeep px-2.5 py-2 text-center text-ivory">
                  <div className="font-mono text-xs font-bold">{node.timeTag}</div>
                  <div className="text-[9px] uppercase tracking-wider text-champagne">
                    {node.offsetTag}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                    Paso 0{idx + 1}
                  </p>
                  <h4 className="font-serif text-lg font-semibold text-emeraldDeep">
                    {node.title}
                  </h4>
                  <p className="text-xs text-graphite-muted">{node.detail}</p>
                </div>
              </div>

              {node.gameKey && onManualUnlockGame && (
                <div className="shrink-0">
                  {confirmManualGame === node.gameKey ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="champagne"
                        size="sm"
                        onClick={() => {
                          const res = onManualUnlockGame(node.gameKey!);
                          if (!res.ok && res.error) setScheduleAlert(res.error);
                          setConfirmManualGame(null);
                        }}
                      >
                        Confirmar desbloqueo
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmManualGame(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmManualGame(node.gameKey!)}
                    >
                      Activar manualmente
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * FASE 9 — CENTRO DE ENTREGA COMERCIAL, ACCESOS Y QR REALES (SECCIONES 24–26)
 * ═══════════════════════════════════════════════════════════════════════════ */
export function PlayEditorDeliveryCenter({
  slug,
  eventTitle,
  honorees,
  isLocalEvent,
  enabledModules,
  invitationConfig,
  playConfig,
  validation,
  onUpdatePlay,
}: {
  slug: string;
  eventTitle: string;
  honorees: string;
  isLocalEvent?: boolean;
  enabledModules?: EnabledModules;
  invitationConfig: InvitationConfig;
  playConfig: PlayV2Config;
  validation: PlayValidationReport;
  onUpdatePlay: (patch: Partial<PlayV2Config>) => void;
}) {
  const [lanInfo, setLanInfo] = useState<LocalLanInfo | null>(null);
  useEffect(() => {
    void fetchLocalLanInfo().then(setLanInfo);
  }, []);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const qrOrigin = import.meta.env.DEV ? buildLanOrigin(lanInfo) : origin;

  const safeSlug = slug.trim();
  const clientToken = playConfig.accessControl?.clientToken || 'cl-aurevia-local';
  const djToken = playConfig.accessControl?.djToken || 'dj-aurevia-local';
  const tvToken = playConfig.accessControl?.tvToken || 'tv-aurevia-local';

  // Servicio centralizado de enlaces reales del evento (Sección 12 — nunca usa rutas de demostración)
  const accessLinks = useMemo(
    () =>
      buildEventPlayAccessLinks({
        slug: safeSlug,
        origin: qrOrigin,
        isLocalEvent,
        standaloneMode: playConfig.standaloneMode,
        playEnabled: Boolean(playConfig.enabled),
        socialEnabled: Boolean(invitationConfig.social?.enabled),
        tokens: { clientToken, djToken, tvToken },
      }),
    [
      clientToken,
      djToken,
      invitationConfig.social?.enabled,
      isLocalEvent,
      playConfig.enabled,
      playConfig.standaloneMode,
      qrOrigin,
      safeSlug,
      tvToken,
    ],
  );

  const publicInvitationUrl = accessLinks.publicInvitationUrl ?? '';
  const publicSocialUrl = accessLinks.publicSocialUrl ?? '';
  const publicPlayUrl = accessLinks.publicPlayUrl ?? '';
  const privateClientUrl = accessLinks.privateClientUrl;
  const djControlUrl = accessLinks.djControlUrl ?? '';
  const tvBroadcastUrl = accessLinks.tvBroadcastUrl ?? '';

  const [playQrDataUrl, setPlayQrDataUrl] = useState<string>('');
  const [invQrDataUrl, setInvQrDataUrl] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (playConfig.enabled && publicPlayUrl && accessLinks.hasValidSlug) {
      void QRCode.toDataURL(publicPlayUrl, {
        width: 640,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#14261F', light: '#FAF8F3' },
      }).then((url) => {
        if (active) setPlayQrDataUrl(url);
      });
    } else {
      setPlayQrDataUrl('');
    }
    if (!playConfig.standaloneMode && publicInvitationUrl && accessLinks.hasValidSlug) {
      void QRCode.toDataURL(publicInvitationUrl, {
        width: 640,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#14261F', light: '#FAF8F3' },
      }).then((url) => {
        if (active) setInvQrDataUrl(url);
      });
    } else {
      setInvQrDataUrl('');
    }
    return () => {
      active = false;
    };
  }, [
    accessLinks.hasValidSlug,
    playConfig.enabled,
    playConfig.standaloneMode,
    publicInvitationUrl,
    publicPlayUrl,
  ]);

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2200);
  };

  const downloadQrPng = (dataUrl: string, name: string) => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${name}-${safeSlug}.png`;
    a.click();
  };

  const rotateToken = (role: 'client' | 'dj' | 'tv') => {
    const current = playConfig.accessControl ?? {
      clientToken,
      djToken,
      tvToken,
      clientEditingAllowed: true,
      versionHistory: [],
    };
    onUpdatePlay({
      accessControl: {
        ...current,
        clientToken: role === 'client' ? generateSecureAccessToken('cl') : current.clientToken,
        djToken: role === 'dj' ? generateSecureAccessToken('dj') : current.djToken,
        tvToken: role === 'tv' ? generateSecureAccessToken('tv') : current.tvToken,
      },
    });
  };

  // Mensajes comerciales listos para copiar a WhatsApp (Sección 26)
  const clientWhatsappMessage = useMemo(() => {
    const lines = [
      'Hola, tu celebración Aurevia está preparada.',
      '',
      'Desde tu portal privado podrás consultar la invitación, administrar las funcionalidades contratadas y preparar las experiencias de tu evento.',
      '',
      `• Celebración: ${honorees || eventTitle}`,
      `• Portal privado Mi celebración: ${privateClientUrl}`,
    ];
    if (!playConfig.standaloneMode && publicInvitationUrl) {
      lines.push(`• Invitación pública: ${publicInvitationUrl}`);
    }
    if (invitationConfig.social?.enabled && publicSocialUrl) {
      lines.push(`• Aurevia Social (red privada y galería): ${publicSocialUrl}`);
    }
    if (playConfig.enabled && publicPlayUrl) {
      lines.push(`• Acceso invitados Aurevia Play: ${publicPlayUrl}`);
    }
    return lines.join('\n');
  }, [
    eventTitle,
    honorees,
    invitationConfig.social?.enabled,
    playConfig.enabled,
    playConfig.standaloneMode,
    privateClientUrl,
    publicInvitationUrl,
    publicPlayUrl,
    publicSocialUrl,
  ]);

  const djWhatsappMessage = useMemo(() => {
    return [
      `Hola, compartimos los accesos operativos autorizados de Aurevia Play para ${honorees || eventTitle}:`,
      '',
      `1. Consola DJ / Presentador (iPad o PC): ${djControlUrl}`,
      `2. Pantalla Gigante 16:9 (Play TV): ${tvBroadcastUrl}`,
      `3. Enlace y QR público para invitados: ${publicPlayUrl}`,
      '',
      'Instrucciones rápidas de operación:',
      `• Inicio: abre Play TV en la pantalla principal (1920×1080) para proyectar el QR y pulsa "Iniciar Emisión" en Play Control (intervalo automático cada ${playConfig.unlockIntervalMinutes} min).`,
      '• Hora loca: en la pestaña Escaleta pulsa "Preparar Hora Loca" -> "Confirmar Emisión" para desbloquear la 4.ª misión fotográfica.',
      '• Premiación final: valida las fotografías pendientes, congela la clasificación oficial, ejecuta el sorteo criptográfico si hay empate y revela el Podio.',
    ].join('\n');
  }, [djControlUrl, eventTitle, honorees, playConfig.unlockIntervalMinutes, publicPlayUrl, tvBroadcastUrl]);

  const statusMeta = PREPARATION_STATUS_LABELS[validation.effectiveStatus];

  return (
    <div className="space-y-6">
      {/* Cabecera de estado y módulos contratados */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-champagne/40 bg-ivory-soft p-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
            Fase 9 · Entrega Comercial del Evento
          </p>
          <h3 className="mt-0.5 font-serif text-2xl font-semibold text-emeraldDeep">
            Centro de Entrega · {honorees || eventTitle}
          </h3>
          <p className="mt-1 text-xs text-graphite-muted">
            Modalidad:{' '}
            <strong>
              {playConfig.standaloneMode
                ? 'Aurevia Play Independiente (sin invitación digital)'
                : 'Ecosistema Integrado con Invitación Digital'}
            </strong>{' '}
            · Progreso verificado: <strong>{validation.progressPercent}%</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-emeraldDeep/20 bg-white px-4 py-1.5 text-xs font-bold text-emeraldDeep">
            Estado: {statusMeta.label}
          </span>
        </div>
      </div>

      {/* Funcionalidades contratadas activas */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Invitación Digital', active: !playConfig.standaloneMode },
          { label: 'RSVP & Mesas', active: !playConfig.standaloneMode && enabledModules?.rsvp !== false },
          { label: 'Aurevia Social (Galería & Muro)', active: Boolean(invitationConfig.social?.enabled) },
          { label: 'Aurevia Play (4 Juegos)', active: playConfig.enabled },
          { label: 'Play Control (DJ / iPad)', active: playConfig.enabled },
          { label: 'Play TV 16:9', active: playConfig.enabled && enabledModules?.big_screen !== false },
        ]
          .filter((m) => m.active)
          .map((m) => (
            <span
              key={m.label}
              className="inline-flex items-center gap-1.5 rounded-full border border-champagne/40 bg-white px-3 py-1 text-[11px] font-semibold text-emeraldDeep"
            >
              <Check className="h-3 w-3 text-emerald-600" />
              {m.label}
            </span>
          ))}
      </div>

      {/* 1. ENLACES PÚBLICOS Y CÓDIGOS QR VERIFICABLES (INVITADOS) */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-emeraldDeep" />
          <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-emeraldDeep">
            1. Enlaces Públicos para Invitados (Seguros para compartir e imprimir)
          </h4>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {!playConfig.standaloneMode && (
            <div className="flex flex-col justify-between rounded-3xl border border-champagne/35 bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                    Público · Invitados
                  </span>
                  <h5 className="mt-2 font-serif text-xl font-semibold text-emeraldDeep">
                    Invitación Digital Pública
                  </h5>
                  <p className="mt-1 break-all font-mono text-[11px] text-graphite-muted">
                    {publicInvitationUrl}
                  </p>
                  <p className="mt-2 text-[11px] text-graphite-muted">
                    Permisos: lectura de invitación, RSVP y acceso directo a Aurevia Play. Nunca concede permisos administrativos.
                  </p>
                </div>
                {invQrDataUrl && (
                  <img
                    src={invQrDataUrl}
                    alt="QR Invitación"
                    className="h-24 w-24 shrink-0 rounded-xl border border-champagne/40 p-1"
                  />
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <a href={publicInvitationUrl} target="_blank" rel="noreferrer">
                  <Button type="button" variant="primary" size="sm">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir
                  </Button>
                </a>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void copyText('inv-url', publicInvitationUrl)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === 'inv-url' ? 'Copiado' : 'Copiar enlace'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => downloadQrPng(invQrDataUrl, 'qr-invitacion')}
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar QR
                </Button>
              </div>
            </div>
          )}

          {playConfig.enabled && publicPlayUrl && (
          <div className="flex flex-col justify-between rounded-3xl border border-champagne/35 bg-white p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                  Público · Participación QR
                </span>
                <h5 className="mt-2 font-serif text-xl font-semibold text-emeraldDeep">
                  Aurevia Play · Acceso de Invitados
                </h5>
                <p className="mt-1 break-all font-mono text-[11px] text-graphite-muted">
                  {publicPlayUrl}
                </p>
                <p className="mt-2 text-[11px] text-graphite-muted">
                  Permisos: acreditación individual, participación en los 4 juegos, subida de fotos y consulta de ranking permitido. Respuestas protegidas.
                </p>
              </div>
              {playQrDataUrl && (
                <img
                  src={playQrDataUrl}
                  alt="QR Aurevia Play"
                  className="h-24 w-24 shrink-0 rounded-xl border border-champagne/40 p-1"
                />
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <a href={publicPlayUrl} target="_blank" rel="noreferrer">
                <Button type="button" variant="champagne" size="sm">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir Aurevia Play
                </Button>
              </a>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void copyText('play-url', publicPlayUrl)}
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedId === 'play-url' ? 'Copiado' : 'Copiar enlace'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadQrPng(playQrDataUrl, 'qr-aurevia-play')}
              >
                <QrCode className="h-3.5 w-3.5" />
                Descargar QR PNG
              </Button>
            </div>
          </div>
          )}
        </div>
      </div>

      {/* 2. PORTAL PRIVADO DEL CLIENTE (MI CELEBRACIÓN) */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-champagne-dark" />
          <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-emeraldDeep">
            2. Enlace Privado para el Cliente (Mi celebración)
          </h4>
        </div>

        <div className="rounded-3xl border border-champagne/45 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800 border border-amber-200">
                Privado · Exclusivo Anfitriones
              </span>
              <h5 className="mt-2 font-serif text-xl font-semibold text-emeraldDeep">
                Portal Privado «Mi celebración»
              </h5>
              <p className="mt-1 break-all font-mono text-[11px] text-graphite-muted">
                {privateClientUrl}
              </p>
              <p className="mt-2 text-xs text-graphite-muted">
                Permisos: personalizar preguntas, dilemas, misiones fotográficas, frase de agradecimiento y premios exclusivamente de este evento, sin acceso global a Aurevia Studio ni reglas competitivas.
              </p>
            </div>

            <label className="flex items-center gap-2.5 rounded-xl border border-champagne/35 bg-ivory-soft px-3.5 py-2 text-xs font-semibold text-emeraldDeep">
              <span>Permitir edición al cliente</span>
              <input
                type="checkbox"
                checked={playConfig.accessControl?.clientEditingAllowed !== false}
                onChange={(e) =>
                  onUpdatePlay({
                    accessControl: {
                      clientToken,
                      djToken,
                      tvToken,
                      versionHistory: playConfig.accessControl?.versionHistory ?? [],
                      ...playConfig.accessControl,
                      clientEditingAllowed: e.target.checked,
                    },
                  })
                }
              />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <a href={privateClientUrl} target="_blank" rel="noreferrer">
              <Button type="button" variant="primary" size="sm">
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir Mi celebración
              </Button>
            </a>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void copyText('client-url', privateClientUrl)}
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedId === 'client-url' ? 'Enlace copiado' : 'Copiar acceso cliente'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => rotateToken('client')}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Revocar y regenerar token
            </Button>
          </div>
        </div>
      </div>

      {/* 3. ACCESOS DE OPERACIÓN AUTORIZADA (DJ Y PANTALLA GIGANTE) — SOLO CUANDO PLAY ESTÁ ACTIVO */}
      {playConfig.enabled && (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emeraldDeep" />
          <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-emeraldDeep">
            3. Accesos de Operación y Proyección (DJ / Presentador / Pantalla 16:9)
          </h4>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-stone-300 bg-[#141A18] p-5 text-ivory">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full bg-champagne/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-champagne">
                <KeyRound className="h-3 w-3" />
                Operador Autorizado · iPad / PC
              </span>
            </div>
            <h5 className="mt-2 font-serif text-xl font-semibold">Play Control (Cabina DJ)</h5>
            <p className="mt-1 break-all font-mono text-[11px] text-stone-400">{djControlUrl}</p>
            <p className="mt-2 text-xs text-stone-300">
              Permisos: iniciar/pausar juegos, abrir preguntas, activar Hora Loca, moderar fotos y ejecutar ceremonia de podio. Protegido por token revocable.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={djControlUrl} target="_blank" rel="noreferrer">
                <Button type="button" variant="champagne" size="sm">
                  <Radio className="h-3.5 w-3.5" />
                  Abrir Play Control
                </Button>
              </a>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-white/25 bg-transparent text-white hover:bg-white/10"
                onClick={() => void copyText('dj-url', djControlUrl)}
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedId === 'dj-url' ? 'Copiado' : 'Copiar'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-rose-400/40 bg-transparent text-rose-300 hover:bg-rose-500/15"
                onClick={() => rotateToken('dj')}
              >
                <Lock className="h-3.5 w-3.5" />
                Revocar acceso DJ
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-300 bg-[#141A18] p-5 text-ivory">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
              <Tv className="h-3 w-3" />
              Solo Lectura Escénica · 1920 × 1080
            </span>
            <h5 className="mt-2 font-serif text-xl font-semibold">Play TV (Pantalla Gigante)</h5>
            <p className="mt-1 break-all font-mono text-[11px] text-stone-400">{tvBroadcastUrl}</p>
            <p className="mt-2 text-xs text-stone-300">
              Permisos: proyección 16:9 vinculada al evento real. Nunca expone controles administrativos ni respuestas futuras antes de su revelación.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={tvBroadcastUrl} target="_blank" rel="noreferrer">
                <Button type="button" variant="champagne" size="sm">
                  <Tv className="h-3.5 w-3.5" />
                  Abrir Play TV 16:9
                </Button>
              </a>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-white/25 bg-transparent text-white hover:bg-white/10"
                onClick={() => void copyText('tv-url', tvBroadcastUrl)}
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedId === 'tv-url' ? 'Copiado' : 'Copiar'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-rose-400/40 bg-transparent text-rose-300 hover:bg-rose-500/15"
                onClick={() => rotateToken('tv')}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerar token TV
              </Button>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* 4. MATERIAL LISTO PARA ENTREGAR POR WHATSAPP (SECCIÓN 26) */}
      <div className={`grid gap-4 border-t border-champagne/30 pt-5 ${playConfig.enabled ? 'lg:grid-cols-2' : ''}`}>
        <div className="space-y-3 rounded-3xl border border-champagne/35 bg-ivory-soft p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-emeraldDeep" />
              <h5 className="font-serif text-lg font-bold text-emeraldDeep">
                Mensaje para entregar al Cliente
              </h5>
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => void copyText('wa-client', clientWhatsappMessage)}
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedId === 'wa-client' ? 'Mensaje copiado' : 'Copiar mensaje'}
            </Button>
          </div>
          <pre className="whitespace-pre-wrap rounded-2xl border border-champagne/30 bg-white p-3.5 font-sans text-xs leading-relaxed text-graphite">
            {clientWhatsappMessage}
          </pre>
        </div>

        {playConfig.enabled && (
        <div className="space-y-3 rounded-3xl border border-champagne/35 bg-ivory-soft p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-emeraldDeep" />
              <h5 className="font-serif text-lg font-bold text-emeraldDeep">
                Mensaje para entregar al DJ / Presentador
              </h5>
            </div>
            <Button
              type="button"
              variant="champagne"
              size="sm"
              onClick={() => void copyText('wa-dj', djWhatsappMessage)}
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedId === 'wa-dj' ? 'Mensaje copiado' : 'Copiar mensaje'}
            </Button>
          </div>
          <pre className="whitespace-pre-wrap rounded-2xl border border-champagne/30 bg-white p-3.5 font-sans text-xs leading-relaxed text-graphite">
            {djWhatsappMessage}
          </pre>
        </div>
        )}
      </div>

      {/* 5. SEPARACIÓN EXPLÍCITA DE DEMOSTRACIONES COMERCIALES */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-[11px] text-graphite-muted">
        <span>
          <strong>Nota de aislamiento:</strong> Todos los enlaces superiores operan sobre este evento real (
          <code className="font-mono">{safeSlug}</code>). La demostración comercial ficticia de ventas vive por separado en{' '}
          <code className="font-mono">/demo/play</code>.
        </span>
        <span className="font-mono"> Plantilla activa: {invitationConfig.stylePresetId || invitationConfig.templateId}</span>
      </div>
    </div>
  );
}

/**
 * ClientCelebrationPortalPage — Portal Privado del Cliente «Mi celebración» (Fase 7 — Secciones 20 y 21)
 * Ruta: /mi-celebracion/:eventSlug?k=<clientToken>
 * - Estética editorial cálida Quiet Luxury (nunca apariencia de oficina ni back-office global).
 * - Valida estrictamente que el token pertenezca a ESTE evento (aislamiento contra accesos cruzados).
 * - Muestra únicamente los módulos contratados en el evento.
 * - Reutiliza exactamente el mismo editor compartido `<PlayV2StudioPanel mode="client" />` con permisos limitados.
 */
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  Gamepad2,
  HeartHandshake,
  Lock,
  MailOpen,
  QrCode,
  Radio,
  Sparkles,
  Tv,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import { buildEventPlayAccessLinks } from '@/lib/publicLinks';
import { usePageSeo } from '@/lib/seo';
import type { InvitationConfig } from '@/types/template.types';
import { PlayV2StudioPanel } from '../components/PlayV2StudioPanel';
import { SignatureMonogramCrest } from '../components/SignaturePrimitives';
import {
  saveLocalManagedEvent,
  useLocalEventBySlugOrId,
} from '../localEventStore';
import {
  PREPARATION_STATUS_LABELS,
  validatePlayV2Configuration,
} from '../playV2Validator';
import { resolvePlayV2Theme } from '../themeAdapter';
import { createDefaultPlayV2Config } from '../types';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';

type ClientModuleTab =
  | 'mis_juegos'
  | 'mi_invitacion'
  | 'mis_invitados'
  | 'mis_recuerdos'
  | 'control_fiesta'
  | 'pantalla_gigante'
  | 'mis_qr';

export function ClientCelebrationPortalPage() {
  usePageSeo({ title: 'Mi celebración · Portal Privado Aurevia', noindex: true });
  const { eventSlug } = useParams<{ eventSlug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdminAuthorized } = useAuth();

  const localEvent = useLocalEventBySlugOrId(eventSlug);
  const tokenFromUrl = searchParams.get('k') ?? '';
  const [manualKeyInput, setManualKeyInput] = useState('');
  const [activeModule, setActiveModule] = useState<ClientModuleTab>('mis_juegos');
  const [draftConfig, setDraftConfig] = useState<InvitationConfig | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [playQrUrl, setPlayQrUrl] = useState('');
  const [invQrUrl, setInvQrUrl] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (localEvent) {
      setDraftConfig(localEvent.config);
      setIsDirty(false);
    }
  }, [localEvent?.id, localEvent?.updatedAtIso]);

  const effectiveConfig = draftConfig ?? localEvent?.config ?? null;
  const playConfig = useMemo(
    () =>
      effectiveConfig?.playV2 ??
      createDefaultPlayV2Config(
        effectiveConfig?.honorees || 'Anfitriones',
        effectiveConfig?.title || 'Mi celebración',
        { enabled: false },
      ),
    [effectiveConfig?.honorees, effectiveConfig?.playV2, effectiveConfig?.title],
  );

  const isPlayContracted = Boolean(
    playConfig.enabled && localEvent?.enabledModules.games !== false,
  );
  const isSocialContracted = Boolean(
    effectiveConfig?.social?.enabled && localEvent?.enabledModules.gallery !== false,
  );

  useEffect(() => {
    if (!localEvent) return;
    if (!isPlayContracted && (activeModule === 'mis_juegos' || activeModule === 'control_fiesta')) {
      setActiveModule(playConfig.standaloneMode ? 'mis_qr' : 'mi_invitacion');
    }
  }, [activeModule, isPlayContracted, localEvent, playConfig.standaloneMode]);

  const liveSession = usePlayV2LocalSession({
    slug: localEvent?.slug || eventSlug || 'evento',
    eventTitle: effectiveConfig?.title || 'Mi celebración',
    honorees: effectiveConfig?.honorees || 'Anfitriones',
    eventDateLabel: 'Celebración Aurevia',
    config: playConfig,
    pausedPolling: !isPlayContracted,
  });

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const safeSlug = localEvent?.slug || eventSlug || '';
  const accessLinks = useMemo(
    () =>
      buildEventPlayAccessLinks({
        slug: safeSlug,
        origin,
        isLocalEvent: true,
        standaloneMode: playConfig.standaloneMode,
        playEnabled: isPlayContracted,
        tokens: {
          clientToken: playConfig.accessControl?.clientToken,
          djToken: playConfig.accessControl?.djToken,
          tvToken: playConfig.accessControl?.tvToken,
        },
      }),
    [
      isPlayContracted,
      origin,
      playConfig.accessControl?.clientToken,
      playConfig.accessControl?.djToken,
      playConfig.accessControl?.tvToken,
      playConfig.standaloneMode,
      safeSlug,
    ],
  );

  const publicPlayUrl = accessLinks.publicPlayUrl ?? '';
  const publicInvUrl = accessLinks.publicInvitationUrl ?? '';
  const djUrl = accessLinks.djControlUrl ?? '';
  const tvUrl = accessLinks.tvBroadcastUrl ?? '';

  useEffect(() => {
    if (!safeSlug) return;
    if (isPlayContracted && publicPlayUrl) {
      void QRCode.toDataURL(publicPlayUrl, {
        width: 560,
        margin: 2,
        color: { dark: '#193B32', light: '#FAF8F3' },
      }).then(setPlayQrUrl);
    } else {
      setPlayQrUrl('');
    }
    if (!playConfig.standaloneMode && publicInvUrl) {
      void QRCode.toDataURL(publicInvUrl, {
        width: 560,
        margin: 2,
        color: { dark: '#193B32', light: '#FAF8F3' },
      }).then(setInvQrUrl);
    } else {
      setInvQrUrl('');
    }
  }, [isPlayContracted, playConfig.standaloneMode, publicInvUrl, publicPlayUrl, safeSlug]);

  if (!localEvent || !effectiveConfig) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3] px-6">
        <div className="max-w-md rounded-[30px] border border-[#B99A61]/40 bg-white p-8 text-center shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#B99A61]">
            Mi celebración · Aurevia
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#193B32]">
            Celebración no encontrada
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#202320]/70">
            Verifica que el enlace privado enviado por tu asesor de Aurevia esté completo.
          </p>
        </div>
      </div>
    );
  }

  // Validación estricta de permiso de ESTE evento (Secciones 27 y 28: sin accesos cruzados ni sesiones anónimas)
  const expectedToken = playConfig.accessControl?.clientToken;
  const isAuthorized = tokenFromUrl
    ? Boolean(expectedToken && tokenFromUrl === expectedToken)
    : isAdminAuthorized;

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3] px-6 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#B99A61]/40 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#193B32]/10 text-[#193B32]">
            <Lock className="h-5 w-5" />
          </div>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#B99A61]">
            Mi celebración · Acceso Privado
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#193B32]">
            Espacio exclusivo para anfitriones
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#202320]/75">
            Ingresa tu clave privada de anfitrión para consultar y personalizar únicamente los
            detalles autorizados de tu evento.
          </p>

          <div className="mt-6 space-y-3 text-left">
            <input
              type="password"
              value={manualKeyInput}
              onChange={(e) => setManualKeyInput(e.target.value)}
              placeholder="Clave privada del evento (ej. cl_...)"
              className="w-full rounded-2xl border border-[#B99A61]/45 bg-[#FAF8F3] px-4 py-3 text-sm outline-none focus:border-[#193B32]"
            />
            <Button
              type="button"
              variant="primary"
              className="w-full"
              onClick={() => {
                if (manualKeyInput.trim()) {
                  setSearchParams({ k: manualKeyInput.trim() });
                }
              }}
            >
              Ingresar a Mi celebración
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const theme = resolvePlayV2Theme(effectiveConfig, playConfig);
  const validation = validatePlayV2Configuration(playConfig, liveSession.state, localEvent.slug);
  const statusMeta = PREPARATION_STATUS_LABELS[validation.effectiveStatus];
  const mods = localEvent.enabledModules;
  const standalone = playConfig.standaloneMode;

  // Módulos disponibles exclusivamente según contratación autorizada por el administrador (Sección 5 y 20)
  const allPossibleTabs: Array<{
    id: ClientModuleTab;
    label: string;
    Icon: typeof Gamepad2;
    available: boolean;
  }> = [
    { id: 'mis_juegos', label: 'Mis juegos', Icon: Gamepad2, available: isPlayContracted },
    { id: 'mi_invitacion', label: 'Mi invitación', Icon: MailOpen, available: !standalone },
    {
      id: 'mis_invitados',
      label: 'Mis invitados',
      Icon: Users,
      available: !standalone && Boolean(mods.rsvp),
    },
    {
      id: 'mis_recuerdos',
      label: 'Aurevia Social',
      Icon: Camera,
      available: isSocialContracted,
    },
    {
      id: 'control_fiesta',
      label: 'Control de la fiesta',
      Icon: Radio,
      available: isPlayContracted,
    },
    {
      id: 'pantalla_gigante',
      label: 'Pantalla gigante',
      Icon: Tv,
      available: isPlayContracted && Boolean(mods.big_screen),
    },
    { id: 'mis_qr', label: 'Mis códigos QR', Icon: QrCode, available: true },
  ];
  const contractedTabs = allPossibleTabs.filter((m) => m.available);

  const handlePersistClientChanges = (
    nextInvConfig?: InvitationConfig,
    summary = 'Personalización guardada desde Mi celebración',
  ) => {
    const cfgToSave = nextInvConfig ?? effectiveConfig;
    const currentPlay = cfgToSave.playV2 ?? playConfig;
    const nextHistory = [
      {
        version: (currentPlay.accessControl?.versionHistory?.length ?? 0) + 1,
        savedAtIso: new Date().toISOString(),
        actor: 'client' as const,
        summary,
      },
      ...(currentPlay.accessControl?.versionHistory ?? []).slice(0, 14),
    ];

    const saved = saveLocalManagedEvent({
      ...localEvent,
      config: {
        ...cfgToSave,
        playV2: {
          ...currentPlay,
          accessControl: {
            clientToken: currentPlay.accessControl?.clientToken ?? expectedToken ?? '',
            djToken: currentPlay.accessControl?.djToken ?? '',
            tvToken: currentPlay.accessControl?.tvToken ?? '',
            clientEditingAllowed: currentPlay.accessControl?.clientEditingAllowed ?? true,
            lastApprovedAtIso: currentPlay.accessControl?.lastApprovedAtIso,
            versionHistory: nextHistory,
          },
        },
      },
    });
    setDraftConfig(saved.config);
    setIsDirty(false);
  };

  const copyUrl = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(id);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF8F3] text-[#202320]">
      {/* Cabecera editorial cálida Quiet Luxury (sin barra administrativa) */}
      <header className="border-b border-[#B99A61]/25 bg-gradient-to-b from-[#F4EFE4] to-[#FAF8F3] px-5 py-8 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="md" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.28em] text-[#B99A61]">
                    <HeartHandshake className="h-3.5 w-3.5" />
                    Mi celebración
                  </span>
                  <span className="rounded-full border border-[#B99A61]/40 bg-white px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#193B32]">
                    {statusMeta.label}
                  </span>
                  {isDirty && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                      Cambios sin guardar
                    </span>
                  )}
                </div>

                <h1 className="mt-1 font-serif text-3xl font-semibold text-[#193B32] sm:text-4xl">
                  {effectiveConfig.honorees || localEvent.title}
                </h1>
                <p className="mt-1 text-xs text-[#202320]/70">
                  {effectiveConfig.eventDate
                    ? new Date(effectiveConfig.eventDate).toLocaleDateString('es-CO', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })
                    : 'Fecha especial en preparación'}{' '}
                  · Identidad visual: <strong>{theme.presetName}</strong>
                </p>
              </div>
            </div>

            {/* Módulos contratados visibles */}
            <div className="rounded-2xl border border-[#B99A61]/30 bg-white/80 px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B99A61]">
                 Experiencias incluidas en tu plan
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {contractedTabs.map((m) => (
                  <span
                    key={m.id}
                    className="rounded-full bg-[#EDE5D8]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#193B32]"
                  >
                    {m.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Navegación serena entre módulos contratados */}
          <nav className="play-no-scrollbar mt-7 flex gap-2 overflow-x-auto pb-1">
            {contractedTabs.map(({ id, label, Icon }) => {
              const active = activeModule === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveModule(id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#193B32] text-[#FAF8F3] shadow-sm'
                      : 'border border-[#B99A61]/35 bg-white text-[#193B32] hover:bg-[#EDE5D8]/60'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Contenido del módulo seleccionado */}
      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {/* 1. MIS JUEGOS — REUTILIZA EXACTAMENTE EL MISMO EDITOR CON MODO CLIENTE */}
        {activeModule === 'mis_juegos' && (
          <PlayV2StudioPanel
            config={effectiveConfig}
            onChange={(next) => {
              setDraftConfig(next);
              setIsDirty(true);
            }}
            mode="client"
            slug={localEvent.slug}
            isLocalEvent={true}
            enabledModules={localEvent.enabledModules}
            isDirty={isDirty}
            onSaveDraft={(cfg, summary) => handlePersistClientChanges(cfg, summary)}
          />
        )}

        {/* 2. MI INVITACIÓN */}
        {activeModule === 'mi_invitacion' && !standalone && (
          <div className="grid gap-6 rounded-[30px] border border-[#B99A61]/35 bg-white p-6 sm:p-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#B99A61]">
                Mi Invitación Digital
              </span>
              <h2 className="font-serif text-3xl font-semibold text-[#193B32]">
                {effectiveConfig.title}
              </h2>
              <p className="text-xs leading-relaxed text-[#202320]/75">
                Tu invitación incluye el acceso integrado a tus juegos, confirmación de asistencia y
                estética <strong>{theme.presetName}</strong>.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <a href={publicInvUrl} target="_blank" rel="noreferrer">
                  <Button type="button" variant="primary" size="sm">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir mi invitación
                  </Button>
                </a>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void copyUrl('inv', publicInvUrl)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedKey === 'inv' ? 'Enlace copiado' : 'Copiar enlace para invitados'}
                </Button>
              </div>
            </div>
            <div className="flex justify-center rounded-3xl bg-[#F4EFE4] p-5 lg:col-span-7">
              <iframe
                title="Vista previa Mi invitación"
                src={publicInvUrl}
                className="h-[620px] w-[360px] rounded-[26px] border-4 border-[#202320] bg-white shadow-xl"
              />
            </div>
          </div>
        )}

        {/* 3. MIS INVITADOS */}
        {activeModule === 'mis_invitados' && !standalone && (
          <div className="rounded-[30px] border border-[#B99A61]/35 bg-white p-6 sm:p-8">
            <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#B99A61]">
              Confirmaciones y Mesas
            </span>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
              Recepción de tus invitados
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#202320]/75">
              Cada invitado que ingrese desde su invitación digital o escanee el código QR conservará
              automáticamente su nombre y mesa durante los cuatro desafíos de la noche.
            </p>
            <div className="mt-5 rounded-2xl bg-[#FAF8F3] p-4 text-xs">
              Participantes acreditados actualmente en Aurevia Play:{' '}
              <strong className="text-[#193B32]">{liveSession.leaderboard.length}</strong>
            </div>
          </div>
        )}

        {/* 4. AUREVIA SOCIAL DEL CLIENTE */}
        {activeModule === 'mis_recuerdos' && isSocialContracted && (
          <div className="rounded-[30px] border border-[#B99A61]/35 bg-white p-6 sm:p-8">
            <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#B99A61]">
              Aurevia Social · Red Privada del Evento
            </span>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
              Una celebración. Cientos de historias.
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#202320]/75">
              Consulta el muro social privado, la gran galería de tus invitados, las reacciones, los comentarios y el libro de dedicatorias de tu evento.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={`${origin}/social/${localEvent.slug}`} target="_blank" rel="noreferrer">
                <Button type="button" variant="primary" size="sm">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir Aurevia Social
                </Button>
              </a>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void copyUrl('soc', `${origin}/social/${localEvent.slug}`)}
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedKey === 'soc' ? 'Copiado' : 'Copiar enlace para invitados'}
              </Button>
            </div>
          </div>
        )}

        {/* 5. CONTROL DE LA FIESTA */}
        {activeModule === 'control_fiesta' && (
          <div className="rounded-[30px] border border-[#B99A61]/35 bg-white p-6 sm:p-8">
            <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#B99A61]">
              Coordinación con tu DJ o Presentador
            </span>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
              Control de la fiesta en vivo
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#202320]/75">
              Comparte este enlace autorizado únicamente con tu DJ, maestro de ceremonias o
              coordinador para iniciar los juegos, encender la Hora Loca y presentar el podio desde un
              iPad o computador.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={djUrl} target="_blank" rel="noreferrer">
                <Button type="button" variant="primary" size="sm">
                  <Radio className="h-3.5 w-3.5" />
                  Abrir Play Control
                </Button>
              </a>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void copyUrl('dj', djUrl)}
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedKey === 'dj' ? 'Copiado' : 'Copiar enlace para mi DJ'}
              </Button>
            </div>
          </div>
        )}

        {/* 6. PANTALLA GIGANTE */}
        {activeModule === 'pantalla_gigante' && (
          <div className="rounded-[30px] border border-[#B99A61]/35 bg-white p-6 sm:p-8">
            <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#B99A61]">
              Proyección 16:9 en el Salón
            </span>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
              Pantalla gigante de tu celebración
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#202320]/75">
              Conecta un computador o televisor 16:9 a este enlace de lectura segura para proyectar el
              código QR de bienvenida, las preguntas en vivo, la clasificación y la ceremonia final.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={tvUrl} target="_blank" rel="noreferrer">
                <Button type="button" variant="champagne" size="sm">
                  <Tv className="h-3.5 w-3.5" />
                  Abrir Pantalla Gigante 16:9
                </Button>
              </a>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void copyUrl('tv', tvUrl)}
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedKey === 'tv' ? 'Copiado' : 'Copiar enlace de TV'}
              </Button>
            </div>
          </div>
        )}

        {/* 7. MIS CÓDIGOS QR */}
        {activeModule === 'mis_qr' && (
          <div className={`grid gap-6 ${isPlayContracted && !standalone ? 'md:grid-cols-2' : ''}`}>
            {isPlayContracted && publicPlayUrl && (
              <div className="flex flex-col items-center rounded-[30px] border border-[#B99A61]/35 bg-white p-7 text-center">
                <Sparkles className="h-5 w-5 text-[#B99A61]" />
                <h3 className="mt-2 font-serif text-2xl font-semibold text-[#193B32]">
                  QR de Aurevia Play (Para mesas y recepción)
                </h3>
                <p className="mt-1 text-xs text-[#202320]/70">
                  Tus invitados escanearán este código para entrar directamente a los cuatro juegos.
                </p>
                {playQrUrl && (
                  <img
                    src={playQrUrl}
                    alt="QR Aurevia Play"
                    className="my-5 h-52 w-52 rounded-2xl border border-[#B99A61]/40 p-2"
                  />
                )}
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const a = document.createElement('a');
                      a.href = playQrUrl;
                      a.download = `qr-juegos-${localEvent.slug}.png`;
                      a.click();
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Descargar QR en alta calidad
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void copyUrl('qr-play', publicPlayUrl)}
                  >
                    {copiedKey === 'qr-play' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === 'qr-play' ? 'Copiado' : 'Copiar enlace'}
                  </Button>
                </div>
              </div>
            )}

            {!standalone && invQrUrl && (
              <div className="flex flex-col items-center rounded-[30px] border border-[#B99A61]/35 bg-white p-7 text-center">
                <MailOpen className="h-5 w-5 text-[#B99A61]" />
                <h3 className="mt-2 font-serif text-2xl font-semibold text-[#193B32]">
                  QR de Mi Invitación Digital
                </h3>
                <p className="mt-1 text-xs text-[#202320]/70">
                  Ideal para tarjetas físicas o recordatorios previos a la fecha del evento.
                </p>
                <img
                  src={invQrUrl}
                  alt="QR Invitación"
                  className="my-5 h-52 w-52 rounded-2xl border border-[#B99A61]/40 p-2"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const a = document.createElement('a');
                    a.href = invQrUrl;
                    a.download = `qr-invitacion-${localEvent.slug}.png`;
                    a.click();
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar QR de Invitación
                </Button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

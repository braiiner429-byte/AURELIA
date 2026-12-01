import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Crown,
  Eye,
  Gamepad2,
  LayoutDashboard,
  Lock,
  Palette,
  QrCode,
  Save,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { UNIVERSAL_STYLE_PRESETS, type StylePresetId } from '@/lib/stylePresets';
import type { EnabledModules } from '@/types/event.types';
import type { InvitationConfig } from '@/types/template.types';
import { generateSecureAccessToken } from '../localEventStore';
import {
  PREPARATION_STATUS_LABELS,
  validatePlayV2Configuration,
  type PlayEditorSectionId,
  type PlayGameEditorFocus,
} from '../playV2Validator';
import { resolvePlayV2Theme } from '../themeAdapter';
import {
  createDefaultPlayV2Config,
  PLAY_V2_GAME_META,
  type PlayV2Config,
} from '../types';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';
import { PlayEditorBankAndImport } from './editor/PlayEditorBankAndImport';
import {
  PlayEditorDeliveryCenter,
  PlayEditorScheduleSection,
} from './editor/PlayEditorDeliveryAndSchedule';
import { PlayEditorGamesHubAndEditors } from './editor/PlayEditorGamesHubAndEditors';
import { SignatureMonogramCrest } from './SignaturePrimitives';

const SPANISH_CATEGORY_NAMES: Record<CelebrationCategoryId, string> = {
  wedding: 'Bodas',
  quinceanera: 'XV Años',
  birthday: 'Cumpleaños',
  baby_shower: 'Baby Shower',
  graduation: 'Graduaciones',
  corporate: 'Corporativos',
};

function mapInvitationToBankCategory(config: InvitationConfig): CelebrationCategoryId {
  const cat = config.templateCategory ?? config.eventType;
  if (cat === 'wedding') return 'wedding';
  if (cat === 'quinceanera') return 'quinceanera';
  if (cat === 'baby_shower') return 'baby_shower';
  if (cat === 'graduation') return 'graduation';
  if (cat === 'corporate') return 'corporate';
  return 'birthday';
}

export interface PlayV2StudioPanelProps {
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
  mode?: 'studio' | 'client';
  slug?: string;
  isLocalEvent?: boolean;
  enabledModules?: EnabledModules;
  isDirty?: boolean;
  isSavingDraft?: boolean;
  externalCompetitiveLock?: boolean;
  externalLockReason?: string | null;
  onSaveDraft?: (nextConfig?: InvitationConfig, summary?: string) => void | Promise<void>;
  initialSection?: PlayEditorSectionId;
}

export function PlayV2StudioPanel({
  config,
  onChange,
  mode = 'studio',
  slug = 'valeria-alejandro',
  isLocalEvent = false,
  enabledModules,
  isDirty = false,
  isSavingDraft = false,
  externalCompetitiveLock = false,
  externalLockReason = null,
  onSaveDraft,
  initialSection = 'general',
}: PlayV2StudioPanelProps) {
  const isClient = mode === 'client';

  const playConfig: PlayV2Config = useMemo(() => {
    const base =
      config.playV2 ??
      createDefaultPlayV2Config(
        config.honorees || 'Nuestros Protagonistas',
        config.title || 'Nuestra Celebración',
        { enabled: false },
      );
    if (!base.accessControl) {
      return {
        ...base,
        accessControl: {
          clientToken: generateSecureAccessToken('cl'),
          djToken: generateSecureAccessToken('dj'),
          tvToken: generateSecureAccessToken('tv'),
          clientEditingAllowed: true,
          versionHistory: [],
        },
      };
    }
    return base;
  }, [config.honorees, config.playV2, config.title]);

  const resolvedTheme = useMemo(
    () => resolvePlayV2Theme(config, playConfig),
    [config, playConfig],
  );

  // Sesión en vivo real del evento (pausada sin temporizadores ni polling cuando Play está deshabilitado)
  const liveSession = usePlayV2LocalSession({
    slug,
    eventTitle: config.title || 'Celebración Aurevia',
    honorees: config.honorees || 'Anfitriones',
    eventDateLabel: config.eventDate
      ? new Date(config.eventDate).toLocaleDateString('es-CO', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : 'Noche de Celebración',
    config: playConfig,
    pausedPolling: !playConfig.enabled,
  });

  const validation = useMemo(
    () =>
      validatePlayV2Configuration(
        playConfig,
        playConfig.enabled ? liveSession.state : null,
        slug,
      ),
    [liveSession.state, playConfig, slug],
  );

  const hasActiveLiveGame =
    playConfig.enabled &&
    (liveSession.state.status === 'running' || liveSession.state.status === 'paused');

  const isCompetitiveLocked =
    Boolean(externalCompetitiveLock) ||
    (playConfig.enabled && validation.effectiveStatus === 'in_celebration') ||
    (isClient && playConfig.accessControl?.clientEditingAllowed === false);

  const normalizedInitialSection: PlayEditorSectionId =
    initialSection === 'overview' ? 'general' : initialSection;

  const [section, setSection] = useState<PlayEditorSectionId>(normalizedInitialSection);
  const [confirmDisableActiveOpen, setConfirmDisableActiveOpen] = useState(false);
  const [gameFocus, setGameFocus] = useState<PlayGameEditorFocus>('hub');
  const [selectedItemIdx, setSelectedItemIdx] = useState<number | undefined>(undefined);
  const [bankKind, setBankKind] = useState<'trivia' | 'dilemma'>('trivia');
  const [bankSubView, setBankSubView] = useState<'bank' | 'import'>('bank');
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'ipad'>('mobile');
  const [statusFeedback, setStatusFeedback] = useState<{
    tone: 'ok' | 'warn';
    text: string;
  } | null>(null);

  // Advertencia antes de cerrar pestaña si existen modificaciones sin guardar (Sección 16)
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const updatePlayConfig = (patch: Partial<PlayV2Config>, competitiveChange = true) => {
    let nextStatus = patch.preparationStatus ?? playConfig.preparationStatus;
    // Sección 21: Una vez aprobada ("ready"), cualquier modificación competitiva del cliente requiere nueva revisión
    if (
      isClient &&
      competitiveChange &&
      playConfig.preparationStatus === 'ready' &&
      !patch.preparationStatus
    ) {
      nextStatus = 'pending_review';
    }
    const nextPlay: PlayV2Config = {
      ...playConfig,
      ...patch,
      preparationStatus: nextStatus,
    };
    onChange({
      ...config,
      playV2: nextPlay,
    });
  };

  const handleConfirmPreparation = async () => {
    if (isCompetitiveLocked) return;
    if (!validation.canMarkReady) {
      setStatusFeedback({
        tone: 'warn',
        text:
          validation.issues[0]?.message ??
          'Revisa los elementos pendientes antes de confirmar la preparación.',
      });
      return;
    }
    const nextHistory = [
      {
        version: (playConfig.accessControl?.versionHistory?.length ?? 0) + 1,
        savedAtIso: new Date().toISOString(),
        actor: isClient ? ('client' as const) : ('studio' as const),
        summary: isClient
          ? 'Juegos completados por el cliente para revisión.'
          : 'Configuración revisada y aprobada en Aurevia Studio.',
      },
      ...(playConfig.accessControl?.versionHistory ?? []).slice(0, 14),
    ];

    const targetStatus = isClient ? 'pending_review' : 'ready';
    const nextConfig: InvitationConfig = {
      ...config,
      playV2: {
        ...playConfig,
        preparationStatus: targetStatus,
        accessControl: {
          clientToken: playConfig.accessControl?.clientToken ?? generateSecureAccessToken('cl'),
          djToken: playConfig.accessControl?.djToken ?? generateSecureAccessToken('dj'),
          tvToken: playConfig.accessControl?.tvToken ?? generateSecureAccessToken('tv'),
          clientEditingAllowed: playConfig.accessControl?.clientEditingAllowed ?? true,
          lastApprovedAtIso: !isClient
            ? new Date().toISOString()
            : playConfig.accessControl?.lastApprovedAtIso,
          versionHistory: nextHistory,
        },
      },
    };
    onChange(nextConfig);
    try {
      if (onSaveDraft) {
        await onSaveDraft(
          nextConfig,
          isClient ? 'Enviado para revisión de Aurevia' : 'Preparación confirmada en Studio',
        );
      }
      setStatusFeedback({
        tone: 'ok',
        text: isClient
          ? '¡Tus juegos han sido guardados! El equipo de Aurevia revisará y dejará todo listo para tu celebración.'
          : 'Preparación confirmada. El evento se encuentra verificado y listo para celebrar.',
      });
    } catch (err) {
      setStatusFeedback({
        tone: 'warn',
        text: err instanceof Error ? err.message : 'No fue posible guardar los cambios.',
      });
    }
  };

  const handleToggleMasterEnabled = (nextEnabled: boolean) => {
    if (isClient) return;
    if (!nextEnabled && hasActiveLiveGame) {
      setConfirmDisableActiveOpen(true);
      return;
    }
    setConfirmDisableActiveOpen(false);
    updatePlayConfig({ enabled: nextEnabled }, false);
    if (!nextEnabled && section !== 'delivery') {
      setSection('general');
    }
  };

  const handleConfirmCloseAndDisable = () => {
    liveSession.closeSessionSafely();
    setConfirmDisableActiveOpen(false);
    updatePlayConfig({ enabled: false }, false);
    setSection('general');
    setStatusFeedback({
      tone: 'ok',
      text: 'La sesión activa fue cerrada de forma segura y Aurevia Play quedó desactivado conservando tu borrador.',
    });
  };

  const navItems = useMemo(() => {
    if (isClient) {
      return [
        { id: 'general' as const, label: 'Estado de mis juegos', Icon: LayoutDashboard },
        { id: 'games' as const, label: 'Personalizar juegos', Icon: Gamepad2 },
        { id: 'bank' as const, label: 'Banco de preguntas', Icon: BookOpen },
        { id: 'preview' as const, label: 'Vista previa', Icon: Eye },
      ];
    }
    if (!playConfig.enabled) {
      const disabledNav: Array<{ id: PlayEditorSectionId; label: string; Icon: typeof Settings2 }> = [
        { id: 'general', label: '1. Configuración general', Icon: Settings2 },
      ];
      if (section === 'delivery') {
        disabledNav.push({ id: 'delivery', label: '7. Accesos del evento', Icon: QrCode });
      }
      return disabledNav;
    }
    return [
      { id: 'general' as const, label: '1. Configuración general', Icon: Settings2 },
      { id: 'games' as const, label: '2. Editor de preguntas y juegos', Icon: Gamepad2 },
      { id: 'bank' as const, label: '3. Banco de preguntas', Icon: BookOpen },
      { id: 'schedule' as const, label: '4. Horarios y desbloqueos', Icon: CalendarClock },
      { id: 'prizes' as const, label: '5. Premios y podio', Icon: Crown },
      { id: 'preview' as const, label: '6. Vista previa', Icon: Eye },
      { id: 'delivery' as const, label: '7. Accesos del evento', Icon: QrCode },
    ];
  }, [isClient, playConfig.enabled, section]);

  const statusMeta = PREPARATION_STATUS_LABELS[validation.effectiveStatus];
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const djToken = playConfig.accessControl?.djToken || 'dj-aurevia-local';

  return (
    <div className="space-y-5">
      {/* ── CABECERA EJECUTIVA DE PREPARACIÓN Y ACCIONES PRINCIPALES ── */}
      <div
        className="relative overflow-hidden rounded-3xl p-5 sm:p-6"
        style={{
          background: isClient
            ? 'linear-gradient(145deg, #FAF8F3 0%, #F2ECE1 100%)'
            : `linear-gradient(145deg, ${resolvedTheme.stageBg}, ${resolvedTheme.stageSecondaryBg})`,
          color: isClient ? '#193B32' : resolvedTheme.stageText,
          border: `1.5px solid ${resolvedTheme.accentColor}`,
        }}
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <SignatureMonogramCrest
              monogram={resolvedTheme.monogram}
              theme={resolvedTheme}
              size="sm"
              onStage={!isClient}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="text-[10px] font-bold uppercase tracking-[0.26em]"
                  style={{ color: resolvedTheme.accentColor }}
                >
                  {isClient ? 'Mis Juegos · Personalización Privada' : 'Aurevia Play · Módulo Oficial'}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    !playConfig.enabled
                      ? 'bg-white/15 text-white/85'
                      : isClient
                        ? 'bg-[#193B32] text-[#FAF8F3]'
                        : 'bg-emerald-500/20 text-emerald-400'
                  }`}
                >
                  {playConfig.enabled
                    ? `${statusMeta.label} · ${validation.progressPercent}%`
                    : 'Módulo opcional · Desactivado'}
                </span>
              </div>
              <h2
                className="mt-1 text-2xl font-semibold sm:text-3xl"
                style={{ fontFamily: resolvedTheme.fontEditorial }}
              >
                {config.honorees || config.title || 'Celebración Aurevia'}
              </h2>
              <p className="text-xs opacity-80">
                Plantilla activa: <strong>{resolvedTheme.presetName}</strong> ·{' '}
                {!playConfig.enabled
                  ? 'Sin juegos en la invitación'
                  : playConfig.standaloneMode
                    ? 'Modalidad Independiente'
                    : 'Integrado con invitación'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSaveDraft && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={(isClient && isCompetitiveLocked) || isSavingDraft}
                isLoading={isSavingDraft}
                className={
                  isClient
                    ? ''
                    : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                }
                onClick={async () => {
                  try {
                    await onSaveDraft(config, 'Borrador guardado manualmente');
                    setStatusFeedback({
                      tone: 'ok',
                      text: 'Borrador guardado de forma segura.',
                    });
                  } catch (err) {
                    setStatusFeedback({
                      tone: 'warn',
                      text: err instanceof Error ? err.message : 'No fue posible guardar el borrador.',
                    });
                  }
                }}
              >
                <Save className="h-3.5 w-3.5" />
                Guardar borrador
              </Button>
            )}

            {playConfig.enabled && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={
                    isClient
                      ? ''
                      : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                  }
                  onClick={() => setSection('preview')}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Vista previa
                </Button>

                <Button
                  type="button"
                  variant="champagne"
                  size="sm"
                  disabled={isCompetitiveLocked}
                  onClick={handleConfirmPreparation}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {isClient
                    ? 'Enviar para revisión'
                    : playConfig.preparationStatus === 'pending_review'
                      ? 'Aprobar cambios del cliente'
                      : 'Confirmar preparación'}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Barra real de progreso únicamente cuando Aurevia Play está habilitado */}
        {playConfig.enabled && (
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-black/15">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${validation.progressPercent}%`,
                backgroundColor: resolvedTheme.accentColor,
              }}
            />
          </div>
        )}
      </div>

      {/* Confirmación de seguridad si existe una sesión activa al intentar desactivar Aurevia Play (Sección 5) */}
      {confirmDisableActiveOpen && (
        <div className="rounded-3xl border-2 border-rose-300 bg-rose-50 p-5 text-rose-950 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-800">
            Confirmación de cierre seguro requerida
          </p>
          <p className="mt-1.5 text-xs leading-relaxed">
            Actualmente existe una sesión activa de Aurevia Play en curso para este evento. No se
            permite desactivar el módulo sin cerrar antes de forma segura la sesión activa. Tus
            preguntas, dilemas, misiones y premios guardados en borrador se conservarán intactos.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmDisableActiveOpen(false)}
            >
              Cancelar (mantener partida activa)
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleConfirmCloseAndDisable}
            >
              Cerrar sesión activa y desactivar Aurevia Play
            </Button>
          </div>
        </div>
      )}

      {/* Aviso de bloqueo competitivo durante partida en vivo (Sección 16 y 28) */}
      {isCompetitiveLocked && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          <Lock className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            {externalLockReason
              ? externalLockReason
              : validation.effectiveStatus === 'in_celebration'
                ? 'La celebración se encuentra activa en vivo: las preguntas, respuestas oficiales, tiempos competitivos y puntuaciones están congelados para proteger la equidad de la partida.'
                : 'La edición por parte del cliente se encuentra cerrada por el organizador.'}
          </span>
        </div>
      )}

      {statusFeedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            statusFeedback.tone === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          {statusFeedback.text}
        </div>
      )}

      {/* ── DISPOSICIÓN CON NAVEGACIÓN LATERAL EN ESCRITORIO Y ADAPTABLE EN MÓVIL/IPAD ── */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Navegación lateral interna (Sección 4) */}
        <aside className="min-w-0 lg:col-span-3">
          <nav className="play-no-scrollbar flex gap-1.5 overflow-x-auto rounded-3xl border border-champagne/35 bg-ivory-soft p-2 lg:flex-col">
            {navItems.map(({ id, label, Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSection(id);
                    if (id === 'prizes') {
                      setGameFocus('podium');
                    } else if (id === 'games' && gameFocus === 'podium') {
                      setGameFocus('hub');
                    }
                  }}
                  className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    active
                      ? 'bg-emeraldDeep text-ivory shadow-sm'
                      : 'text-graphite hover:bg-white hover:text-emeraldDeep'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap lg:whitespace-normal">{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Área central de edición */}
        <div className="min-w-0 lg:col-span-9">
          {/* ═════════════════════════════════════════════════════════════════
           * 1. CONFIGURACIÓN GENERAL Y ESTADO DE PREPARACIÓN (SECCIÓN 5 Y 6)
           * ═════════════════════════════════════════════════════════════════ */}
          {(section === 'general' || section === 'overview') && (
            <div className="space-y-5">
              {/* Interruptor maestro exclusivo de Aurevia Studio (Sección 5) */}
              {!isClient && (
                <div className="rounded-3xl border border-champagne/40 bg-white p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                        Control Comercial Exclusivo · Administrador Aurevia
                      </p>
                      <h3 className="mt-1 font-serif text-2xl font-semibold text-emeraldDeep">
                        Habilitar Aurevia Play en este evento
                      </h3>
                      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-graphite-muted">
                        {playConfig.enabled
                          ? 'Aurevia Play está incluido en esta celebración. La invitación mostrará la sección interactiva oficial y se habilitarán las consolas del evento.'
                          : 'Actualmente desactivado. Esta invitación funciona de forma limpia sin sección de juegos, sin botones en navegación inferior, sin enlaces públicos de Play y sin temporizadores activos.'}
                      </p>
                    </div>

                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-3 rounded-2xl border border-champagne/45 bg-ivory-soft px-4 py-3 text-xs font-bold text-emeraldDeep shadow-sm">
                      <span>{playConfig.enabled ? 'Activado' : 'Desactivado'}</span>
                      <input
                        type="checkbox"
                        checked={playConfig.enabled}
                        onChange={(e) => handleToggleMasterEnabled(e.target.checked)}
                        className="h-4 w-4 accent-emeraldDeep"
                      />
                    </label>
                  </div>

                  {!playConfig.enabled && config.playV2 && (
                    <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>
                        Borrador conservado de forma segura ({playConfig.trivia.questions.length}{' '}
                        preguntas, {playConfig.dilemma.items.length} dilemas, 4 misiones y{' '}
                        {playConfig.podiumPrizesCount} premios). Si vuelves a activar Aurevia Play
                        no perderás ningún texto configurado.
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Opciones avanzadas y lista de verificación únicamente cuando Aurevia Play está activo */}
              {playConfig.enabled && (
                <>
                  {/* Tarjetas de metadatos reales */}
                  <div className="grid gap-3 rounded-3xl border border-champagne/35 bg-white p-5 sm:grid-cols-2 xl:grid-cols-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                        Celebración y Plantilla
                      </p>
                      <p className="mt-1 font-serif text-lg font-semibold text-emeraldDeep">
                        {resolvedTheme.presetName}
                      </p>
                      <p className="text-[11px] text-graphite-muted">
                        Celebración: {SPANISH_CATEGORY_NAMES[mapInvitationToBankCategory(config)]}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                        Fecha y Hora Inicio
                      </p>
                      <p className="mt-1 font-serif text-lg font-semibold text-emeraldDeep">
                        {config.eventDate
                          ? new Date(config.eventDate).toLocaleDateString('es-CO', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : 'Por definir'}
                      </p>
                      <p className="text-[11px] text-graphite-muted">
                        Play:{' '}
                        {playConfig.scheduledStartIso
                          ? new Date(playConfig.scheduledStartIso).toLocaleTimeString('es-CO', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Activación manual'}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                        Identidad Visual
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {[
                          resolvedTheme.primaryColor,
                          resolvedTheme.accentColor,
                          resolvedTheme.backgroundColor,
                        ].map((col, idx) => (
                          <span
                            key={idx}
                            className="h-5 w-5 rounded-full border border-stone-300"
                            style={{ backgroundColor: col }}
                          />
                        ))}
                        <span className="ml-1 text-xs font-medium text-emeraldDeep">
                          {playConfig.visualOverride?.useInvitationTheme !== false
                            ? 'Heredada'
                            : 'Personalizada'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                        Estado Aurevia Play
                      </p>
                      <p className="mt-1 font-serif text-lg font-semibold text-emeraldDeep">
                        {statusMeta.label}
                      </p>
                      <p className="text-[11px] text-graphite-muted">
                        {validation.criticalErrorsCount === 0
                          ? 'Sin bloqueos críticos'
                          : `${validation.criticalErrorsCount} pendiente(s)`}
                      </p>
                    </div>
                  </div>

                  {/* Parámetros generales en Studio */}
                  {!isClient && (
                    <div className="space-y-4 rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6">
                      <h4 className="font-serif text-xl font-semibold text-emeraldDeep">
                        Modalidad e identidad visual
                      </h4>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex items-center justify-between rounded-2xl border border-champagne/35 bg-ivory-soft px-4 py-3.5 text-xs font-semibold text-emeraldDeep">
                          <span>Modalidad independiente (sin invitación digital)</span>
                          <input
                            type="checkbox"
                            checked={playConfig.standaloneMode}
                            onChange={(e) =>
                              updatePlayConfig({ standaloneMode: e.target.checked }, false)
                            }
                          />
                        </label>

                        <label className="flex items-center justify-between rounded-2xl border border-champagne/35 bg-ivory-soft px-4 py-3.5 text-xs font-semibold text-emeraldDeep">
                          <span>Heredar identidad visual de la invitación</span>
                          <input
                            type="checkbox"
                            checked={playConfig.visualOverride?.useInvitationTheme !== false}
                            onChange={(e) =>
                              updatePlayConfig(
                                {
                                  visualOverride: {
                                    ...playConfig.visualOverride,
                                    useInvitationTheme: e.target.checked,
                                  },
                                },
                                false,
                              )
                            }
                          />
                        </label>

                        <label className="flex items-center justify-between rounded-2xl border border-champagne/35 bg-ivory-soft px-4 py-3.5 text-xs font-semibold text-emeraldDeep">
                          <span>¿El evento incluye Hora Loca?</span>
                          <input
                            type="checkbox"
                            checked={playConfig.fourMoments.hasHoraLoca}
                            onChange={(e) =>
                              updatePlayConfig({
                                fourMoments: {
                                  ...playConfig.fourMoments,
                                  hasHoraLoca: e.target.checked,
                                },
                              })
                            }
                          />
                        </label>

                        <label className="flex items-center justify-between rounded-2xl border border-champagne/35 bg-ivory-soft px-4 py-3.5 text-xs font-semibold text-emeraldDeep">
                          <span>Efectos de sonido y animaciones editoriales</span>
                          <input
                            type="checkbox"
                            checked={
                              playConfig.soundEffectsEnabled &&
                              playConfig.animationsEnabled !== false
                            }
                            onChange={(e) =>
                              updatePlayConfig(
                                {
                                  soundEffectsEnabled: e.target.checked,
                                  animationsEnabled: e.target.checked,
                                },
                                false,
                              )
                            }
                          />
                        </label>
                      </div>

                      {playConfig.visualOverride?.useInvitationTheme === false && (
                        <div className="space-y-4 rounded-2xl border border-champagne bg-ivory-soft p-4">
                          <div className="flex items-center gap-2 text-xs font-bold text-emeraldDeep">
                            <Palette className="h-4 w-4 text-champagne-dark" />
                            <span>Personalización visual exclusiva para Aurevia Play</span>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-3">
                            <div>
                              <label className="block text-[10px] font-bold uppercase text-graphite-muted">
                                Estilo base Signature
                              </label>
                              <select
                                value={
                                  playConfig.visualOverride?.stylePresetId ??
                                  config.stylePresetId ??
                                  'romantic_ivory'
                                }
                                onChange={(e) => {
                                  const pId = e.target.value as StylePresetId;
                                  const pr = UNIVERSAL_STYLE_PRESETS[pId];
                                  updatePlayConfig(
                                    {
                                      visualOverride: {
                                        useInvitationTheme: false,
                                        stylePresetId: pId,
                                        primaryColor: pr?.theme.primaryColor,
                                        accentColor: pr?.theme.accentColor,
                                        backgroundColor: pr?.theme.backgroundColor,
                                        surfaceColor: pr?.theme.surfaceColor,
                                        textColor: pr?.theme.textColor,
                                        monogram:
                                          playConfig.visualOverride?.monogram ?? config.monogram,
                                      },
                                    },
                                    false,
                                  );
                                }}
                                className="mt-1 w-full rounded-xl border border-champagne/40 bg-white px-3 py-2 text-xs"
                              >
                                {Object.values(UNIVERSAL_STYLE_PRESETS).map((preset) => (
                                  <option key={preset.id} value={preset.id}>
                                    {preset.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <Input
                              label="Monograma exclusivo"
                              value={playConfig.visualOverride?.monogram ?? config.monogram ?? ''}
                              onChange={(e) =>
                                updatePlayConfig(
                                  {
                                    visualOverride: {
                                      ...playConfig.visualOverride,
                                      useInvitationTheme: false,
                                      monogram: e.target.value,
                                    },
                                  },
                                  false,
                                )
                              }
                            />

                            <div>
                              <label className="block text-[10px] font-bold uppercase text-graphite-muted">
                                Color acento
                              </label>
                              <input
                                type="color"
                                value={
                                  playConfig.visualOverride?.accentColor ??
                                  resolvedTheme.accentColor
                                }
                                onChange={(e) =>
                                  updatePlayConfig(
                                    {
                                      visualOverride: {
                                        ...playConfig.visualOverride,
                                        useInvitationTheme: false,
                                        accentColor: e.target.value,
                                      },
                                    },
                                    false,
                                  )
                                }
                                className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-champagne/40 bg-white p-1"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Lista interactiva de preparación de 7 puntos */}
                  <div className="rounded-3xl border border-champagne/35 bg-white p-5">
                    <h3 className="font-serif text-xl font-semibold text-emeraldDeep">
                      Lista de verificación real ({validation.progressPercent}%)
                    </h3>
                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                      {validation.checklist
                        .filter((item) =>
                          isClient ? item.id !== 'chk-schedule' && item.id !== 'chk-access' : true,
                        )
                        .map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSection(item.targetSection);
                              if (item.targetGame) setGameFocus(item.targetGame);
                            }}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-champagne/25 bg-ivory-soft/60 p-3.5 text-left transition hover:border-emeraldDeep"
                          >
                            <div className="flex items-center gap-3">
                              {item.ready ? (
                                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                              ) : (
                                <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
                              )}
                              <div>
                                <p className="text-xs font-bold text-emeraldDeep">{item.label}</p>
                                <p className="text-[11px] text-graphite-muted">{item.detail}</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-champagne-dark">Abrir →</span>
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Mensajes concretos de validación con acceso directo */}
                  {validation.issues.length > 0 && (
                    <div className="rounded-3xl border border-amber-300 bg-amber-50/60 p-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                        Elementos pendientes por revisar ({validation.issues.length})
                      </p>
                      <div className="mt-3 space-y-2">
                        {validation.issues
                          .filter((iss) =>
                            isClient
                              ? iss.targetSection !== 'schedule' &&
                                iss.targetSection !== 'delivery'
                              : true,
                          )
                          .map((iss) => (
                            <div
                              key={iss.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs shadow-sm"
                            >
                              <span
                                className={
                                  iss.severity === 'error'
                                    ? 'font-semibold text-rose-800'
                                    : 'text-amber-900'
                                }
                              >
                                • {iss.message}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSection(iss.targetSection);
                                  if (iss.targetGame) setGameFocus(iss.targetGame);
                                  if (iss.itemIndex !== undefined)
                                    setSelectedItemIdx(iss.itemIndex);
                                }}
                                className="rounded-full bg-emeraldDeep px-3 py-1 text-[11px] font-bold text-ivory"
                              >
                                Resolver ahora
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Historial de revisiones cuando existe */}
                  {!isClient && (playConfig.accessControl?.versionHistory?.length ?? 0) > 0 && (
                    <div className="rounded-2xl border border-champagne/30 bg-ivory-soft p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emeraldDeep">
                        Historial reciente de configuración
                      </p>
                      <div className="mt-2 space-y-1 text-xs text-graphite-muted">
                        {playConfig.accessControl?.versionHistory.slice(0, 4).map((vh) => (
                          <div key={vh.version} className="flex justify-between">
                            <span>
                              <strong>v{vh.version}</strong> (
                              {vh.actor === 'client' ? 'Cliente' : 'Studio'}): {vh.summary}
                            </span>
                            <span className="font-mono text-[11px]">
                              {new Date(vh.savedAtIso).toLocaleTimeString('es-CO', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════
           * 2 & 5. EDITOR DE PREGUNTAS, JUEGOS Y PREMIOS
           * ═════════════════════════════════════════════════════════════════ */}
          {playConfig.enabled && (section === 'games' || section === 'prizes') && (
            <PlayEditorGamesHubAndEditors
              mode={mode}
              focus={section === 'prizes' ? 'podium' : gameFocus}
              onFocusChange={(nextFocus) => {
                setGameFocus(nextFocus);
                if (section === 'prizes' && nextFocus !== 'podium') {
                  setSection('games');
                }
              }}
              selectedItemIndex={selectedItemIdx}
              invitationConfig={config}
              playConfig={playConfig}
              theme={resolvedTheme}
              isCompetitiveLocked={isCompetitiveLocked}
              onUpdatePlay={(patch) => updatePlayConfig(patch, true)}
              onOpenBank={(k) => {
                setBankKind(k);
                setBankSubView('bank');
                setSection('bank');
              }}
              onOpenImport={(k) => {
                setBankKind(k);
                setBankSubView('import');
                setSection('bank');
              }}
            />
          )}

          {/* ═════════════════════════════════════════════════════════════════
           * 3. BANCO DE PREGUNTAS E IMPORTACIÓN MASIVA
           * ═════════════════════════════════════════════════════════════════ */}
          {playConfig.enabled && section === 'bank' && (
            <PlayEditorBankAndImport
              mode={mode}
              defaultKind={bankKind}
              defaultSubView={bankSubView}
              defaultCategory={mapInvitationToBankCategory(config)}
              playConfig={playConfig}
              isCompetitiveLocked={isCompetitiveLocked}
              onUpdatePlay={(patch) => updatePlayConfig(patch, true)}
              onImportedGoToEditor={(k) => {
                setGameFocus(k);
                setSection('games');
              }}
            />
          )}

          {/* ═════════════════════════════════════════════════════════════════
           * 4. HORARIOS Y DESBLOQUEOS
           * ═════════════════════════════════════════════════════════════════ */}
          {playConfig.enabled && section === 'schedule' && !isClient && (
            <PlayEditorScheduleSection
              playConfig={playConfig}
              isCompetitiveLocked={isCompetitiveLocked}
              liveSessionStatus={liveSession.state.status}
              nextUnlockLabel={
                liveSession.unlockStatus.nextLocked
                  ? PLAY_V2_GAME_META[liveSession.unlockStatus.nextLocked.game].title
                  : 'Los 4 desafíos están desbloqueados'
              }
              onUpdatePlay={(patch) => updatePlayConfig(patch, false)}
              onStartLive={() => liveSession.startPlayV2()}
              onPauseLive={() => liveSession.pausePlayV2()}
              onResumeLive={() => liveSession.resumePlayV2()}
              onManualUnlockGame={(gk) => liveSession.unlockGameManually(gk)}
              onTriggerHoraLoca={() => liveSession.triggerHoraLoca()}
              onOpenPlayControl={() =>
                window.open(`${origin}/play/${slug}/control?dj=${djToken}`, '_blank')
              }
            />
          )}

          {/* ═════════════════════════════════════════════════════════════════
           * 6. VISTA PREVIA EN TIEMPO REAL DEL EVENTO
           * ═════════════════════════════════════════════════════════════════ */}
          {playConfig.enabled && section === 'preview' && (
            <div className="space-y-4 rounded-3xl border border-champagne/35 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                    Vista Previa Sincronizada
                  </p>
                  <h3 className="font-serif text-2xl font-semibold text-emeraldDeep">
                    Experiencia real de invitados ({config.honorees || config.title})
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex rounded-full bg-ivory-soft p-1">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        previewDevice === 'mobile'
                          ? 'bg-emeraldDeep text-ivory'
                          : 'text-graphite-muted'
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      Móvil 390px
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('ipad')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        previewDevice === 'ipad'
                          ? 'bg-emeraldDeep text-ivory'
                          : 'text-graphite-muted'
                      }`}
                    >
                      <Tablet className="h-3.5 w-3.5" />
                      iPad 768px
                    </button>
                  </div>

                  <a
                    href={`${origin}/play/${slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-champagne px-4 py-2 text-xs font-bold text-stone-950"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Abrir en pestaña nueva
                  </a>
                </div>
              </div>

              <div className="flex justify-center rounded-3xl bg-[#111615] p-6">
                <iframe
                  title="Vista previa Aurevia Play"
                  src={`${origin}/play/${slug}`}
                  className={`rounded-[28px] border-4 border-stone-800 bg-black shadow-2xl transition-all ${
                    previewDevice === 'mobile'
                      ? 'h-[720px] w-[390px]'
                      : 'h-[760px] w-full max-w-[768px]'
                  }`}
                />
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════
           * 8. ACCESOS Y CENTRO DE ENTREGA COMERCIAL
           * ═════════════════════════════════════════════════════════════════ */}
          {section === 'delivery' && !isClient && (
            <PlayEditorDeliveryCenter
              slug={slug}
              eventTitle={config.title}
              honorees={config.honorees}
              isLocalEvent={isLocalEvent}
              enabledModules={enabledModules}
              invitationConfig={config}
              playConfig={playConfig}
              validation={validation}
              onUpdatePlay={(patch) => updatePlayConfig(patch, false)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

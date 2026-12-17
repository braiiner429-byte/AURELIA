/**
 * AureviaSocialStudioPanel — Administración Comercial y Moderación Unificada en Aurevia Studio.
 * - Interruptor exclusivo del administrador: "Habilitar Aurevia Social en este evento" (OFF por defecto).
 * - Reutiliza la infraestructura de moderación de Memories sin duplicar paneles.
 * - Genera enlaces y códigos QR reales sobre el slug del evento (con IP LAN en desarrollo).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Images,
  Plus,
  QrCode,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { updateEventMediaSettings } from '@/features/memories/api/memoriesApi';
import { PhotoFrameEditor } from '@/features/photo-live/components/PhotoFrameEditor';
import { buildLanOrigin, fetchLocalLanInfo, type LocalLanInfo } from '@/features/play-v2/lanSyncClient';
import { buildEventPlayAccessLinks } from '@/lib/publicLinks';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { EnabledModules } from '@/types/event.types';
import type { InvitationConfig } from '@/types/template.types';
import {
  deleteSocialComment,
  listSocialFeed,
  moderateSocialPhotos,
  type ResolvedSocialEvent,
} from '../socialApi';
import {
  createDefaultSocialConfig,
  DEFAULT_CELEBRATION_MOMENTS,
  type AureviaSocialConfig,
  type CelebrationMomentConfig,
  type SocialPhotoItem,
} from '../types';

interface AureviaSocialStudioPanelProps {
  eventId: string;
  slug: string;
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
  mode?: 'studio' | 'client';
  isLocalEvent?: boolean;
  enabledModules?: EnabledModules;
  onSaveDraft?: (nextConfig?: InvitationConfig, summary?: string) => void | Promise<unknown>;
  onSignedUrlAdded?: (path: string, url: string) => void;
  signedUrls?: Record<string, string>;
}

export function AureviaSocialStudioPanel({
  eventId,
  slug,
  config,
  onChange,
  mode = 'studio',
  isLocalEvent = false,
  enabledModules,
  onSaveDraft,
  onSignedUrlAdded,
  signedUrls,
}: AureviaSocialStudioPanelProps) {
  const isClient = mode === 'client';
  const socialCfg: AureviaSocialConfig = useMemo(
    () => config.social ?? createDefaultSocialConfig({ enabled: false }),
    [config.social],
  );

  const [subView, setSubView] = useState<'config' | 'frames' | 'moderation' | 'access'>('config');
  const [lanInfo, setLanInfo] = useState<LocalLanInfo | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [modPhotos, setModPhotos] = useState<SocialPhotoItem[]>([]);
  const [loadingMod, setLoadingMod] = useState(false);

  useEffect(() => {
    void fetchLocalLanInfo().then(setLanInfo);
  }, []);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const qrOrigin = import.meta.env.DEV ? buildLanOrigin(lanInfo) : origin;

  const accessLinks = useMemo(
    () =>
      buildEventPlayAccessLinks({
        slug,
        origin: qrOrigin,
        isLocalEvent,
        standaloneMode: Boolean(config.playV2?.standaloneMode),
        playEnabled: Boolean(config.playV2?.enabled),
        socialEnabled: Boolean(socialCfg.enabled),
      }),
    [config.playV2?.enabled, config.playV2?.standaloneMode, isLocalEvent, qrOrigin, slug, socialCfg.enabled],
  );

  const publicSocialUrl = accessLinks.publicSocialUrl ?? '';

  useEffect(() => {
    if (!socialCfg.enabled || !publicSocialUrl || !accessLinks.hasValidSlug) {
      setQrDataUrl('');
      return;
    }
    void QRCode.toDataURL(publicSocialUrl, {
      width: 560,
      margin: 2,
      color: { dark: '#14261F', light: '#FAF8F3' },
    }).then(setQrDataUrl);
  }, [accessLinks.hasValidSlug, publicSocialUrl, socialCfg.enabled]);

  const updateSocial = (patch: Partial<AureviaSocialConfig>) => {
    const nextSocial: AureviaSocialConfig = {
      ...socialCfg,
      ...patch,
    };
    onChange({
      ...config,
      social: nextSocial,
    });
  };

  const syntheticResolvedEvent: ResolvedSocialEvent = useMemo(
    () => ({
      id: eventId,
      slug,
      title: config.title,
      eventDate: config.eventDate,
      source: isLocalEvent ? 'local_isolated' : 'supabase_owner_draft',
      enabledModules: enabledModules ?? {
        rsvp: true,
        tables: true,
        gallery: socialCfg.enabled,
        guestbook: socialCfg.enabled,
        big_screen: true,
        games: Boolean(config.playV2?.enabled),
      },
      invitationConfig: config,
      socialConfig: socialCfg,
      signedFrameUrls: {},
    }),
    [config, enabledModules, eventId, isLocalEvent, slug, socialCfg],
  );

  const loadModerationItems = useCallback(async () => {
    if (!socialCfg.enabled) return;
    setLoadingMod(true);
    try {
      const res = await listSocialFeed({
        event: syntheticResolvedEvent,
        actorKey: 'studio_admin',
        limit: 60,
        offset: 0,
        includeUnapprovedForAdmin: true,
      });
      setModPhotos(res.items);
    } catch {
      setModPhotos([]);
    } finally {
      setLoadingMod(false);
    }
  }, [socialCfg.enabled, syntheticResolvedEvent]);

  useEffect(() => {
    if (subView === 'moderation' && socialCfg.enabled) {
      void loadModerationItems();
    }
  }, [loadModerationItems, socialCfg.enabled, subView]);

  const handlePersistAll = async () => {
    setFeedback(null);
    setSaveError(null);
    try {
      await onSaveDraft?.(config, 'Configuración de Aurevia Social guardada');
      if (!isLocalEvent && isSupabaseConfigured && eventId && !eventId.startsWith('local-')) {
        await updateEventMediaSettings(eventId, {
          gallery_enabled: socialCfg.enabled && socialCfg.galleryEnabled,
          guestbook_enabled: socialCfg.enabled && socialCfg.dedicationsEnabled,
          moderation_required: socialCfg.moderationRequired,
          allow_guest_downloads: socialCfg.allowDownloads,
          max_photos_per_participant: socialCfg.maxPhotosPerParticipant,
          retention_days: socialCfg.retentionDays,
          welcome_headline: socialCfg.welcomeHeadline,
          welcome_subtext: socialCfg.welcomeSubtext,
        });
      }
      setFeedback('Configuración de Aurevia Social guardada correctamente.');
      window.setTimeout(() => setFeedback(null), 3000);
    } catch (error) {
      setSaveError((error as { message?: string } | null)?.message ?? 'No se pudo completar el guardado.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Cabecera ejecutiva heredando estética del evento */}
      <div
        className="rounded-3xl border p-5 sm:p-6"
        style={{
          background: 'linear-gradient(145deg, #14261F 0%, #193B32 55%, #111815 100%)',
          color: '#FAF8F3',
          borderColor: config.theme.accentColor,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[10px] font-bold uppercase tracking-[0.26em]"
                style={{ color: config.theme.accentColor }}
              >
                Aurevia Social · Red Privada del Evento
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                {socialCfg.enabled ? 'Activado' : 'Módulo opcional · Desactivado'}
              </span>
            </div>
            <h2 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">
              {config.honorees || config.title}
            </h2>
            <p className="mt-0.5 text-xs text-white/80">
              Identidad heredada: <strong>{config.stylePresetId || config.templateId}</strong> ·
              Infraestructura unificada con Aurevia Memories &amp; Photo Live
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSaveDraft && (
              <Button
                type="button"
                variant="champagne"
                size="sm"
                onClick={() => void handlePersistAll()}
              >
                <Save className="h-3.5 w-3.5" />
                Guardar configuración
              </Button>
            )}
            {socialCfg.enabled && publicSocialUrl && (
              <a
                href={`/social/${slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                Abrir Aurevia Social
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>{feedback}</span>
        </div>
      )}
      {saveError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{saveError}</p>}

      {/* Interruptor comercial exclusivo del administrador (Sección 2) */}
      {!isClient && (
        <div className="rounded-3xl border border-champagne/40 bg-white p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                Control Comercial Exclusivo · Administrador Aurevia
              </p>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-emeraldDeep">
                Habilitar Aurevia Social en este evento
              </h3>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-graphite-muted">
                {socialCfg.enabled
                  ? 'Activo. Los invitados acceden al muro editorial privado, gran galería, cámara con marcos, corazones, comentarios y dedicatorias.'
                  : 'Desactivado por defecto. No muestra accesos públicos ni navegación social, bloquea el ingreso directo y conserva intactas las fotografías o ajustes previos.'}
              </p>
            </div>

            <label className="inline-flex shrink-0 cursor-pointer items-center gap-3 rounded-2xl border border-champagne/45 bg-ivory-soft px-4 py-3 text-xs font-bold text-emeraldDeep shadow-sm">
              <span>{socialCfg.enabled ? 'Activado' : 'Desactivado'}</span>
              <input
                type="checkbox"
                checked={socialCfg.enabled}
                onChange={(e) => {
                  updateSocial({ enabled: e.target.checked });
                  if (!e.target.checked) setSubView('config');
                }}
                className="h-4 w-4 accent-emeraldDeep"
              />
            </label>
          </div>
        </div>
      )}

      {/* Sub-navegación cuando Aurevia Social está habilitado */}
      {socialCfg.enabled && (
        <>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'config', label: '1. Funciones y reglas', Icon: Settings2 },
                { id: 'frames', label: '2. Cámara y marcos fotográficos', Icon: Camera },
                { id: 'moderation', label: '3. Moderación y archivo', Icon: ShieldCheck },
                { id: 'access', label: '4. Enlace público y QR', Icon: QrCode },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubView(id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  subView === id
                    ? 'bg-emeraldDeep text-ivory'
                    : 'border border-champagne/35 bg-white text-emeraldDeep'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* 1. FUNCIONES, LÍMITES Y DISPONIBILIDAD */}
          {subView === 'config' && (
            <div className="space-y-5 rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6">
              {/* Herencia visual adaptativa y vista previa real de Aurevia Social */}
              <div className="rounded-2xl border border-champagne/40 bg-ivory-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-champagne-dark">
                      Identidad Visual Adaptativa
                    </p>
                    <h4 className="font-serif text-lg font-semibold text-emeraldDeep">
                      Sincronización automática con la invitación
                    </h4>
                  </div>
                  {socialCfg.useInvitationTheme === false && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSocial({
                          useInvitationTheme: true,
                          useEventHeroPhoto: true,
                          useEventMonogram: true,
                          useEventFrames: true,
                          customPrimaryColor: undefined,
                          customAccentColor: undefined,
                          customBackgroundColor: undefined,
                          customSurfaceColor: undefined,
                          customCoverHeadline: undefined,
                        })
                      }
                      className="rounded-full border border-champagne/60 bg-white px-3 py-1 text-[11px] font-semibold text-emeraldDeep hover:bg-ivory"
                    >
                      Restaurar identidad original
                    </button>
                  )}
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {(
                    [
                      ['useInvitationTheme', 'Heredar identidad visual'],
                      ['useEventHeroPhoto', 'Usar fotografía principal'],
                      ['useEventMonogram', 'Usar monograma'],
                      ['useEventFrames', 'Usar marcos del evento'],
                      ['ambientAnimationsEnabled', 'Activar animaciones ambientales'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-xl border border-champagne/30 bg-white px-3 py-2 text-[11px] font-semibold text-emeraldDeep"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={socialCfg[key] !== false}
                        onChange={(e) => updateSocial({ [key]: e.target.checked })}
                        className="h-4 w-4 accent-emeraldDeep"
                      />
                    </label>
                  ))}

                  <label className="flex items-center justify-between gap-2 rounded-xl border border-champagne/30 bg-white px-3 py-2 text-[11px] font-semibold text-emeraldDeep">
                    <span>Intensidad</span>
                    <select
                      value={socialCfg.motionIntensity ?? 'elegant'}
                      onChange={(e) =>
                        updateSocial({
                          motionIntensity: e.target.value as 'subtle' | 'elegant' | 'dazzling',
                        })
                      }
                      className="rounded-lg border border-champagne/40 bg-ivory-soft px-2 py-1 text-[11px]"
                    >
                      <option value="subtle">Sutil</option>
                      <option value="elegant">Elegante</option>
                      <option value="dazzling">Deslumbrante</option>
                    </select>
                  </label>
                </div>

                {socialCfg.useInvitationTheme === false && (
                  <div className="mt-3 grid gap-2.5 border-t border-champagne/30 pt-3 sm:grid-cols-4">
                    <label className="text-[11px] font-semibold text-emeraldDeep">
                      Fondo Social
                      <input
                        type="color"
                        value={socialCfg.customBackgroundColor || config.theme.backgroundColor}
                        onChange={(e) => updateSocial({ customBackgroundColor: e.target.value })}
                        className="mt-1 block h-8 w-full cursor-pointer rounded-lg border border-champagne/40"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-emeraldDeep">
                      Acento metálico
                      <input
                        type="color"
                        value={socialCfg.customAccentColor || config.theme.accentColor}
                        onChange={(e) => updateSocial({ customAccentColor: e.target.value })}
                        className="mt-1 block h-8 w-full cursor-pointer rounded-lg border border-champagne/40"
                      />
                    </label>
                    <label className="sm:col-span-2 text-[11px] font-semibold text-emeraldDeep">
                      Título de portada Social (opcional)
                      <input
                        type="text"
                        value={socialCfg.customCoverHeadline ?? ''}
                        onChange={(e) => updateSocial({ customCoverHeadline: e.target.value })}
                        placeholder={config.title || 'Una celebración. Cientos de historias.'}
                        className="mt-1 block w-full rounded-lg border border-champagne/40 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </label>
                  </div>
                )}

                {/* Vista previa real de Aurevia Social heredando la paleta */}
                <div
                  className="mt-3 overflow-hidden rounded-2xl border p-4 shadow-sm transition-colors"
                  style={{
                    backgroundColor:
                      socialCfg.useInvitationTheme === false && socialCfg.customBackgroundColor
                        ? socialCfg.customBackgroundColor
                        : config.theme.backgroundColor,
                    borderColor:
                      socialCfg.useInvitationTheme === false && socialCfg.customAccentColor
                        ? socialCfg.customAccentColor
                        : config.theme.accentColor,
                    color: config.theme.textColor,
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p
                        className="text-[9px] font-bold uppercase tracking-[0.24em]"
                        style={{
                          color:
                            socialCfg.useInvitationTheme === false && socialCfg.customAccentColor
                              ? socialCfg.customAccentColor
                              : config.theme.accentColor,
                        }}
                      >
                        Vista Previa Real · Aurevia Social
                      </p>
                      <p
                        className="mt-0.5 text-lg font-bold"
                        style={{ fontFamily: `"${config.theme.fontHeading}", Georgia, serif` }}
                      >
                        {socialCfg.useEventMonogram !== false && config.monogram
                          ? `${config.monogram} · `
                          : ''}
                        {config.honorees || config.title}
                      </p>
                      <p className="text-[11px] opacity-80">
                        {socialCfg.useInvitationTheme === false && socialCfg.customCoverHeadline
                          ? socialCfg.customCoverHeadline
                          : socialCfg.welcomeHeadline}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor:
                          socialCfg.useInvitationTheme === false && socialCfg.customAccentColor
                            ? socialCfg.customAccentColor
                            : config.theme.accentColor,
                        color: '#141210',
                      }}
                    >
                      {socialCfg.ambientAnimationsEnabled !== false
                        ? `Motion: ${socialCfg.motionIntensity ?? 'elegant'}`
                        : 'Sin partículas'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(
                  [
                    ['storiesEnabled', 'Historias de invitados'],
                    ['wallEnabled', 'Muro social de publicaciones'],
                    ['galleryEnabled', 'Gran galería fotográfica'],
                    ['cameraEnabled', 'Cámara Photo Live con marcos'],
                    ['reactionsEnabled', 'Reacciones de corazón (1 por foto)'],
                    ['commentsEnabled', 'Comentarios en fotografías'],
                    ['favoritesEnabled', 'Colección privada de favoritas'],
                    ['dedicationsEnabled', 'Libro editorial de dedicatorias'],
                    ['liveProjectionEnabled', 'Proyección en Aurevia Live (16:9)'],
                    ['allowDownloads', 'Permitir descarga de fotografías'],
                    ['moderationRequired', 'Requerir aprobación previa al publicar'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-champagne/30 bg-ivory-soft px-4 py-3 text-xs font-semibold text-emeraldDeep"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={
                        key === 'storiesEnabled' || key === 'favoritesEnabled'
                          ? socialCfg[key] !== false
                          : Boolean(socialCfg[key])
                      }
                      onChange={(e) => updateSocial({ [key]: e.target.checked })}
                      className="h-4 w-4 accent-emeraldDeep"
                    />
                  </label>
                ))}
              </div>

              <div className="grid gap-4 border-t border-champagne/25 pt-4 sm:grid-cols-3">
                <Input
                  label="Límite de fotos por invitado"
                  type="number"
                  min={1}
                  max={200}
                  value={String(socialCfg.maxPhotosPerParticipant)}
                  onChange={(e) =>
                    updateSocial({
                      maxPhotosPerParticipant: Math.max(1, Math.min(200, Number(e.target.value) || 15)),
                    })
                  }
                />

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                    Disponibilidad después del evento
                  </label>
                  <select
                    value={socialCfg.postEventAvailability}
                    onChange={(e) =>
                      updateSocial({
                        postEventAvailability: e.target.value as AureviaSocialConfig['postEventAvailability'],
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2.5 text-xs"
                  >
                    <option value="open">Abierto (seguir recibiendo recuerdos)</option>
                    <option value="read_only">Solo consulta y descarga</option>
                    <option value="closed">Cerrado al público</option>
                  </select>
                </div>

                <Input
                  label="Conservación del álbum (días)"
                  type="number"
                  min={7}
                  max={3650}
                  value={String(socialCfg.retentionDays)}
                  onChange={(e) =>
                    updateSocial({
                      retentionDays: Math.max(7, Math.min(3650, Number(e.target.value) || 180)),
                    })
                  }
                />
              </div>

              <div className="grid gap-4 border-t border-champagne/25 pt-4 sm:grid-cols-2">
                <Input
                  label="Titular comercial en invitación y portada"
                  value={socialCfg.welcomeHeadline}
                  onChange={(e) => updateSocial({ welcomeHeadline: e.target.value })}
                />
                <Input
                  label="Descripción de bienvenida"
                  value={socialCfg.welcomeSubtext}
                  onChange={(e) => updateSocial({ welcomeSubtext: e.target.value })}
                />
              </div>

              {/* Momentos de la celebración (participación contextual sin juegos obligatorios) */}
              {(() => {
                const momentsList: CelebrationMomentConfig[] = (
                  socialCfg.moments && socialCfg.moments.length > 0
                    ? socialCfg.moments
                    : DEFAULT_CELEBRATION_MOMENTS
                )
                  .slice()
                  .sort((a, b) => a.order - b.order);

                const commitMoments = (nextList: CelebrationMomentConfig[]) => {
                  updateSocial({
                    moments: nextList.map((item, idx) => ({ ...item, order: idx })),
                  });
                };

                return (
                  <div className="space-y-3 border-t border-champagne/25 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-champagne-deep">
                          Momentos de la celebración
                        </p>
                        <p className="text-xs text-slate-600">
                          Incentiva a tus invitados a compartir recuerdos en cada etapa del evento. Al activar uno manualmente, aparecerá como llamada contextual en Aurevia Social y permitirá organizar fotos para Aurevia Film.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const nextId = `momento-${Date.now()}`;
                          commitMoments([
                            ...momentsList,
                            {
                              id: nextId,
                              title: 'Nuevo momento',
                              description: 'Captura este instante especial.',
                              enabled: true,
                              activeNow: false,
                              order: momentsList.length,
                            },
                          ]);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Añadir momento
                      </Button>
                    </div>

                    <div className="space-y-2.5">
                      {momentsList.map((m, idx) => (
                        <div
                          key={m.id}
                          className={`rounded-2xl border p-3.5 transition ${
                            m.activeNow
                              ? 'border-champagne bg-champagne/10'
                              : 'border-champagne/30 bg-ivory-soft'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={m.enabled}
                                aria-label={`Habilitar ${m.title}`}
                                onChange={(e) => {
                                  const next = momentsList.map((item) =>
                                    item.id === m.id
                                      ? {
                                          ...item,
                                          enabled: e.target.checked,
                                          activeNow: e.target.checked ? item.activeNow : false,
                                        }
                                      : item,
                                  );
                                  commitMoments(next);
                                }}
                                className="h-4 w-4 accent-emeraldDeep"
                              />
                              <span className="text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
                                #{idx + 1}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!m.enabled}
                                onClick={() => {
                                  const next = momentsList.map((item) => ({
                                    ...item,
                                    activeNow: item.id === m.id ? !m.activeNow : false,
                                  }));
                                  commitMoments(next);
                                }}
                                className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition disabled:opacity-40 ${
                                  m.activeNow
                                    ? 'bg-emeraldDeep text-ivory'
                                    : 'border border-champagne/50 bg-white text-emeraldDeep hover:border-emeraldDeep'
                                }`}
                              >
                                {m.activeNow ? 'Activo ahora' : 'Activar ahora'}
                              </button>
                              <button
                                type="button"
                                disabled={idx === 0}
                                aria-label="Subir momento"
                                onClick={() => {
                                  const next = [...momentsList];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  commitMoments(next);
                                }}
                                className="rounded-lg border border-champagne/40 bg-white p-1 text-emeraldDeep disabled:opacity-35"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === momentsList.length - 1}
                                aria-label="Bajar momento"
                                onClick={() => {
                                  const next = [...momentsList];
                                  [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                  commitMoments(next);
                                }}
                                className="rounded-lg border border-champagne/40 bg-white p-1 text-emeraldDeep disabled:opacity-35"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Eliminar ${m.title}`}
                                onClick={() =>
                                  commitMoments(momentsList.filter((item) => item.id !== m.id))
                                }
                                className="rounded-lg border border-rose-200 bg-white p-1 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-2.5 grid gap-2 sm:grid-cols-[1.1fr_1.5fr_0.6fr]">
                            <input
                              type="text"
                              value={m.title}
                              maxLength={80}
                              placeholder="Nombre del momento"
                              onChange={(e) => {
                                commitMoments(
                                  momentsList.map((item) =>
                                    item.id === m.id ? { ...item, title: e.target.value } : item,
                                  ),
                                );
                              }}
                              className="rounded-xl border border-champagne/40 bg-white px-3 py-1.5 text-xs font-semibold text-emeraldDeep"
                            />
                            <input
                              type="text"
                              value={m.description}
                              maxLength={180}
                              placeholder="Descripción breve para los invitados"
                              onChange={(e) => {
                                commitMoments(
                                  momentsList.map((item) =>
                                    item.id === m.id
                                      ? { ...item, description: e.target.value }
                                      : item,
                                  ),
                                );
                              }}
                              className="rounded-xl border border-champagne/40 bg-white px-3 py-1.5 text-xs text-slate-700"
                            />
                            <input
                              type="time"
                              value={m.scheduledTime ?? ''}
                              aria-label="Hora sugerida (opcional)"
                              onChange={(e) => {
                                commitMoments(
                                  momentsList.map((item) =>
                                    item.id === m.id
                                      ? { ...item, scheduledTime: e.target.value || undefined }
                                      : item,
                                  ),
                                );
                              }}
                              className="rounded-xl border border-champagne/40 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 2. CÁMARA PERSONALIZADA Y MARCOS FOTOGRÁFICOS (CONSOLIDADO EN AUREVIA SOCIAL) */}
          {subView === 'frames' && (
            <div className="space-y-4 rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6">
              <PhotoFrameEditor
                eventId={eventId}
                config={config}
                signedUrls={signedUrls}
                onChange={onChange}
                onSaveDraft={onSaveDraft ? async (next) => { await onSaveDraft(next); } : undefined}
                onSignedUrlAdded={onSignedUrlAdded ?? (() => undefined)}
              />
            </div>
          )}

          {/* 3. MODERACIÓN UNIFICADA DE FOTOGRAFÍAS Y COMENTARIOS */}
          {subView === 'moderation' && (
            <div className="space-y-4 rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6">
              {!isLocalEvent && !isClient && eventId && !eventId.startsWith('local-') && (
                <div className="grid gap-3 border-b border-champagne/25 pb-4 sm:grid-cols-3">
                  <Link
                    to={`/admin/events/${eventId}/messages`}
                    className="rounded-2xl border border-champagne/35 bg-ivory-soft p-3.5 transition hover:border-emeraldDeep"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                      Libro Editorial
                    </p>
                    <p className="mt-0.5 font-serif text-base font-bold text-emeraldDeep">
                      Moderación de Dedicatorias
                    </p>
                  </Link>

                  <Link
                    to={`/admin/events/${eventId}/album`}
                    className="rounded-2xl border border-champagne/35 bg-ivory-soft p-3.5 transition hover:border-emeraldDeep"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                      Archivo Anfitriones
                    </p>
                    <p className="mt-0.5 font-serif text-base font-bold text-emeraldDeep">
                      Álbum Privado &amp; Descarga ZIP
                    </p>
                  </Link>

                  <Link
                    to={`/admin/events/${eventId}/printables`}
                    className="rounded-2xl border border-champagne/35 bg-ivory-soft p-3.5 transition hover:border-emeraldDeep"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                      Mesas &amp; Recepción
                    </p>
                    <p className="mt-0.5 font-serif text-base font-bold text-emeraldDeep">
                      Estudio de material gráfico
                    </p>
                  </Link>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif text-xl font-semibold text-emeraldDeep">
                    Moderación unificada del muro y galería ({modPhotos.length})
                  </h4>
                  <p className="text-xs text-graphite-muted">
                    Aprueba, destaca en galería/Aurevia Live o retira publicaciones del muro sin eliminar el archivo original.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void loadModerationItems()}
                  >
                    Actualizar lista
                  </Button>
                  {!isLocalEvent && !isClient && eventId && !eventId.startsWith('local-') && (
                    <Link to={`/admin/events/${eventId}/media`}>
                      <Button type="button" variant="outline" size="sm">
                        <Images className="h-3.5 w-3.5" />
                        Cuotas y archivo completo
                      </Button>
                    </Link>
                  )}
                </div>
              </div>

              {loadingMod ? (
                <p className="text-xs text-graphite-muted">Cargando publicaciones…</p>
              ) : modPhotos.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-champagne/40 bg-ivory-soft p-8 text-center text-xs text-graphite-muted">
                  Aún no se han recibido fotografías en este evento.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {modPhotos.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-champagne/35 bg-ivory-soft"
                    >
                      <div className="relative aspect-[4/3] bg-stone-200">
                        {item.thumbUrl && (
                          <img
                            src={item.thumbUrl}
                            alt={item.caption || item.participantName}
                            className="h-full w-full object-cover"
                          />
                        )}
                        <span
                          className={`absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            item.moderationStatus === 'approved'
                              ? 'bg-emerald-600 text-white'
                              : item.moderationStatus === 'pending'
                                ? 'bg-amber-500 text-white'
                                : 'bg-stone-700 text-white'
                          }`}
                        >
                          {item.moderationStatus === 'approved'
                            ? 'Publicada'
                            : item.moderationStatus === 'pending'
                              ? 'Pendiente'
                              : 'Retirada'}
                        </span>
                      </div>

                      <div className="space-y-2.5 p-3.5 text-xs">
                        <div>
                          <p className="font-bold text-emeraldDeep">{item.participantName}</p>
                          {item.caption && (
                            <p className="line-clamp-2 text-[11px] text-graphite-muted">
                              {item.caption}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {item.moderationStatus !== 'approved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await moderateSocialPhotos({
                                  slug,
                                  eventId,
                                  isLocal: isLocalEvent,
                                  ids: [item.id],
                                  action: 'approve',
                                });
                                await loadModerationItems();
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white"
                            >
                              <Check className="h-3 w-3" /> Aprobar
                            </button>
                          )}

                          {item.moderationStatus === 'approved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await moderateSocialPhotos({
                                  slug,
                                  eventId,
                                  isLocal: isLocalEvent,
                                  ids: [item.id],
                                  action: 'hide',
                                });
                                await loadModerationItems();
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-stone-700 px-2.5 py-1 text-[10px] font-bold text-white"
                            >
                              <EyeOff className="h-3 w-3" /> Retirar del muro
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={async () => {
                              await moderateSocialPhotos({
                                slug,
                                eventId,
                                isLocal: isLocalEvent,
                                ids: [item.id],
                                action: item.isFeatured ? 'unfeature' : 'feature',
                              });
                              await loadModerationItems();
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-champagne bg-white px-2.5 py-1 text-[10px] font-bold text-emeraldDeep"
                          >
                            <Sparkles className="h-3 w-3" />
                            {item.isFeatured ? 'Quitar destacada' : 'Destacar ★'}
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              await moderateSocialPhotos({
                                slug,
                                eventId,
                                isLocal: isLocalEvent,
                                ids: [item.id],
                                action: item.allowBigScreen ? 'disallow_screen' : 'allow_screen',
                              });
                              await loadModerationItems();
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-champagne/50 bg-white px-2.5 py-1 text-[10px] font-semibold text-graphite"
                          >
                            <Tv className="h-3 w-3" />
                            {item.allowBigScreen ? 'En Live' : 'Oculta en Live'}
                          </button>
                        </div>

                        {item.comments.length > 0 && (
                          <div className="space-y-1 border-t border-champagne/25 pt-2">
                            {item.comments.map((c) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span className="truncate">
                                  <strong>{c.authorName}:</strong> {c.body}
                                </span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteSocialComment({
                                      event: syntheticResolvedEvent,
                                      commentId: c.id,
                                      actorKey: 'studio_admin',
                                      isAdmin: true,
                                    });
                                    await loadModerationItems();
                                  }}
                                  className="text-rose-600"
                                  title="Moderar comentario"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. ACCESO PÚBLICO REAL Y CÓDIGO QR */}
          {subView === 'access' && (
            <div className="grid gap-5 rounded-3xl border border-champagne/35 bg-white p-5 sm:p-6 md:grid-cols-12">
              <div className="space-y-3 md:col-span-7">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase text-emerald-800">
                  Enlace Real Autorizado del Evento
                </span>
                <h4 className="font-serif text-2xl font-semibold text-emeraldDeep">
                  Acceso de invitados a Aurevia Social
                </h4>
                <p className="break-all font-mono text-xs text-graphite-muted">{publicSocialUrl}</p>
                <p className="text-xs text-graphite-muted">
                  Comparte este enlace o imprime el código QR para las mesas. Dirige únicamente al
                  espacio privado de <strong>{config.honorees || config.title}</strong> ({slug}).
                </p>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(publicSocialUrl);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Enlace copiado' : 'Copiar enlace'}
                  </Button>

                  {qrDataUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const a = document.createElement('a');
                        a.href = qrDataUrl;
                        a.download = `qr-aurevia-social-${slug}.png`;
                        a.click();
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Descargar QR PNG
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-center md:col-span-5">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt="Código QR Aurevia Social"
                    className="h-48 w-48 rounded-2xl border border-champagne/45 p-2 shadow-sm"
                  />
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

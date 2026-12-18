import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  GlobeLock,
  History,
  Image as ImageIcon,
  Layers,
  Lock,
  MonitorPlay,
  Palette,
  QrCode,
  RefreshCw,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/features/auth/AuthContext';
import { RESTRUCTURED_PLANS, type PlanCode } from '@/features/commercial/commercialCatalog';
import { EventVisualEditor } from '@/features/editor/EventVisualEditor';
import { LinkStudioPanel } from '@/features/editor/LinkStudioPanel';
import {
  deleteEvent,
  deletePrivateEventAsset,
  duplicateEvent,
  getEventById,
  listEventAssetsWithSignedUrls,
  listEventConfigVersions,
  publishEvent,
  resolveSignedUrlsForPaths,
  saveEventDraft,
  setEventAccessPin,
  unpublishEvent,
  uploadPrivateEventAsset,
} from '@/features/events/api/eventsApi';
import { DuplicateEventModal } from '@/features/events/components/DuplicateEventModal';
import { EventQrModal } from '@/features/events/components/EventQrModal';
import { GuestsManagerTab } from '@/features/guests/components/GuestsManagerTab';
import { TablesManagerTab } from '@/features/tables/components/TablesManagerTab';
import { CheckInTab } from '@/features/checkin/components/CheckInTab';
import { PlayAdminSettings } from '@/features/play-individual/PlayOperations';
import {
  authorizeAndInviteClient,
  listEventClientAccess,
  revokeEventClientAccess,
  type ClientInviteDeliveryStatus,
} from '@/features/play-v2/clientPortalApi';
import { AureviaSocialStudioPanel } from '@/features/social/components/AureviaSocialStudioPanel';
import { createDefaultSocialConfig } from '@/features/social/types';
import {
  invitationConfigSchema,
  resolveInvitationConfig,
  type InvitationConfig,
} from '@/types/template.types';
import type { EnabledModules, EventAssetRecord } from '@/types/event.types';

/**
 * 3 Grupos Principales del Editor Dinámico:
 * 1. Diseño y contenido
 * 2. Módulos habilitados
 * 3. Entrega del evento
 */
type StudioMainGroup = 'design' | 'modules' | 'delivery';
type EnabledModuleTabId = 'guest' | 'social' | 'play' | 'live';
type GuestSubViewId = 'rsvp' | 'tables' | 'checkin';
type DeliverySubViewId = 'links' | 'security' | 'assets' | 'versions';

const VALID_MAIN_GROUPS: readonly StudioMainGroup[] = ['design', 'modules', 'delivery'];
const VALID_MODULE_TABS: readonly EnabledModuleTabId[] = ['guest', 'social', 'play', 'live'];
const VALID_GUEST_SUBS: readonly GuestSubViewId[] = ['rsvp', 'tables', 'checkin'];
const VALID_DELIVERY_SUBS: readonly DeliverySubViewId[] = ['links', 'security', 'assets', 'versions'];

export function getEventDirectorReturnPath(eventId: string): string {
  try {
    const saved = window.sessionStorage.getItem(`aurevia:director-nav:${eventId}`);
    if (saved) return `/admin/events/${eventId}?${saved}`;
  } catch {
    // ignore storage errors
  }
  return `/admin/events/${eventId}`;
}

export function EventDirectorPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const rawGroup = searchParams.get('group') as StudioMainGroup | null;
  const rawTab = searchParams.get('tab');
  const mainGroup: StudioMainGroup =
    rawGroup && VALID_MAIN_GROUPS.includes(rawGroup)
      ? rawGroup
      : rawTab === 'play' || rawTab === 'social'
        ? 'modules'
        : 'design';

  const rawMod = searchParams.get('mod') as EnabledModuleTabId | null;
  const moduleTab: EnabledModuleTabId =
    rawMod && VALID_MODULE_TABS.includes(rawMod)
      ? rawMod
      : rawTab === 'play' || rawTab === 'social'
        ? rawTab
        : 'guest';

  const rawGuest = searchParams.get('guest') as GuestSubViewId | null;
  const guestSubView: GuestSubViewId =
    rawGuest && VALID_GUEST_SUBS.includes(rawGuest) ? rawGuest : 'rsvp';

  const rawDelivery = searchParams.get('delivery') as DeliverySubViewId | null;
  const deliverySubView: DeliverySubViewId =
    rawDelivery && VALID_DELIVERY_SUBS.includes(rawDelivery) ? rawDelivery : 'links';

  const updateNavParams = (
    patch: Partial<{
      group: StudioMainGroup;
      mod: EnabledModuleTabId;
      guest: GuestSubViewId;
      delivery: DeliverySubViewId;
    }>,
    options?: { replace?: boolean },
  ) => {
    const next = new URLSearchParams(searchParams);
    next.delete('tab');
    if (patch.group !== undefined) next.set('group', patch.group);
    if (patch.mod !== undefined) next.set('mod', patch.mod);
    if (patch.guest !== undefined) next.set('guest', patch.guest);
    if (patch.delivery !== undefined) next.set('delivery', patch.delivery);
    if (next.toString() === searchParams.toString()) return;
    setSearchParams(next, { replace: Boolean(options?.replace) });
  };

  const setMainGroup = (nextGroup: StudioMainGroup) => updateNavParams({ group: nextGroup });
  const setModuleTab = (nextMod: EnabledModuleTabId) => updateNavParams({ group: 'modules', mod: nextMod });
  const setGuestSubView = (nextGuest: GuestSubViewId) =>
    updateNavParams({ group: 'modules', mod: 'guest', guest: nextGuest });
  const setDeliverySubView = (nextDelivery: DeliverySubViewId) =>
    updateNavParams({ group: 'delivery', delivery: nextDelivery });

  const [showModuleManager, setShowModuleManager] = useState(false);

  const [draftConfig, setDraftConfig] = useState<InvitationConfig | null>(null);
  const [draftModules, setDraftModules] = useState<EnabledModules>({
    rsvp: true,
    tables: false,
    gallery: false,
    guestbook: false,
    big_screen: false,
    games: false,
  });
  const [draftSlug, setDraftSlug] = useState<string>('');
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState(false);

  const [showDuplicate, setShowDuplicate] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const [pinInput, setPinInput] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [clientNameInput, setClientNameInput] = useState('');
  const [clientEmailInput, setClientEmailInput] = useState('');
  const [clientAccessMsg, setClientAccessMsg] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [copiedClientPortal, setCopiedClientPortal] = useState(false);
  const [assetKind, setAssetKind] = useState<EventAssetRecord['asset_kind']>('hero_cover');
  const [assetError, setAssetError] = useState<string | null>(null);

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId!),
    enabled: Boolean(eventId),
  });

  const assetsQuery = useQuery({
    queryKey: ['events', 'assets', eventId],
    queryFn: () => listEventAssetsWithSignedUrls(eventId!),
    enabled: Boolean(eventId) && mainGroup === 'delivery' && deliverySubView === 'assets',
  });

  const versionsQuery = useQuery({
    queryKey: ['events', 'versions', eventId],
    queryFn: () => listEventConfigVersions(eventId!),
    enabled: Boolean(eventId) && mainGroup === 'delivery' && deliverySubView === 'versions',
  });

  const clientAccessQuery = useQuery({
    queryKey: ['events', 'client-access', eventId],
    queryFn: () => listEventClientAccess(eventId!),
    enabled: Boolean(eventId) && mainGroup === 'delivery',
  });

  const grantClientMutation = useMutation({
    mutationFn: (vars: { email: string; clientName?: string; resend?: boolean }) =>
      authorizeAndInviteClient({
        eventId: eventId!,
        email: vars.email,
        clientName: vars.clientName,
        resend: vars.resend,
      }),
    onSuccess: (res, vars) => {
      if (!vars.resend) {
        setClientNameInput('');
        setClientEmailInput('');
      }
      if (res.warning) {
        setClientAccessMsg({ tone: 'ok', text: res.warning });
      } else if (res.existing_account) {
        setClientAccessMsg({
          tone: 'ok',
          text: `Acceso activo para ${res.email}. Se reutilizó su cuenta existente y se notificó el nuevo acceso.`,
        });
      } else {
        setClientAccessMsg({
          tone: 'ok',
          text: `Invitación enviada a ${res.email}. Al pulsar «Activar mi cuenta» podrá crear su contraseña e ingresar.`,
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['events', 'client-access', eventId] });
    },
    onError: (err) => {
      setClientAccessMsg({
        tone: 'err',
        text: err instanceof Error ? err.message : 'No fue posible autorizar o enviar la invitación.',
      });
      void queryClient.invalidateQueries({ queryKey: ['events', 'client-access', eventId] });
    },
  });

  const revokeClientMutation = useMutation({
    mutationFn: (target: { userId?: string | null; email: string; accessId?: string }) =>
      revokeEventClientAccess(eventId!, target),
    onSuccess: () => {
      setClientAccessMsg({
        tone: 'ok',
        text: 'Acceso del cliente revocado de inmediato.',
      });
      void queryClient.invalidateQueries({ queryKey: ['events', 'client-access', eventId] });
    },
    onError: (err) => {
      setClientAccessMsg({
        tone: 'err',
        text: err instanceof Error ? err.message : 'No fue posible revocar el acceso.',
      });
    },
  });

  useEffect(() => {
    const ev = eventQuery.data;
    if (!ev) return;

    let resolved = resolveInvitationConfig(ev, ev.draft_config);
    // Preservar fielmente la configuración existente del evento sin auto-activar servicios nuevos
    const baseModules: EnabledModules = {
      rsvp: ev.enabled_modules?.rsvp ?? true,
      tables: ev.enabled_modules?.tables ?? false,
      gallery: ev.enabled_modules?.gallery ?? false,
      guestbook: ev.enabled_modules?.guestbook ?? false,
      big_screen: ev.enabled_modules?.big_screen ?? false,
      games: ev.enabled_modules?.games ?? false,
    };

    if (resolved.social === undefined) {
      resolved = {
        ...resolved,
        social: createDefaultSocialConfig({ enabled: Boolean(baseModules.gallery) }),
      };
    } else if (baseModules.gallery === false && resolved.social.enabled) {
      resolved = {
        ...resolved,
        social: { ...resolved.social, enabled: false },
      };
    } else if (baseModules.gallery === true && !resolved.social.enabled) {
      baseModules.gallery = false;
      baseModules.guestbook = false;
    }

    setDraftConfig(resolved);
    setDraftModules(baseModules);
    setDraftSlug(ev.slug);
    setIsDirty(false);

    const paths = [
      resolved.heroPhotoPath,
      resolved.logoPath,
      resolved.audio?.customTrackPath,
      resolved.linkSettings?.ogImagePath,
      ...(resolved.photoLive?.frames.map((f) => f.storagePath) ?? []),
      ...resolved.galleryPhotos.map((g) => g.storagePath),
    ];
    void resolveSignedUrlsForPaths(paths).then((urls) => setSignedUrls(urls));
  }, [eventQuery.data]);

  // Persistir la última vista activa por evento para volver exactamente al mismo punto desde subpáginas
  useEffect(() => {
    if (!eventId) return;
    try {
      const qs = searchParams.toString();
      if (qs) {
        window.sessionStorage.setItem(`aurevia:director-nav:${eventId}`, qs);
      } else {
        window.sessionStorage.removeItem(`aurevia:director-nav:${eventId}`);
      }
    } catch {
      // ignore storage errors
    }
  }, [eventId, searchParams]);

  // Normalizar enlaces antiguos (?tab=play o ?tab=social) conservando el historial limpio
  useEffect(() => {
    const requested = searchParams.get('tab');
    if (requested === 'play' || requested === 'social') {
      const next = new URLSearchParams(searchParams);
      next.delete('tab');
      next.set('group', 'modules');
      next.set('mod', requested);
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Sincronizar cambios internos de draftConfig (ej. interruptor dentro de Social o Play) con draftModules
  const handleConfigChange = (next: InvitationConfig) => {
    setDraftConfig(next);
    setDraftModules((prev) => ({
      ...prev,
      gallery: Boolean(next.social?.enabled),
      guestbook: Boolean(next.social?.enabled) && next.social?.dedicationsEnabled !== false,
    }));
    setIsDirty(true);
  };

  // Añadir o quitar módulos posteriormente sin reconstruir ni borrar datos existentes
  const handleToggleModule = (modId: 'guest' | 'social' | 'live', enabled: boolean) => {
    if (!draftConfig) return;

    let nextConfig = { ...draftConfig };
    const nextModules: EnabledModules = { ...draftModules };

    if (modId === 'guest') {
      nextModules.rsvp = true;
      nextModules.tables = enabled;
      if (!enabled && (guestSubView === 'tables' || guestSubView === 'checkin')) {
        setGuestSubView('rsvp');
      }
    } else if (modId === 'social') {
      nextModules.gallery = enabled;
      nextModules.guestbook = enabled;
      const baseSocial = nextConfig.social ?? createDefaultSocialConfig({ enabled });
      nextConfig = {
        ...nextConfig,
        social: { ...baseSocial, enabled },
        photoLive: nextConfig.photoLive
          ? { ...nextConfig.photoLive, enabled }
          : undefined,
      };
    } else if (modId === 'live') {
      nextModules.big_screen = enabled;
    }

    setDraftConfig(nextConfig);
    setDraftModules(nextModules);
    setIsDirty(true);

    // Si se deshabilitó la pestaña activa, regresar de forma segura a Invitados
    if (!enabled && moduleTab === modId) {
      setModuleTab('guest');
    } else if (enabled) {
      setModuleTab(modId);
    }
  };

  const applyPlanPreset = (code: PlanCode) => {
    if (!draftConfig) return;
    const p = RESTRUCTURED_PLANS[code].permissions;
    const socialOn = p.liveGallery;
    const nextModules: EnabledModules = {
      rsvp: p.rsvp,
      tables: p.tables,
      gallery: socialOn,
      guestbook: p.guestbook,
      // Aurevia Play Individual se configura y activa desde su motor, no desde el plan antiguo.
      games: draftModules.games,
      big_screen: p.bigScreen,
    };
    const baseSocial = draftConfig.social ?? createDefaultSocialConfig({ enabled: socialOn });
    const nextConfig: InvitationConfig = {
      ...draftConfig,
      social: { ...baseSocial, enabled: socialOn },
      photoLive: draftConfig.photoLive
        ? { ...draftConfig.photoLive, enabled: socialOn }
        : undefined,
    };
    setDraftConfig(nextConfig);
    setDraftModules(nextModules);
    setIsDirty(true);
    setModuleTab('guest');
  };

  const buildSynchronizedModules = (cfg: InvitationConfig): EnabledModules => {
    const socialActive = Boolean(cfg.social?.enabled);
    return {
      ...draftModules,
      // `games` se conserva solo por compatibilidad con eventos antiguos; no habilita Play Individual.
      games: draftModules.games,
      gallery: socialActive,
      guestbook: socialActive && cfg.social?.dedicationsEnabled !== false,
    };
  };

  const saveDraftMutation = useMutation({
    mutationFn: async (overrideCfg?: InvitationConfig) => {
      const cfgToValidate = overrideCfg ?? draftConfig;
      if (!eventId || !cfgToValidate) throw new Error('Configuración no cargada.');
      const validated = invitationConfigSchema.safeParse(cfgToValidate);
      if (!validated.success) {
        throw new Error(validated.error.issues[0]?.message ?? 'Configuración de invitación inválida.');
      }
      return saveEventDraft(
        eventId,
        validated.data,
        {
          slug: draftSlug,
          enabled_modules: buildSynchronizedModules(validated.data),
        },
        true,
      );
    },
    onSuccess: async () => {
      setIsDirty(false);
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      setBanner({
        tone: 'ok',
        text: 'Borrador guardado correctamente. Presiona Publicar cuando desees aplicar los cambios al enlace público.',
      });
    },
    onError: (err) => {
      setBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Error al guardar borrador.',
      });
    },
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      if (!eventId || !draftConfig) throw new Error('Configuración no cargada.');
      const validated = invitationConfigSchema.safeParse(draftConfig);
      if (!validated.success) {
        throw new Error(validated.error.issues[0]?.message ?? 'Revisa los campos requeridos antes de publicar.');
      }
      await saveEventDraft(
        eventId,
        validated.data,
        {
          slug: draftSlug,
          enabled_modules: buildSynchronizedModules(validated.data),
        },
        false,
      );
      return publishEvent(eventId);
    },
    onSuccess: async (updated) => {
      setIsDirty(false);
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      setBanner({
        tone: 'ok',
        text: `Invitación publicada (v${updated.published_version}). Ya está activa en /e/${updated.slug}.`,
      });
    },
    onError: (err) => {
      setBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'No fue posible publicar el evento.',
      });
    },
  });

  const unpublishMutation = useMutation({
    mutationFn: () => unpublishEvent(eventId!),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      setBanner({
        tone: 'ok',
        text: 'Invitación despublicada. Los accesos públicos externos han quedado bloqueados.',
      });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: ({ newSlug, newTitle }: { newSlug: string; newTitle: string }) =>
      duplicateEvent(eventId!, newSlug, newTitle),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      setShowDuplicate(false);
      navigate(`/admin/events/${created.id}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteEvent(eventId!),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: ['events', 'detail', eventId] });
      await queryClient.invalidateQueries({ queryKey: ['events', 'mine'] });
      navigate('/admin', { replace: true });
    },
  });

  const pinMutation = useMutation({
    mutationFn: (plainPin: string | null) => setEventAccessPin(eventId!, plainPin),
    onSuccess: async (_data, plainPin) => {
      await queryClient.invalidateQueries({ queryKey: ['events', 'detail', eventId] });
      setPinInput('');
      setPinMsg(
        plainPin
          ? 'PIN de acceso guardado con hash SHA-256 en el servidor.'
          : 'PIN eliminado. Acceso abierto mediante validación anónima.',
      );
    },
    onError: (err) => {
      setPinMsg(err instanceof Error ? err.message : 'Error configurando el PIN.');
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => {
      if (!user || !eventId) throw new Error('Contexto inválido.');
      return uploadPrivateEventAsset(eventId, user.id, file, assetKind);
    },
    onSuccess: async () => {
      setAssetError(null);
      await queryClient.invalidateQueries({ queryKey: ['events', 'assets', eventId] });
    },
    onError: (err) => {
      setAssetError(err instanceof Error ? err.message : 'No se pudo subir el archivo.');
    },
  });

  const deleteAssetMutation = useMutation({
    mutationFn: deletePrivateEventAsset,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events', 'assets', eventId] });
    },
  });

  if (eventQuery.isLoading) {
    return (
      <AdminLayout>
        <Card className="p-10 text-center text-sm text-graphite-muted">
          Cargando Aurevia Studio...
        </Card>
      </AdminLayout>
    );
  }

  if (!eventQuery.data) {
    return (
      <AdminLayout>
        <Card className="p-10 text-center">
          <h2 className="font-serif text-2xl font-bold text-emeraldDeep">Evento no encontrado</h2>
          <p className="mt-1 text-xs text-graphite-muted">
            No existe o no tienes permisos RLS sobre este evento.
          </p>
          <div className="mt-4">
            <Link to="/admin">
              <Button variant="primary">Volver al Dashboard</Button>
            </Link>
          </div>
        </Card>
      </AdminLayout>
    );
  }

  if (!draftConfig) {
    return (
      <AdminLayout>
        <Card className="p-10 text-center text-sm text-graphite-muted">
          Inicializando Aurevia Studio...
        </Card>
      </AdminLayout>
    );
  }

  const ev = eventQuery.data;
  const isPublished = ev.status === 'published' || ev.status === 'live';

  const socialEnabled = Boolean(draftConfig.social?.enabled && draftModules.gallery);
  const liveEnabled = Boolean(draftModules.big_screen);
  const guestTablesEnabled = Boolean(draftModules.tables);

  // Pestañas dinámicas: mostrar exclusivamente los módulos habilitados
  const visibleModuleTabs: Array<{ id: EnabledModuleTabId; label: string }> = [
    {
      id: 'guest',
      label: guestTablesEnabled ? 'Invitados · gestión avanzada' : 'Confirmaciones de asistencia',
    },
    ...(socialEnabled ? [{ id: 'social' as const, label: 'Aurevia Social' }] : []),
    { id: 'play' as const, label: 'Aurevia Play' },
    ...(liveEnabled ? [{ id: 'live' as const, label: 'Aurevia Live' }] : []),
  ];

  async function copyPublicUrl() {
    await navigator.clipboard.writeText(`${window.location.origin}/e/${draftSlug || ev.slug}`);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  }

  function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    setPinMsg(null);
    pinMutation.mutate(pinInput.trim());
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadMutation.mutate(file);
    e.target.value = '';
  }

  return (
    <AdminLayout>
      {/* Cabecera compacta de gobierno del evento */}
      <div className="mb-5 flex flex-col justify-between gap-4 border-b border-champagne/30 pb-4 lg:flex-row lg:items-center">
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emeraldDeep hover:text-champagne-dark"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Mis celebraciones
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-3xl font-bold text-emeraldDeep">
              {draftConfig.honorees || draftConfig.title}
            </h1>
            <Badge tone={isPublished ? 'emerald' : 'slate'}>
              {isPublished ? `Publicado v${ev.published_version}` : 'Borrador'}
            </Badge>
            {ev.is_test_data && <Badge tone="amber">TEST</Badge>}
            {isDirty && <Badge tone="rose">Sin guardar</Badge>}
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-graphite-muted">
            /e/{draftSlug || ev.slug}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            isLoading={saveDraftMutation.isPending}
            onClick={() => {
              setBanner(null);
              saveDraftMutation.mutate(undefined);
            }}
          >
            <Save className="h-3.5 w-3.5" />
            Guardar
          </Button>

          <Link to={`/admin/events/${ev.id}/preview`} target="_blank">
            <Button variant="outline" size="sm">
              <Eye className="h-3.5 w-3.5" />
              Vista Previa
            </Button>
          </Link>

          {isPublished && (
            <Button
              variant="outline"
              size="sm"
              isLoading={unpublishMutation.isPending}
              onClick={() => unpublishMutation.mutate()}
            >
              <GlobeLock className="h-3.5 w-3.5" />
              Despublicar
            </Button>
          )}

          <Button
            variant="champagne"
            size="sm"
            isLoading={publishMutation.isPending}
            onClick={() => {
              setBanner(null);
              publishMutation.mutate();
            }}
          >
            <Globe className="h-3.5 w-3.5" />
            {isPublished ? 'Publicar Cambios' : 'Publicar'}
          </Button>

          <Button variant="outline" size="sm" onClick={() => setShowDuplicate(true)} title="Duplicar">
            <Copy className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="danger"
            size="sm"
            isLoading={deleteMutation.isPending}
            onClick={() => {
              if (window.confirm(`¿Eliminar definitivamente "${ev.title}"?`)) {
                deleteMutation.mutate();
              }
            }}
            title="Eliminar evento"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {banner && (
        <div
          className={`mb-5 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            banner.tone === 'ok'
              ? 'border-[#B99A65]/55 bg-[#EDE2D2]/70 text-[#342D27]'
              : 'border-rose-300 bg-rose-50 text-rose-800'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* NAVEGACIÓN PRINCIPAL DE 3 GRUPOS (COMPACTA EN COMPUTADOR E IPAD) */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-champagne/35 bg-white p-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'design', label: '1. Personalizar celebración', Icon: Palette },
              {
                id: 'modules',
                label: `2. Experiencias (${visibleModuleTabs.length})`,
                Icon: Layers,
              },
              { id: 'delivery', label: '3. Compartir y entregar', Icon: QrCode },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = mainGroup === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMainGroup(id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#342D27] shadow-sm'
                    : 'text-[#716457] hover:bg-[#FAF7F2] hover:text-[#342D27]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setMainGroup('modules');
            setShowModuleManager((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-champagne/40 bg-ivory-soft px-3.5 py-2 text-xs font-semibold text-emeraldDeep transition hover:border-champagne"
        >
          <Settings2 className="h-3.5 w-3.5 text-champagne-dark" />
          <span>Plan y servicios</span>
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
       * GRUPO 1: DISEÑO Y CONTENIDO (CON VISTA PREVIA DE LA INVITACIÓN)
       * ═══════════════════════════════════════════════════════════════════════ */}
      {mainGroup === 'design' && user && (
        <EventVisualEditor
          eventId={ev.id}
          userId={user.id}
          slug={draftSlug}
          onSlugChange={(nextSlug) => {
            setDraftSlug(nextSlug);
            setIsDirty(true);
          }}
          config={draftConfig}
          onChange={handleConfigChange}
          signedUrls={signedUrls}
          onSignedUrlAdded={(path, url) =>
            setSignedUrls((prev) => ({ ...prev, [path]: url }))
          }
          onSignedUrlRemoved={(path) =>
            setSignedUrls((prev) => {
              const copy = { ...prev };
              delete copy[path];
              return copy;
            })
          }
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
       * GRUPO 2: MÓDULOS HABILITADOS (ADAPTACIÓN DINÁMICA SEGÚN SERVICIOS)
       * ═══════════════════════════════════════════════════════════════════════ */}
      {mainGroup === 'modules' && (
        <div className="space-y-5">
          {/* Gestor desplegable de plan y módulos contratados (permite añadir/quitar sin reconstruir) */}
          {showModuleManager && (
            <Card className="space-y-4 border-champagne bg-ivory-soft/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                    Configuración Comercial Autorizada
                  </p>
                  <h2 className="font-serif text-xl font-bold text-emeraldDeep">
                    Plan base y módulos incluidos en esta celebración
                  </h2>
                  <p className="text-xs text-graphite-muted">
                    Desactivar un módulo oculta sus pestañas y accesos públicos sin eliminar fotografías, marcos, invitados ni preguntas guardadas.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-semibold text-graphite-muted">
                    Aplicar base de plan:
                  </span>
                  {(['essential', 'memories', 'experience', 'signature'] as PlanCode[]).map(
                    (code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => applyPlanPreset(code)}
                        className="rounded-full border border-champagne/45 bg-white px-3 py-1 text-[11px] font-bold text-emeraldDeep transition hover:border-emeraldDeep hover:bg-emeraldDeep hover:text-ivory"
                      >
                        {RESTRUCTURED_PLANS[code].displayName}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    {
                      id: 'guest' as const,
                      label: 'Aurevia Guest',
                      desc: 'Mesas y Check-in con QR (RSVP incluido en base)',
                      checked: guestTablesEnabled,
                    },
                    {
                      id: 'social' as const,
                      label: 'Aurevia Social',
                      desc: 'Historias, muro, galería, cámara y marcos',
                      checked: socialEnabled,
                    },
                    {
                      id: 'live' as const,
                      label: 'Aurevia Live',
                      desc: 'Proyección 16:9 y centro audiovisual',
                      checked: liveEnabled,
                    },
                  ]
                ).map((m) => (
                  <label
                    key={m.id}
                    className="flex cursor-pointer items-start justify-between gap-2 rounded-2xl border border-champagne/40 bg-white p-3.5 shadow-sm"
                  >
                    <div>
                      <span className="block text-xs font-bold text-emeraldDeep">{m.label}</span>
                      <span className="mt-0.5 block text-[11px] text-graphite-muted">
                        {m.desc}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={m.checked}
                      onChange={(e) => handleToggleModule(m.id, e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-emeraldDeep"
                    />
                  </label>
                ))}
              </div>
            </Card>
          )}

          {/* Barra limpia exclusivamente con las pestañas de los módulos activos */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {visibleModuleTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setModuleTab(t.id)}
                  className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    moduleTab === t.id
                      ? 'bg-emeraldDeep text-ivory'
                      : 'border border-champagne/35 bg-white text-emeraldDeep hover:border-champagne'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {!showModuleManager && (!socialEnabled || !liveEnabled) && (
              <button
                type="button"
                onClick={() => setShowModuleManager(true)}
                className="text-xs font-semibold text-emeraldDeep underline decoration-champagne underline-offset-4"
              >
                + Añadir o gestionar módulos
              </button>
            )}
          </div>

          {/* MÓDULO: AUREVIA GUEST / INVITADOS */}
          {moduleTab === 'guest' && (
            <div className="space-y-4">
              {guestTablesEnabled && (
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'rsvp', label: '1. Lista de invitados & RSVP' },
                      { id: 'tables', label: '2. Asignación de mesas' },
                      { id: 'checkin', label: '3. Check-in y acreditación QR' },
                    ] as const
                  ).map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setGuestSubView(sub.id)}
                      className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                        guestSubView === sub.id
                          ? 'bg-champagne text-emeraldDeep'
                          : 'border border-champagne/30 bg-white text-graphite-muted hover:text-emeraldDeep'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}

              {(guestSubView === 'rsvp' || !guestTablesEnabled) && <GuestsManagerTab event={ev} />}
              {guestTablesEnabled && guestSubView === 'tables' && (
                <TablesManagerTab eventId={ev.id} />
              )}
              {guestTablesEnabled && guestSubView === 'checkin' && <CheckInTab eventId={ev.id} />}
            </div>
          )}

          {/* MÓDULO: AUREVIA SOCIAL (ÚNICA SECCIÓN OFICIAL CON CÁMARA Y MARCOS INCLUIDOS) */}
          {moduleTab === 'social' && socialEnabled && (
            <Card className="p-5 sm:p-7">
              <AureviaSocialStudioPanel
                eventId={ev.id}
                slug={draftSlug}
                config={draftConfig}
                onChange={handleConfigChange}
                mode="studio"
                enabledModules={buildSynchronizedModules(draftConfig)}
                signedUrls={signedUrls}
                onSaveDraft={(cfg) => saveDraftMutation.mutateAsync(cfg)}
                onSignedUrlAdded={(path, url) =>
                  setSignedUrls((prev) => ({ ...prev, [path]: url }))
                }
              />
            </Card>
          )}

          {/* MÓDULO: AUREVIA PLAY */}
          {moduleTab === 'play' && (
            <Card className="space-y-5 p-5 sm:p-7">
              <PlayAdminSettings key={ev.id} slug={ev.slug} isTestEvent={ev.is_test_data} />
              <Button variant="outline" onClick={() => { setMainGroup('delivery'); setDeliverySubView('links'); }}>Autorizar cliente</Button>
            </Card>
          )}

          {/* MÓDULO: AUREVIA LIVE */}
          {moduleTab === 'live' && liveEnabled && (
            <Card className="space-y-5 p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                    Aurevia Live · Proyección Audiovisual 16:9
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-bold text-emeraldDeep sm:text-3xl">
                    Centro de Control y Pantalla Gigante
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-graphite-muted">
                    Administra en tiempo real las escenas proyectadas en el salón: presentación de fotografías aprobadas, mosaico en vivo, libro de dedicatorias, código QR de participación y anuncios especiales.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Link to={`/admin/events/${ev.id}/live`}>
                    <Button variant="primary" size="sm">
                      <MonitorPlay className="h-4 w-4" />
                      Abrir Control Center Live
                    </Button>
                  </Link>

                  <Link to={`/live/${encodeURIComponent(draftSlug || ev.slug)}`} target="_blank">
                    <Button variant="outline" size="sm">
                      <span>Abrir Pantalla 16:9</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
       * GRUPO 3: ENTREGA DEL EVENTO (ENLACES, QR, SEGURIDAD, ARCHIVOS Y VERSIONES)
       * ═══════════════════════════════════════════════════════════════════════ */}
      {mainGroup === 'delivery' && user && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'links', label: '1. Enlaces y códigos QR' },
                  { id: 'security', label: '2. Seguridad y PIN' },
                  { id: 'assets', label: '3. Archivos privados' },
                  { id: 'versions', label: '4. Historial de versiones' },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setDeliverySubView(sub.id)}
                  className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    deliverySubView === sub.id
                      ? 'bg-emeraldDeep text-ivory'
                      : 'border border-champagne/35 bg-white text-emeraldDeep hover:border-champagne'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => void copyPublicUrl()}>
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-[#876637]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedLink ? 'Enlace copiado' : 'Copiar invitación'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowQrModal(true)}>
                <QrCode className="h-3.5 w-3.5" />
                QR Invitación
              </Button>
            </div>
          </div>

          {deliverySubView === 'links' && (
            <div className="space-y-5">
              <Card className="p-5 sm:p-7">
                <LinkStudioPanel
                  hideLegacyPlay
                  eventId={ev.id}
                  userId={user.id}
                  slug={draftSlug}
                  onSlugChange={(nextSlug) => {
                    setDraftSlug(nextSlug);
                    setIsDirty(true);
                  }}
                  config={draftConfig}
                  onChange={handleConfigChange}
                  enabledModules={buildSynchronizedModules(draftConfig)}
                  signedUrls={signedUrls}
                  onSignedUrlAdded={(path, url) =>
                    setSignedUrls((prev) => ({ ...prev, [path]: url }))
                  }
                />
              </Card>

              {/* Gestión verificada de acceso al portal «Mi celebración» */}
              <Card className="p-5 sm:p-7">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#9A7842]">
                      Mi celebración
                    </p>
                    <h2 className="mt-0.5 font-serif text-2xl font-bold text-[#202227]">
                      Acceso al portal del cliente
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#545963]">
                      Autoriza el correo electrónico de tu cliente para que pueda gestionar su celebración de manera privada.
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const url = `${window.location.origin}/mi-celebracion/${ev.slug}`;
                        void navigator.clipboard.writeText(url);
                        setCopiedClientPortal(true);
                        window.setTimeout(() => setCopiedClientPortal(false), 2000);
                      }}
                    >
                      {copiedClientPortal ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedClientPortal ? 'Enlace copiado' : 'Copiar enlace del cliente'}
                    </Button>
                    <a
                      href={`/mi-celebracion/${ev.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D7DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#202227] transition hover:border-[#C5A572] hover:bg-[#FAF7F2]"
                    >
                      <span>Abrir portal</span>
                      <ExternalLink className="h-3.5 w-3.5 text-[#9A7842]" />
                    </a>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setClientAccessMsg(null);
                    if (!clientEmailInput.trim()) return;
                    grantClientMutation.mutate({
                      email: clientEmailInput.trim(),
                      clientName: clientNameInput.trim(),
                    });
                  }}
                  className="mt-5 grid gap-3 sm:grid-cols-[1fr_1.2fr_auto] sm:items-end"
                >
                  <Input
                    label="Nombre del cliente"
                    type="text"
                    value={clientNameInput}
                    onChange={(e) => setClientNameInput(e.target.value)}
                    placeholder="Ej. Valeria Restrepo"
                  />
                  <Input
                    label="Correo electrónico del cliente"
                    type="email"
                    required
                    value={clientEmailInput}
                    onChange={(e) => setClientEmailInput(e.target.value)}
                    placeholder="cliente@ejemplo.com"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={grantClientMutation.isPending}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Autorizar y enviar invitación
                  </Button>
                </form>

                {clientAccessMsg && (
                  <div
                    className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                      clientAccessMsg.tone === 'ok'
                        ? 'border-[#C5A572]/60 bg-[#FAF4EA] text-[#202227]'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {clientAccessMsg.text}
                  </div>
                )}

                <div className="mt-5 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#545963]">
                    Clientes autorizados en este evento ({(clientAccessQuery.data ?? []).length})
                  </p>
                  {clientAccessQuery.isLoading ? (
                    <p className="text-xs text-[#666B75]">Consultando accesos...</p>
                  ) : (clientAccessQuery.data ?? []).length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#D9DCE2] bg-[#FAF7F2]/60 px-4 py-3 text-xs text-[#545963]">
                      Aún no has autorizado clientes para esta celebración. Ingresa el nombre y correo arriba para enviar la invitación privada de activación.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EAECEF] rounded-2xl border border-[#E3E5E9] bg-white">
                      {(clientAccessQuery.data ?? []).map((item) => {
                        const resolvedInviteStatus: ClientInviteDeliveryStatus =
                          item.invite_status ??
                          (item.status === 'revoked'
                            ? 'revoked'
                            : item.email_verified
                              ? 'active'
                              : 'pending_activation');
                        const STATUS_MAP: Record<ClientInviteDeliveryStatus, { label: string; pill: string }> = {
                          pending_send: {
                            label: 'Invitación pendiente de envío',
                            pill: 'border-slate-200 bg-slate-100 text-slate-700',
                          },
                          sent: {
                            label: 'Invitación enviada',
                            pill: 'border-sky-200 bg-sky-50 text-sky-800',
                          },
                          pending_activation: {
                            label: 'Pendiente de activación',
                            pill: 'border-amber-200 bg-amber-50 text-amber-900',
                          },
                          active: {
                            label: 'Cuenta activa',
                            pill: 'border-emerald-200 bg-emerald-50 text-emerald-800',
                          },
                          revoked: {
                            label: 'Acceso revocado',
                            pill: 'border-rose-200 bg-rose-50 text-rose-800',
                          },
                          send_error: {
                            label: 'Error de envío',
                            pill: 'border-rose-300 bg-rose-50 text-rose-800',
                          },
                        };
                        const statusMeta = STATUS_MAP[resolvedInviteStatus];
                        return (
                          <div
                            key={item.id ?? item.user_id ?? item.email}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-[#202227]">
                                  {item.full_name ? `${item.full_name} · ` : ''}
                                  {item.email}
                                </p>
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusMeta.pill}`}
                                >
                                  {statusMeta.label}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#666B75]">
                                Autorizado el{' '}
                                {new Date(item.granted_at).toLocaleDateString('es-CO', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                                {item.invite_sent_at
                                  ? ` · Enviado el ${new Date(item.invite_sent_at).toLocaleDateString('es-CO')}`
                                  : ''}
                                {resolvedInviteStatus === 'revoked' && item.revoked_at
                                  ? ` · Revocado el ${new Date(item.revoked_at).toLocaleDateString('es-CO')}`
                                  : ''}
                              </p>
                              {resolvedInviteStatus === 'send_error' && item.invite_error && (
                                <p className="mt-1 text-[11px] font-medium text-rose-700">
                                  Detalle: {item.invite_error}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {resolvedInviteStatus !== 'active' && resolvedInviteStatus !== 'revoked' && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  isLoading={grantClientMutation.isPending}
                                  onClick={() =>
                                    grantClientMutation.mutate({
                                      email: item.email,
                                      clientName: item.full_name,
                                      resend: true,
                                    })
                                  }
                                >
                                  <RefreshCw className="h-3.5 w-3.5 text-[#9A7842]" />
                                  Reenviar invitación
                                </Button>
                              )}
                              {resolvedInviteStatus === 'revoked' ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  isLoading={grantClientMutation.isPending}
                                  onClick={() =>
                                    grantClientMutation.mutate({
                                      email: item.email,
                                      clientName: item.full_name,
                                    })
                                  }
                                >
                                  <ShieldCheck className="h-3.5 w-3.5 text-[#9A7842]" />
                                  Reautorizar
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  isLoading={revokeClientMutation.isPending}
                                  onClick={() =>
                                    revokeClientMutation.mutate({
                                      userId: item.user_id,
                                      email: item.email,
                                      accessId: item.id,
                                    })
                                  }
                                  className="border-red-200 text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Revocar acceso
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </Card>

            </div>
          )}

          {deliverySubView === 'security' && (
            <Card className="p-6 sm:p-8">
              <div className="mb-4 flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-emeraldDeep" />
                <h2 className="font-serif text-2xl font-bold text-emeraldDeep">
                  Control de Acceso para Invitados
                </h2>
              </div>
              <p className="mb-5 text-xs leading-relaxed text-graphite-muted">
                Estado actual:{' '}
                <strong className="text-emeraldDeep">
                  {ev.require_guest_pin
                    ? 'PIN obligatorio para invitados'
                    : 'Acceso mediante enlace público con validación anónima'}
                </strong>
                . El PIN se almacena con hash SHA-256 en <code className="font-mono">event_security_settings</code>.
              </p>

              <div className="mb-5 grid max-w-xl gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={pinMutation.isPending || !ev.require_guest_pin}
                  onClick={() => pinMutation.mutate(null)}
                  className={`rounded-2xl border p-4 text-left transition ${!ev.require_guest_pin ? 'border-emeraldDeep bg-emeraldDeep/5' : 'border-gray-200 hover:border-emeraldDeep/40'}`}
                >
                  <span className="block text-sm font-semibold text-emeraldDeep">Acceso libre</span>
                  <span className="mt-1 block text-xs text-graphite-muted">Enlace o QR, sin PIN para visualizar.</span>
                </button>
                <button
                  type="button"
                  onClick={() => document.getElementById('event-access-pin')?.focus()}
                  className={`rounded-2xl border p-4 text-left transition ${ev.require_guest_pin ? 'border-emeraldDeep bg-emeraldDeep/5' : 'border-gray-200 hover:border-emeraldDeep/40'}`}
                >
                  <span className="block text-sm font-semibold text-emeraldDeep">Acceso privado</span>
                  <span className="mt-1 block text-xs text-graphite-muted">Solicita el PIN que configures abajo.</span>
                </button>
              </div>

              <form onSubmit={handlePinSubmit} className="max-w-md space-y-4">
                <Input
                  id="event-access-pin"
                  label="Nuevo PIN del Evento (4 a 12 caracteres)"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Ej. BODA2027"
                  minLength={4}
                  maxLength={12}
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" variant="primary" isLoading={pinMutation.isPending}>
                    <Lock className="h-3.5 w-3.5" />
                    Activar acceso privado
                  </Button>
                  {ev.require_guest_pin && (
                    <Button
                      type="button"
                      variant="outline"
                      isLoading={pinMutation.isPending}
                      onClick={() => pinMutation.mutate(null)}
                    >
                      Quitar PIN
                    </Button>
                  )}
                </div>
                {pinMsg && (
                  <div className="rounded-xl border border-champagne bg-champagne-light/40 px-3.5 py-2 text-xs font-medium text-emeraldDeep">
                    {pinMsg}
                  </div>
                )}
              </form>
            </Card>
          )}

          {deliverySubView === 'assets' && (
            <Card className="p-6 sm:p-8">
              <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-emeraldDeep">
                    Almacenamiento Privado del Evento
                  </h2>
                  <p className="text-xs text-graphite-muted">
                    Bucket <code className="font-mono">aurevia-private</code> con URLs firmadas temporales.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={assetKind}
                    onChange={(e) =>
                      setAssetKind(e.target.value as EventAssetRecord['asset_kind'])
                    }
                    className="rounded-full border border-champagne/40 bg-ivory-soft px-3.5 py-2 text-xs font-semibold text-emeraldDeep"
                  >
                    <option value="hero_cover">Portada Hero</option>
                    <option value="brand_logo">Monograma / Logo</option>
                    <option value="gallery_image">Foto de Galería</option>
                    <option value="invitation_pdf">Invitación PDF</option>
                  </select>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-bold uppercase tracking-wider text-ivory hover:bg-emeraldDeep-soft">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadMutation.isPending ? 'Subiendo...' : 'Subir Archivo'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {assetError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                  {assetError}
                </div>
              )}

              {assetsQuery.isLoading ? (
                <p className="text-xs text-graphite-muted">Generando URLs firmadas...</p>
              ) : (assetsQuery.data ?? []).length === 0 ? (
                <div className="rounded-xl border border-dashed border-champagne/50 bg-ivory-soft p-8 text-center">
                  <ImageIcon className="mx-auto mb-2 h-8 w-8 text-champagne" />
                  <p className="text-xs text-graphite-muted">
                    Aún no hay archivos privados cargados.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(assetsQuery.data ?? []).map((asset) => (
                    <div
                      key={asset.id}
                      className="overflow-hidden rounded-xl border border-champagne/35 bg-ivory-soft"
                    >
                      {asset.mime_type.startsWith('image/') && asset.signedUrl ? (
                        <img
                          src={asset.signedUrl}
                          alt={asset.asset_kind}
                          className="h-40 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-40 items-center justify-center bg-emeraldDeep/5 text-xs font-bold text-emeraldDeep">
                          PDF · {(asset.file_size / 1024).toFixed(0)} KB
                        </div>
                      )}
                      <div className="flex items-center justify-between p-3">
                        <div>
                          <p className="text-xs font-bold text-emeraldDeep">{asset.asset_kind}</p>
                          <p className="text-[10px] text-graphite-muted">{asset.mime_type}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteAssetMutation.mutate(asset)}
                          className="text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {deliverySubView === 'versions' && (
            <Card className="p-6 sm:p-8">
              <div className="mb-4 flex items-center gap-2">
                <History className="h-5 w-5 text-emeraldDeep" />
                <h2 className="font-serif text-2xl font-bold text-emeraldDeep">
                  Historial de Versionado
                </h2>
              </div>

              {versionsQuery.isLoading ? (
                <p className="text-xs text-graphite-muted">Cargando historial...</p>
              ) : (versionsQuery.data ?? []).length === 0 ? (
                <p className="text-xs text-graphite-muted">
                  Guarda o publica un cambio para registrar la primera versión en PostgreSQL.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {(versionsQuery.data ?? []).map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-champagne/30 bg-ivory-soft px-4 py-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <Badge
                          tone={
                            v.action === 'publish'
                              ? 'emerald'
                              : v.action === 'unpublish'
                                ? 'rose'
                                : 'champagne'
                          }
                        >
                          v{v.version_number} · {v.action}
                        </Badge>
                        <span className="font-medium text-emeraldDeep">
                          {new Date(v.created_at).toLocaleString('es-ES')}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setDraftConfig(resolveInvitationConfig(ev, v.config_snapshot));
                          setIsDirty(true);
                          setMainGroup('design');
                          setBanner({
                            tone: 'ok',
                            text: `Versión v${v.version_number} restaurada en el borrador local. Guarda o publica para aplicarla.`,
                          });
                        }}
                      >
                        Cargar en Borrador
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {showDuplicate && (
        <DuplicateEventModal
          sourceEvent={ev}
          isSubmitting={duplicateMutation.isPending}
          onClose={() => setShowDuplicate(false)}
          onConfirm={async (newSlug, newTitle) => {
            await duplicateMutation.mutateAsync({ newSlug, newTitle });
          }}
        />
      )}

      {showQrModal && (
        <EventQrModal
          title={draftConfig.title}
          slug={draftSlug || ev.slug}
          onClose={() => setShowQrModal(false)}
        />
      )}
    </AdminLayout>
  );
}

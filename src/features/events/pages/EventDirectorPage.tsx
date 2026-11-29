import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Globe,
  GlobeLock,
  History,
  Image as ImageIcon,
  Lock,
  QrCode,
  Save,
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
import { EventVisualEditor } from '@/features/editor/EventVisualEditor';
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
import { PlayV2StudioPanel } from '@/features/play-v2/components/PlayV2StudioPanel';
import {
  invitationConfigSchema,
  resolveInvitationConfig,
  type InvitationConfig,
} from '@/types/template.types';
import type { EventAssetRecord } from '@/types/event.types';

type DirectorTab =
  | 'editor'
  | 'delivery'
  | 'guests'
  | 'tables'
  | 'checkin'
  | 'memories'
  | 'security'
  | 'assets'
  | 'versions';

export function EventDirectorPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<DirectorTab>('editor');
  const [playFocusTick, setPlayFocusTick] = useState<number>(() =>
    searchParams.get('tab') === 'play' ? 1 : 0,
  );
  const [draftConfig, setDraftConfig] = useState<InvitationConfig | null>(null);
  const [draftSlug, setDraftSlug] = useState<string>('');
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState(false);

  const [showDuplicate, setShowDuplicate] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const [pinInput, setPinInput] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);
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
    enabled: Boolean(eventId) && activeTab === 'assets',
  });

  const versionsQuery = useQuery({
    queryKey: ['events', 'versions', eventId],
    queryFn: () => listEventConfigVersions(eventId!),
    enabled: Boolean(eventId) && activeTab === 'versions',
  });

  useEffect(() => {
    const ev = eventQuery.data;
    if (!ev) return;

    let resolved = resolveInvitationConfig(ev, ev.draft_config);
    // Consistencia comercial (Sección 5): si el evento tiene enabled_modules.games === false,
    // no activar Aurevia Play por configuraciones residuales previas a la unificación.
    if (ev.enabled_modules?.games === false && resolved.playV2?.enabled) {
      resolved = {
        ...resolved,
        playV2: {
          ...resolved.playV2,
          enabled: false,
        },
      };
    }
    setDraftConfig(resolved);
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

  useEffect(() => {
    if (searchParams.get('tab') === 'play') {
      setActiveTab('editor');
      setPlayFocusTick((n) => n + 1);
      const next = new URLSearchParams(searchParams);
      next.delete('tab');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const saveDraftMutation = useMutation({
    mutationFn: async (overrideCfg?: InvitationConfig) => {
      const cfgToValidate = overrideCfg ?? draftConfig;
      if (!eventId || !cfgToValidate) throw new Error('Configuración no cargada.');
      const validated = invitationConfigSchema.safeParse(cfgToValidate);
      if (!validated.success) {
        throw new Error(validated.error.issues[0]?.message ?? 'Configuración de invitación inválida.');
      }
      const currentModules = eventQuery.data?.enabled_modules ?? {
        rsvp: true,
        tables: true,
        gallery: true,
        guestbook: true,
        big_screen: false,
        games: false,
      };
      return saveEventDraft(
        eventId,
        validated.data,
        {
          slug: draftSlug,
          enabled_modules: {
            ...currentModules,
            games: Boolean(validated.data.playV2?.enabled),
          },
        },
        true,
      );
    },
    onSuccess: async () => {
      setIsDirty(false);
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      setBanner({
        tone: 'ok',
        text: 'Borrador guardado. Los cambios no afectarán la invitación pública hasta que presiones Publicar.',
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
      const currentModules = eventQuery.data?.enabled_modules ?? {
        rsvp: true,
        tables: true,
        gallery: true,
        guestbook: true,
        big_screen: false,
        games: false,
      };
      await saveEventDraft(
        eventId,
        validated.data,
        {
          slug: draftSlug,
          enabled_modules: {
            ...currentModules,
            games: Boolean(validated.data.playV2?.enabled),
          },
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
        text: `Invitación publicada (v${updated.published_version}). Ya está visible en /e/${updated.slug}.`,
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
        text: 'Invitación despublicada. Los invitados externos ya no pueden acceder al enlace público.',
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
          Cargando Director y Editor Visual...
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
          Inicializando Editor Visual...
        </Card>
      </AdminLayout>
    );
  }

  const ev = eventQuery.data;
  const isPublished = ev.status === 'published' || ev.status === 'live';

  async function copyPublicUrl() {
    await navigator.clipboard.writeText(`${window.location.origin}/e/${ev.slug}`);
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
      {/* Cabecera & Barra de Publicación */}
      <div className="mb-5 flex flex-col justify-between gap-4 border-b border-champagne/30 pb-5 lg:flex-row lg:items-center">
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emeraldDeep hover:text-champagne-dark"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Todos los Eventos
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-3xl font-bold text-emeraldDeep">{draftConfig.title}</h1>
            <Badge tone={isPublished ? 'emerald' : 'slate'}>
              {isPublished ? `Publicado v${ev.published_version}` : 'Borrador'}
            </Badge>
            {ev.is_test_data && <Badge tone="amber">TEST</Badge>}
            {isDirty && <Badge tone="rose">Sin guardar</Badge>}
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-graphite-muted">
            UUID: {ev.id} · /e/{ev.slug}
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
            Guardar Borrador
          </Button>

          <Link to={`/admin/events/${ev.id}/preview`} target="_blank">
            <Button variant="outline" size="sm">
              <Eye className="h-3.5 w-3.5" />
              Vista Previa Privada
            </Button>
          </Link>

          {isPublished ? (
            <Button
              variant="outline"
              size="sm"
              isLoading={unpublishMutation.isPending}
              onClick={() => unpublishMutation.mutate()}
            >
              <GlobeLock className="h-3.5 w-3.5" />
              Despublicar
            </Button>
          ) : null}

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
            {isPublished ? 'Publicar Cambios' : 'Publicar Invitación'}
          </Button>

          <Button variant="outline" size="sm" onClick={() => void copyPublicUrl()}>
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLink ? 'Copiado' : 'Enlace'}
          </Button>

          <Button variant="outline" size="sm" onClick={() => setShowQrModal(true)}>
            <QrCode className="h-3.5 w-3.5" />
            QR
          </Button>

          <Button
            variant="champagne"
            size="sm"
            onClick={() => {
              setActiveTab('editor');
              setPlayFocusTick((n) => n + 1);
            }}
          >
            AUREVIA PLAY
          </Button>

          <Link to={`/admin/events/${ev.id}/live`}>
            <Button variant="primary" size="sm">
              Control Center LIVE
            </Button>
          </Link>

          <Button variant="outline" size="sm" onClick={() => setShowDuplicate(true)}>
            <Copy className="h-3.5 w-3.5" />
            Duplicar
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
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {banner && (
        <div
          className={`mb-5 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            banner.tone === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Pestañas principales del Director */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'editor', label: 'Editor Visual & Plantillas' },
            { id: 'delivery', label: 'Entrega del evento' },
            { id: 'guests', label: 'Invitados & RSVP' },
            { id: 'tables', label: 'Mesas' },
            { id: 'checkin', label: 'Check-in / Recepción' },
            { id: 'memories', label: 'Memories & QR' },
            { id: 'security', label: 'Seguridad & PIN' },
            { id: 'assets', label: 'Archivos Privados (Storage)' },
            { id: 'versions', label: 'Historial de Versiones' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              activeTab === tab.id
                ? 'bg-emeraldDeep text-ivory'
                : 'border border-champagne/30 bg-white text-graphite-muted hover:text-emeraldDeep'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: EDITOR VISUAL SPLIT-SCREEN */}
      {activeTab === 'editor' && user && (
        <EventVisualEditor
          eventId={ev.id}
          userId={user.id}
          slug={draftSlug}
          onSlugChange={(nextSlug) => {
            setDraftSlug(nextSlug);
            setIsDirty(true);
          }}
          config={draftConfig}
          onChange={(next) => {
            setDraftConfig(next);
            setIsDirty(true);
          }}
          signedUrls={signedUrls}
          enabledModules={{
            ...ev.enabled_modules,
            games: Boolean(draftConfig.playV2?.enabled),
          }}
          focusPlayRequestTick={playFocusTick}
          isDirty={isDirty}
          onSaveDraft={(cfg) => saveDraftMutation.mutate(cfg)}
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

      {/* TAB: ENTREGA COMERCIAL DEL EVENTO (FASE 9 — SECCIÓN 24) */}
      {activeTab === 'delivery' && (
        <Card className="p-5 sm:p-7">
          <PlayV2StudioPanel
            config={draftConfig}
            onChange={(next) => {
              setDraftConfig(next);
              setIsDirty(true);
            }}
            mode="studio"
            slug={draftSlug}
            enabledModules={{
              ...ev.enabled_modules,
              games: Boolean(draftConfig.playV2?.enabled),
            }}
            isDirty={isDirty}
            onSaveDraft={(cfg) => saveDraftMutation.mutate(cfg)}
            initialSection="delivery"
          />
        </Card>
      )}

      {/* TAB: INVITADOS & RSVP */}
      {activeTab === 'guests' && <GuestsManagerTab event={ev} />}

      {/* TAB: MESAS */}
      {activeTab === 'tables' && <TablesManagerTab eventId={ev.id} />}

      {/* TAB: CHECK-IN */}
      {activeTab === 'checkin' && <CheckInTab eventId={ev.id} />}

      {/* TAB: MEMORIES & QR */}
      {activeTab === 'memories' && (
        <Card className="p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-bold text-emeraldDeep">
                AUREVIA MEMORIES · Recuerdos & Material QR
              </h2>
              <p className="text-xs text-graphite-muted">
                Gestiona la galería colaborativa, moderación de dedicatorias, álbum privado y material imprimible.
              </p>
            </div>
            <Link
              to={`/e/${ev.slug}/memories`}
              target="_blank"
              className="rounded-full border border-emeraldDeep/25 bg-ivory-soft px-4 py-2 text-xs font-semibold text-emeraldDeep hover:bg-champagne-light/40"
            >
              Abrir Portal Móvil (/e/{ev.slug}/memories) →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to={`/admin/events/${ev.id}/media`}
              className="rounded-2xl border border-champagne/35 bg-ivory-soft p-5 transition hover:border-emeraldDeep"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-champagne-dark">
                Moderación & Cuotas
              </p>
              <h3 className="mt-1 font-serif text-lg font-bold text-emeraldDeep">
                Galería y Config.
              </h3>
              <p className="mt-1 text-xs text-graphite-muted">
                Aprobar/rechazar por lotes, cuotas de almacenamiento y limpieza.
              </p>
            </Link>

            <Link
              to={`/admin/events/${ev.id}/messages`}
              className="rounded-2xl border border-champagne/35 bg-ivory-soft p-5 transition hover:border-emeraldDeep"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-champagne-dark">
                Libro Digital
              </p>
              <h3 className="mt-1 font-serif text-lg font-bold text-emeraldDeep">
                Dedicatorias
              </h3>
              <p className="mt-1 text-xs text-graphite-muted">
                Moderar mensajes, ver firmas manuscritas y exportar CSV/PDF.
              </p>
            </Link>

            <Link
              to={`/admin/events/${ev.id}/album`}
              className="rounded-2xl border border-champagne/35 bg-ivory-soft p-5 transition hover:border-emeraldDeep"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-champagne-dark">
                Anfitriones
              </p>
              <h3 className="mt-1 font-serif text-lg font-bold text-emeraldDeep">
                Álbum Privado
              </h3>
              <p className="mt-1 text-xs text-graphite-muted">
                Favoritas, estadísticas finales, descarga ZIP por lotes y PDF.
              </p>
            </Link>

            <Link
              to={`/admin/events/${ev.id}/printables`}
              className="rounded-2xl border border-champagne/35 bg-ivory-soft p-5 transition hover:border-emeraldDeep"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-champagne-dark">
                Impresión & Pantallas
              </p>
              <h3 className="mt-1 font-serif text-lg font-bold text-emeraldDeep">
                Material QR
              </h3>
              <p className="mt-1 text-xs text-graphite-muted">
                Centros de mesa 4×Carta, cartel bienvenida y pantalla 16:9.
              </p>
            </Link>
          </div>
        </Card>
      )}

      {/* TAB 2: SEGURIDAD & PIN */}
      {activeTab === 'security' && (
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

          <form onSubmit={handlePinSubmit} className="max-w-md space-y-4">
            <Input
              label="Nuevo PIN del Evento (4 a 12 caracteres)"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Ej. BODA2026"
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" isLoading={pinMutation.isPending}>
                <Lock className="h-3.5 w-3.5" />
                Activar / Cambiar PIN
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

      {/* TAB 3: ARCHIVOS PRIVADOS */}
      {activeTab === 'assets' && (
        <Card className="p-6 sm:p-8">
          <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-serif text-2xl font-bold text-emeraldDeep">
                Almacenamiento Privado del Evento
              </h2>
              <p className="text-xs text-graphite-muted">
                Bucket <code className="font-mono">aurevia-private</code> (<code className="font-mono">public = false</code>) con URLs firmadas temporales.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={assetKind}
                onChange={(e) => setAssetKind(e.target.value as EventAssetRecord['asset_kind'])}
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
              <p className="text-xs text-graphite-muted">Aún no hay archivos privados cargados.</p>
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

      {/* TAB 4: HISTORIAL DE VERSIONES */}
      {activeTab === 'versions' && (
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
                    <Badge tone={v.action === 'publish' ? 'emerald' : v.action === 'unpublish' ? 'rose' : 'champagne'}>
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
                      setActiveTab('editor');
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
          slug={ev.slug}
          onClose={() => setShowQrModal(false)}
        />
      )}
    </AdminLayout>
  );
}

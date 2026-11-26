import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Lock,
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
import {
  deleteEvent,
  deletePrivateEventAsset,
  duplicateEvent,
  getEventById,
  listEventAssetsWithSignedUrls,
  setEventAccessPin,
  updateEvent,
  uploadPrivateEventAsset,
} from '@/features/events/api/eventsApi';
import { DuplicateEventModal } from '@/features/events/components/DuplicateEventModal';
import { EventForm } from '@/features/events/components/EventForm';
import type {
  EnabledModules,
  EventAssetRecord,
  EventFormValues,
  ThemeConfig,
} from '@/types/event.types';

type DirectorTab = 'general' | 'security' | 'assets' | 'modules';

export function EventDirectorPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<DirectorTab>('general');
  const [showDuplicate, setShowDuplicate] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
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

  const updateMutation = useMutation({
    mutationFn: ({
      values,
      theme,
      modules,
    }: {
      values: EventFormValues;
      theme: ThemeConfig;
      modules: EnabledModules;
    }) =>
      updateEvent(eventId!, {
        title: values.title,
        subtitle: values.subtitle,
        slug: values.slug,
        event_type: values.event_type,
        status: values.status,
        event_date: values.event_date ? new Date(values.event_date).toISOString() : null,
        timezone: values.timezone,
        venue_name: values.venue_name,
        venue_address: values.venue_address,
        maps_url: values.maps_url,
        dress_code: values.dress_code,
        theme_config: theme,
        enabled_modules: modules,
        is_test_data: values.is_test_data,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      setSaveBanner('Cambios guardados en PostgreSQL.');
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
      await queryClient.invalidateQueries({ queryKey: ['events'] });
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
          Cargando Director del Evento...
        </Card>
      </AdminLayout>
    );
  }

  const ev = eventQuery.data;
  if (!ev) {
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
      {/* Cabecera del Director */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emeraldDeep hover:text-champagne-dark"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Todos los Eventos
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-3xl font-bold text-emeraldDeep">{ev.title}</h1>
            <Badge tone={ev.status === 'live' ? 'emerald' : 'champagne'}>{ev.status}</Badge>
            {ev.is_test_data && <Badge tone="amber">TEST</Badge>}
          </div>
          <p className="mt-1 font-mono text-[11px] text-graphite-muted">
            UUID: {ev.id} · Slug: /e/{ev.slug}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to={`/e/${ev.slug}`} target="_blank">
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Probar Ruta Invitado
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
              if (window.confirm(`¿Eliminar definitivamente "${ev.title}"? Esta acción no se puede deshacer.`)) {
                deleteMutation.mutate();
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Eliminar
          </Button>
        </div>
      </div>

      {/* Pestañas del Director Administrativo */}
      <div className="mb-6 flex gap-2 overflow-x-auto border-b border-champagne/30 pb-2">
        {(
          [
            { id: 'general', label: 'Configuración & Diseño' },
            { id: 'security', label: 'Seguridad & PIN' },
            { id: 'assets', label: 'Archivos Privados (Signed URL)' },
            { id: 'modules', label: 'Mapa de Módulos MVP' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              activeTab === tab.id
                ? 'bg-emeraldDeep text-ivory'
                : 'bg-white text-graphite-muted hover:text-emeraldDeep'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {saveBanner && (
        <div className="mb-5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {saveBanner}
        </div>
      )}

      {/* TAB 1: GENERAL */}
      {activeTab === 'general' && (
        <Card className="p-6 sm:p-8">
          <EventForm
            initialValues={{
              title: ev.title,
              subtitle: ev.subtitle,
              slug: ev.slug,
              event_type: ev.event_type,
              status: ev.status,
              event_date: ev.event_date,
              timezone: ev.timezone,
              venue_name: ev.venue_name,
              venue_address: ev.venue_address,
              maps_url: ev.maps_url,
              dress_code: ev.dress_code,
              is_test_data: ev.is_test_data,
            }}
            initialTheme={ev.theme_config}
            initialModules={ev.enabled_modules}
            submitLabel="Guardar Cambios"
            isSubmitting={updateMutation.isPending}
            onSubmit={async (values, theme, modules) => {
              setSaveBanner(null);
              await updateMutation.mutateAsync({ values, theme, modules });
            }}
          />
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
              {ev.require_guest_pin ? 'PIN obligatorio para invitados' : 'Acceso por enlace / slug con sesión anónima validada'}
            </strong>
            . El PIN se almacena con hash SHA-256 en la tabla privada{' '}
            <code className="font-mono">event_security_settings</code> y nunca se expone al navegador.
          </p>

          <form onSubmit={handlePinSubmit} className="max-w-md space-y-4">
            <Input
              label="Nuevo PIN del Evento (4 a 12 caracteres)"
              type="text"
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
                Bucket <code className="font-mono">aurevia-private</code> (<code className="font-mono">public = false</code>). Cada archivo se visualiza mediante URL firmada temporal.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={assetKind}
                onChange={(e) => setAssetKind(e.target.value as EventAssetRecord['asset_kind'])}
                className="rounded-full border border-champagne/40 bg-ivory-soft px-3.5 py-2 text-xs font-semibold text-emeraldDeep"
              >
                <option value="hero_cover">Portada Hero</option>
                <option value="couple_portrait">Retrato Principal</option>
                <option value="brand_logo">Monograma / Logo</option>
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
                Aún no hay archivos privados cargados para este evento.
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

      {/* TAB 4: ESTADO DEL ROADMAP MODULAR POR FASES */}
      {activeTab === 'modules' && (
        <Card className="p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-bold text-emeraldDeep">
            Arquitectura Modular por Fases
          </h2>
          <p className="mt-1 mb-5 text-xs text-graphite-muted">
            Estado transparente de implementación de los módulos MVP para este evento:
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { name: 'Autenticación, Dashboard, CRUD & RLS', phase: 'Fase 1 · Activo', active: true },
              { name: 'Motor de Plantillas & Invitado Anónimo', phase: 'Fase 2 · Base lista', active: false },
              { name: 'Confirmación RSVP & Gestión de Mesas', phase: 'Fase 3 · Pendiente', active: false },
              { name: 'Galería Moderada & Libro de Dedicatorias', phase: 'Fase 4 · Pendiente', active: false },
              { name: 'Pantalla Gigante Realtime & Motor de Juegos', phase: 'Fase 5 · Pendiente', active: false },
            ].map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-xl border border-champagne/35 bg-ivory-soft p-4"
              >
                <span className="text-xs font-bold text-emeraldDeep">{item.name}</span>
                <Badge tone={item.active ? 'emerald' : 'slate'}>{item.phase}</Badge>
              </div>
            ))}
          </div>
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
    </AdminLayout>
  );
}

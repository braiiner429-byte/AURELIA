/**
 * ClientCelebrationPortalPage — Portal Privado «Mi celebración»
 * Ruta oficial: /mi-celebracion/:eventSlug
 * - Eventos reales: autenticación obligatoria con Supabase Auth (correo confirmado + asignación
 *   verificada en `event_client_access`), cero credenciales en URL/localStorage.
 * - Estructura simplificada en 3 secciones: Resumen · Mis invitados (RSVP real) · Mis juegos.
 * - Usa el editor sencillo de Aurevia Play guardando exclusivamente campos autorizados
 *   mediante `save_client_celebration_play_draft` con bloqueo transaccional y control de conflictos.
 * - Conserva intacta únicamente la demostración aislada `valeria-alejandro`.
 */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Gamepad2,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  User as UserIcon,
  Users,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/features/auth/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePageSeo } from '@/lib/seo';
import type { InvitationConfig } from '@/types/template.types';
import {
  getClientCelebrationPortal,
  saveClientCelebrationPlayDraft,
  type ClientPortalGuestRow,
} from '../clientPortalApi';
import { PlayAutoClientEditor } from '../components/PlayAutoClientEditor';
import { getPlaySettings, PlayContentEditor } from '@/features/play-individual/PlayOperations';
import { SignatureMonogramCrest } from '../components/SignaturePrimitives';
import {
  saveLocalManagedEvent,
  useLocalEventBySlugOrId,
} from '../localEventStore';
import { resolvePlayV2Theme } from '../themeAdapter';
import { createDefaultPlayV2Config } from '../types';

type ClientPortalTab = 'resumen' | 'mis_invitados' | 'mis_juegos';
type RsvpFilter = 'all' | 'confirmed' | 'pending' | 'partial' | 'declined';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

export function ClientCelebrationPortalPage() {
  usePageSeo({ title: 'Mi celebración · Portal Privado Aurevia', noindex: true });
  const { eventSlug = '' } = useParams<{ eventSlug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const {
    user,
    isLoading: authLoading,
    isAdminAuthorized,
    isVerifiedClientUser,
    signInWithEmail,
    signUpClientAccount,
    signOut,
  } = useAuth();

  const cleanSlug = eventSlug.trim().toLowerCase();
  const isIsolatedDemoSlug = cleanSlug === 'valeria-alejandro';

  const [activeTab, setActiveTab] = useState<ClientPortalTab>('resumen');
  const [draftConfig, setDraftConfig] = useState<InvitationConfig | null>(null);
  const [expectedUpdatedAt, setExpectedUpdatedAt] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSavingGames, setIsSavingGames] = useState(false);
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Búsqueda y filtros de RSVP real
  const [rsvpSearch, setRsvpSearch] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState<RsvpFilter>('all');

  // Estado de inicio de sesión / creación de cuenta de cliente en el portal
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  /* ───────────────────────────────────────────────────────────────────────────
   * A. MODO DEMOSTRACIÓN LOCAL AISLADA (EXCLUSIVO PARA `valeria-alejandro`)
   * ─────────────────────────────────────────────────────────────────────────── */
  const demoLocalEvent = useLocalEventBySlugOrId(isIsolatedDemoSlug ? cleanSlug : undefined);
  const demoTokenFromUrl = searchParams.get('k') ?? '';
  const [demoKeyInput, setDemoKeyInput] = useState('');

  useEffect(() => {
    if (isIsolatedDemoSlug && demoLocalEvent) {
      setDraftConfig(demoLocalEvent.config);
      setIsDirty(false);
    }
  }, [demoLocalEvent?.id, demoLocalEvent?.updatedAtIso, isIsolatedDemoSlug]);

  /* ───────────────────────────────────────────────────────────────────────────
   * B. MODO OFICIAL EN SERVIDOR (SUPABASE AUTH + EVENT_CLIENT_ACCESS)
   * ─────────────────────────────────────────────────────────────────────────── */
  const canQueryRemotePortal = Boolean(
    !isIsolatedDemoSlug &&
      isSupabaseConfigured &&
      cleanSlug.length >= 2 &&
      !authLoading &&
      user &&
      !user.is_anonymous &&
      (isAdminAuthorized || isVerifiedClientUser),
  );

  const portalQuery = useQuery({
    queryKey: ['client-celebration-portal', user?.id ?? 'anon', cleanSlug],
    queryFn: () => getClientCelebrationPortal(cleanSlug),
    enabled: canQueryRemotePortal,
    retry: false,
    staleTime: 15_000,
  });

  useEffect(() => {
    if (isIsolatedDemoSlug) return;
    if (!portalQuery.data) {
      setDraftConfig(null);
      setExpectedUpdatedAt(null);
      setIsDirty(false);
      return;
    }
    setDraftConfig(portalQuery.data.config);
    setExpectedUpdatedAt(portalQuery.data.event.updated_at);
    setIsDirty(false);
    setConflictBanner(null);
  }, [isIsolatedDemoSlug, portalQuery.data]);

  // Limpiar borrador local al cerrar o cambiar de usuario
  useEffect(() => {
    if (!isIsolatedDemoSlug && !user) {
      setDraftConfig(null);
      setExpectedUpdatedAt(null);
      setIsDirty(false);
    }
  }, [isIsolatedDemoSlug, user]);

  async function handleClientAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);

    if (!isSupabaseConfigured) {
      setAuthError('Falta configurar la conexión a Supabase.');
      return;
    }

    setAuthSubmitting(true);
    try {
      if (authMode === 'login') {
        await signInWithEmail(authEmail.trim(), authPassword);
      } else {
        if (authName.trim().length < 2) {
          throw new Error('Ingresa tu nombre completo.');
        }
        const redirectUrl =
          typeof window !== 'undefined'
            ? `${window.location.origin}/mi-celebracion/${cleanSlug}`
            : undefined;
        const { needsEmailConfirm } = await signUpClientAccount(
          authEmail.trim(),
          authPassword,
          authName.trim(),
          redirectUrl,
        );
        if (needsEmailConfirm) {
          setAuthInfo(
            'Cuenta creada correctamente. Abre el correo de confirmación que acabamos de enviarte y avísale a tu asesor de Aurevia para vincular tu evento.',
          );
          setAuthMode('login');
        }
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'No fue posible iniciar sesión.',
      );
    } finally {
      setAuthSubmitting(false);
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * RENDERIZADO DE DEMOSTRACIÓN LOCAL AISLADA (`valeria-alejandro`)
   * ═══════════════════════════════════════════════════════════════════════════ */
  if (isIsolatedDemoSlug && demoLocalEvent) {
    const demoCfg = draftConfig ?? demoLocalEvent.config;
    const demoPlay =
      demoCfg.playV2 ??
      createDefaultPlayV2Config(demoCfg.honorees || 'Valeria & Alejandro', demoCfg.title, {
        enabled: true,
      });
    const expectedDemoToken = demoPlay.accessControl?.clientToken;
    const demoAuthorized = demoTokenFromUrl
      ? Boolean(expectedDemoToken && demoTokenFromUrl === expectedDemoToken)
      : isAdminAuthorized;

    if (!demoAuthorized) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3] px-6 py-12">
          <div className="w-full max-w-md rounded-[32px] border border-[#B99A61]/40 bg-white p-8 text-center shadow-lg">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#193B32]/10 text-[#193B32]">
              <Lock className="h-5 w-5" />
            </div>
            <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#B99A61]">
              Demostración Local Aislada · Mi celebración
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-[#193B32]">
              Valeria & Alejandro
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#202320]/75">
              Entorno local de demostración. Ingresa la clave de demostración (
              <code className="font-mono">cl_valeria_alejandro_2027</code>).
            </p>
            <div className="mt-6 space-y-3 text-left">
              <input
                type="password"
                value={demoKeyInput}
                onChange={(e) => setDemoKeyInput(e.target.value)}
                placeholder="cl_valeria_alejandro_2027"
                className="w-full rounded-2xl border border-[#B99A61]/45 bg-[#FAF8F3] px-4 py-3 text-sm outline-none focus:border-[#193B32]"
              />
              <Button
                type="button"
                variant="primary"
                className="w-full"
                onClick={() => {
                  if (demoKeyInput.trim()) setSearchParams({ k: demoKeyInput.trim() });
                }}
              >
                Abrir demostración local
              </Button>
            </div>
          </div>
        </div>
      );
    }

    const demoTheme = resolvePlayV2Theme(demoCfg, demoPlay);
    const demoGuests: ClientPortalGuestRow[] = [
      {
        guest_id: 'dg-1',
        full_name: 'Camila Mendoza',
        group_name: 'Familia Mendoza',
        group_quota: 2,
        attendance_status: 'confirmed',
        group_status: 'confirmed',
        is_minor: false,
        updated_at: new Date().toISOString(),
      },
      {
        guest_id: 'dg-2',
        full_name: 'Andrés Vallejo',
        group_name: 'Familia Mendoza',
        group_quota: 2,
        attendance_status: 'confirmed',
        group_status: 'confirmed',
        is_minor: false,
        updated_at: new Date().toISOString(),
      },
      {
        guest_id: 'dg-3',
        full_name: 'Mariana López',
        group_name: 'Familia López',
        group_quota: 2,
        attendance_status: 'confirmed',
        group_status: 'partial',
        is_minor: false,
        updated_at: new Date().toISOString(),
      },
      {
        guest_id: 'dg-4',
        full_name: 'Santiago López',
        group_name: 'Familia López',
        group_quota: 2,
        attendance_status: 'declined',
        group_status: 'partial',
        is_minor: false,
        updated_at: new Date().toISOString(),
      },
      {
        guest_id: 'dg-5',
        full_name: 'Sofía Pardo',
        group_name: 'Invitación Sofía Pardo',
        group_quota: 1,
        attendance_status: 'pending',
        group_status: 'pending',
        is_minor: false,
        updated_at: new Date().toISOString(),
      },
    ];

    return (
      <PortalContentShell
        isDemoSandbox={true}
        slug={demoLocalEvent.slug}
        title={demoCfg.honorees || demoLocalEvent.title}
        subtitle={demoCfg.title || 'Demostración Local'}
        eventDate={demoCfg.eventDate || null}
        venueName={demoCfg.location.venueName || 'Hacienda Santa Bárbara'}
        eventStatus="published"
        rsvpEnabled={true}
        playEnabled={Boolean(demoPlay.enabled)}
        playEditingLocked={demoPlay.accessControl?.clientEditingAllowed === false}
        lockReason={
          demoPlay.accessControl?.clientEditingAllowed === false
            ? 'Edición bloqueada en configuración de demostración.'
            : null
        }
        config={demoCfg}
        onConfigChange={(next) => {
          setDraftConfig(next);
          setIsDirty(true);
        }}
        isDirty={isDirty}
        isSavingGames={false}
        onSaveGames={(nextCfg) => {
          const saved = saveLocalManagedEvent({
            ...demoLocalEvent,
            config: nextCfg ?? demoCfg,
          });
          setDraftConfig(saved.config);
          setIsDirty(false);
        }}
        guests={demoGuests}
        stats={{
          total_guests: 5,
          confirmed_guests: 3,
          pending_guests: 1,
          declined_guests: 1,
          partial_guests: 2,
          total_groups: 3,
          partial_groups: 1,
        }}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        rsvpSearch={rsvpSearch}
        setRsvpSearch={setRsvpSearch}
        rsvpFilter={rsvpFilter}
        setRsvpFilter={setRsvpFilter}
        copiedInvite={copiedInvite}
        setCopiedInvite={setCopiedInvite}
        theme={demoTheme}
        userEmail={user?.email ?? 'Demostración local'}
        onSignOut={user ? () => void signOut() : undefined}
        conflictBanner={null}
        onReloadRemote={undefined}
      />
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * PANTALLAS DE AUTENTICACIÓN Y VERIFICACIÓN ESTRICTA PARA EVENTOS REALES
   * ═══════════════════════════════════════════════════════════════════════════ */
  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F3] px-6 text-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#B99A61] border-t-[#193B32]" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-[#193B32]">
          Verificando acceso seguro…
        </p>
      </div>
    );
  }

  // 1. Sin sesión autenticada (o sesión anónima de invitado): pedir inicio de sesión o registro de cuenta de cliente
  if (!user || user.is_anonymous) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3] px-4 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#B99A61]/45 bg-white p-7 shadow-lg sm:p-9">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#193B32] text-[#B99A61]">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#B99A61]">
              Mi celebración · Aurevia
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#193B32]">
              Portal privado de anfitriones
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#202320]/75">
              Ingresa con tu correo autorizado para consultar tus confirmaciones de asistencia y personalizar tus juegos.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 rounded-2xl bg-[#FAF8F3] p-1 border border-[#EDE5D8]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`rounded-xl py-2 text-xs font-bold uppercase tracking-wider transition ${
                authMode === 'login'
                  ? 'bg-[#193B32] text-[#FAF8F3] shadow-sm'
                  : 'text-[#585E58] hover:text-[#193B32]'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setAuthError(null);
              }}
              className={`rounded-xl py-2 text-xs font-bold uppercase tracking-wider transition ${
                authMode === 'signup'
                  ? 'bg-[#193B32] text-[#FAF8F3] shadow-sm'
                  : 'text-[#585E58] hover:text-[#193B32]'
              }`}
            >
              Activar mi correo
            </button>
          </div>

          <form onSubmit={handleClientAuthSubmit} className="mt-5 space-y-4">
            {authMode === 'signup' && (
              <div className="relative">
                <Input
                  label="Tu nombre completo"
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Ej. Valeria Restrepo"
                />
                <UserIcon className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-graphite-light" />
              </div>
            )}

            <div className="relative">
              <Input
                label="Correo electrónico"
                type="email"
                required
                autoComplete="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="tu-correo@ejemplo.com"
              />
              <Mail className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-graphite-light" />
            </div>

            <div className="relative">
              <Input
                label="Contraseña"
                type="password"
                required
                minLength={6}
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••"
              />
              <Lock className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-graphite-light" />
            </div>

            {authError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {authError}
              </div>
            )}

            {authInfo && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                {authInfo}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={authSubmitting}
            >
              {authMode === 'login' ? 'Entrar a Mi celebración' : 'Crear cuenta y verificar correo'}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Cuenta creada pero correo aún sin confirmar
  if (!isAdminAuthorized && !isVerifiedClientUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3] px-6 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#B99A61]/45 bg-white p-8 text-center shadow-lg">
          <Mail className="mx-auto h-8 w-8 text-[#B99A61]" />
          <h1 className="mt-3 font-serif text-3xl font-semibold text-[#193B32]">
            Confirma tu correo electrónico
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#202320]/75">
            La cuenta <strong>{user.email}</strong> aún tiene pendiente la verificación de correo.
            Abre el enlace enviado a tu bandeja de entrada y recarga esta página.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button
              type="button"
              variant="primary"
              onClick={() => window.location.reload()}
            >
              Ya confirmé mi correo
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void signOut()}
            >
              Cerrar sesión
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Verificando membresía en servidor
  if (portalQuery.isLoading || (!portalQuery.isError && portalQuery.data && !draftConfig)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F3] px-6 text-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#B99A61] border-t-[#193B32]" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-[#193B32]">
          Abriendo tu celebración…
        </p>
      </div>
    );
  }

  // 4. Acceso denegado / revocado / evento de otro cliente (sin filtrar ningún dato del evento)
  if (portalQuery.isError || !portalQuery.data || !draftConfig) {
    const denied = (portalQuery.error as { code?: string } | null)?.code === '42501';
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3] px-6 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#B99A61]/45 bg-white p-8 text-center shadow-lg">
          <Lock className="mx-auto h-8 w-8 text-[#193B32]" />
          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.26em] text-[#B99A61]">
            {denied ? 'Acceso restringido' : 'No se pudo cargar el portal'}
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#193B32]">
            {denied ? 'Celebración no autorizada para esta cuenta' : 'No fue posible abrir tu celebración'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#202320]/75">
            {denied ? (<>Has iniciado sesión como <strong>{user.email}</strong>, pero esta cuenta aún no tiene acceso activo a este evento (o fue revocado). Solicita a tu asesor de Aurevia autorizar tu correo en Studio.</>) : (<>No pudimos cargar la configuración de tu celebración. Intenta verificar de nuevo. Si el problema continúa, contacta a tu asesor de Aurevia.</>)}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void portalQuery.refetch()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Verificar de nuevo
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => void signOut()}
            >
              <LogOut className="h-3.5 w-3.5" />
              Cambiar de cuenta
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const portal = portalQuery.data;
  const playCfg =
    draftConfig.playV2 ??
    createDefaultPlayV2Config(draftConfig.honorees || portal.event.title, draftConfig.title, {
      enabled: false,
    });
  const theme = resolvePlayV2Theme(draftConfig, playCfg);

  // Regla 10: si no puede verificarse el estado o si está activo/pausado/cerrado, denegar edición
  const strictEditingLocked =
    portal.event.play_editing_locked || portal.event.play_session_status !== 'idle';

  const handleSaveRemoteGames = async (
    nextInvConfig?: InvitationConfig,
    summary = 'Personalización guardada desde Mi celebración',
  ) => {
    if (strictEditingLocked) {
      throw new Error(
        portal.event.lock_reason ||
          'La edición de juegos está bloqueada durante o después de la celebración.',
      );
    }
    const cfgToSave = nextInvConfig ?? draftConfig;
    if (!cfgToSave.playV2) return;

    setIsSavingGames(true);
    setConflictBanner(null);
    try {
      const res = await saveClientCelebrationPlayDraft({
        slug: portal.event.slug,
        expectedUpdatedAt,
        playConfig: cfgToSave.playV2,
        summary,
      });
      setExpectedUpdatedAt(res.updated_at);
      setIsDirty(false);
      await queryClient.invalidateQueries({
        queryKey: ['client-celebration-portal', user.id, cleanSlug],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No fue posible guardar tus juegos.';
      if (msg.includes('CONFLICT:')) {
        setConflictBanner(msg.replace('CONFLICT:', '').trim());
      }
      throw err;
    } finally {
      setIsSavingGames(false);
    }
  };

  return (
    <PortalContentShell
      isDemoSandbox={false}
      slug={portal.event.slug}
      title={draftConfig.honorees || portal.event.title}
      subtitle={portal.event.title}
      eventDate={portal.event.event_date}
      venueName={portal.event.venue_name}
      eventStatus={portal.event.status}
      rsvpEnabled={portal.event.rsvp_enabled}
      playEnabled={portal.event.play_enabled}
      playEditingLocked={strictEditingLocked}
      lockReason={portal.event.lock_reason}
      config={draftConfig}
      onConfigChange={(next) => {
        setDraftConfig(next);
        setIsDirty(true);
      }}
      isDirty={isDirty}
      isSavingGames={isSavingGames}
      onSaveGames={handleSaveRemoteGames}
      guests={portal.rsvp_guests}
      stats={portal.rsvp_stats}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      rsvpSearch={rsvpSearch}
      setRsvpSearch={setRsvpSearch}
      rsvpFilter={rsvpFilter}
      setRsvpFilter={setRsvpFilter}
      copiedInvite={copiedInvite}
      setCopiedInvite={setCopiedInvite}
      theme={theme}
      userEmail={user.email ?? ''}
      onSignOut={() => void signOut()}
      conflictBanner={conflictBanner}
      onReloadRemote={() => void portalQuery.refetch()}
    />
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * INTERFAZ SIMPLIFICADA DE 3 PESTAÑAS: RESUMEN · MIS INVITADOS · MIS JUEGOS
 * ───────────────────────────────────────────────────────────────────────────── */
function PortalContentShell({
  isDemoSandbox,
  slug,
  title,
  subtitle,
  eventDate,
  venueName,
  eventStatus,
  rsvpEnabled,
  playEnabled,
  playEditingLocked,
  config,
  onConfigChange,
  isDirty,
  isSavingGames,
  onSaveGames,
  guests,
  stats,
  activeTab,
  setActiveTab,
  rsvpSearch,
  setRsvpSearch,
  rsvpFilter,
  setRsvpFilter,
  copiedInvite,
  setCopiedInvite,
  theme,
  userEmail,
  onSignOut,
  conflictBanner,
  onReloadRemote,
}: {
  isDemoSandbox: boolean;
  slug: string;
  title: string;
  subtitle: string;
  eventDate: string | null;
  venueName: string;
  eventStatus: 'draft' | 'published' | 'live' | 'archived';
  rsvpEnabled: boolean;
  playEnabled: boolean;
  playEditingLocked: boolean;
  lockReason: string | null;
  config: InvitationConfig;
  onConfigChange: (next: InvitationConfig) => void;
  isDirty: boolean;
  isSavingGames: boolean;
  onSaveGames: (nextCfg?: InvitationConfig, summary?: string) => void | Promise<void>;
  guests: ClientPortalGuestRow[];
  stats: {
    total_guests: number;
    confirmed_guests: number;
    pending_guests: number;
    declined_guests: number;
    partial_guests: number;
    total_groups: number;
    partial_groups: number;
  } | null;
  activeTab: ClientPortalTab;
  setActiveTab: (t: ClientPortalTab) => void;
  rsvpSearch: string;
  setRsvpSearch: (s: string) => void;
  rsvpFilter: RsvpFilter;
  setRsvpFilter: (f: RsvpFilter) => void;
  copiedInvite: boolean;
  setCopiedInvite: (v: boolean) => void;
  theme: ReturnType<typeof resolvePlayV2Theme>;
  userEmail: string;
  onSignOut?: () => void;
  conflictBanner: string | null;
  onReloadRemote?: () => void;
}) {
  const [individualEditing, setIndividualEditing] = useState(false);
  useEffect(() => {
    if (isDemoSandbox) return;
    let current = true;
    void getPlaySettings(slug).then((settings) => {
      if (current) setIndividualEditing(Boolean(settings?.trivia));
    }).catch(() => { if (current) setIndividualEditing(false); });
    return () => { current = false; };
  }, [slug, isDemoSandbox]);
  const tabs = useMemo(() => {
    const list: Array<{ id: ClientPortalTab; label: string; Icon: typeof LayoutDashboard }> = [
      { id: 'resumen', label: 'Resumen', Icon: LayoutDashboard },
    ];
    if (rsvpEnabled) {
      list.push({ id: 'mis_invitados', label: 'Mis invitados', Icon: Users });
    }
    if (isDemoSandbox ? playEnabled : individualEditing) {
      list.push({ id: 'mis_juegos', label: 'Mis juegos', Icon: Gamepad2 });
    }
    return list;
  }, [playEnabled, rsvpEnabled, isDemoSandbox, individualEditing]);

  useEffect(() => {
    if (!tabs.some((t) => t.id === activeTab)) {
      setActiveTab('resumen');
    }
  }, [activeTab, setActiveTab, tabs]);

  const filteredGuests = useMemo(() => {
    const q = rsvpSearch.trim().toLowerCase();
    return guests.filter((g) => {
      if (rsvpFilter === 'confirmed' && g.attendance_status !== 'confirmed') return false;
      if (rsvpFilter === 'pending' && g.attendance_status !== 'pending') return false;
      if (rsvpFilter === 'declined' && g.attendance_status !== 'declined') return false;
      if (rsvpFilter === 'partial' && g.group_status !== 'partial') return false;
      if (!q) return true;
      return (
        g.full_name.toLowerCase().includes(q) || g.group_name.toLowerCase().includes(q)
      );
    });
  }, [guests, rsvpFilter, rsvpSearch]);

  const handleDownloadLimitedCsv = () => {
    const header = [
      'Invitado',
      'Grupo o Familia',
      'Cupo del Grupo',
      'Asistencia Individual',
      'Estado del Grupo',
    ];
    const statusLabel: Record<string, string> = {
      confirmed: 'Confirmado',
      pending: 'Pendiente',
      partial: 'Confirmación parcial',
      declined: 'No asiste',
    };
    const rows = filteredGuests.map((g) =>
      [
        escapeCsvCell(g.full_name),
        escapeCsvCell(g.group_name),
        escapeCsvCell(g.group_quota),
        escapeCsvCell(statusLabel[g.attendance_status] ?? g.attendance_status),
        escapeCsvCell(statusLabel[g.group_status] ?? g.group_status),
      ].join(','),
    );
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `confirmaciones-${slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const publicInviteHref = isDemoSandbox ? `/local/invitacion/${slug}` : `/e/${slug}`;
  const isPublished = eventStatus === 'published' || eventStatus === 'live';

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      {/* Cabecera editorial cálida */}
      <header className="border-b border-[#B99A61]/30 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-4">
            <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="sm" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#B99A61]">
                  Mi celebración · Aurevia
                </p>
                {isDemoSandbox && (
                  <span className="rounded-full border border-[#B99A61]/50 bg-[#FAF8F3] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#826735]">
                    Demostración local aislada
                  </span>
                )}
              </div>
              <h1 className="font-serif text-2xl font-semibold text-[#193B32] sm:text-3xl">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {userEmail && (
              <span className="rounded-full border border-[#EDE5D8] bg-[#FAF8F3] px-3 py-1.5 font-medium text-[#585E58]">
                {userEmail}
              </span>
            )}
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#193B32]/20 bg-white px-3.5 py-1.5 font-semibold text-[#193B32] transition hover:bg-[#FAF8F3]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Salir</span>
              </button>
            )}
          </div>
        </div>

        {/* Navegación simplificada: Resumen · Mis invitados · Mis juegos */}
        <div className="mx-auto max-w-6xl px-5 pb-3 sm:px-8">
          <nav
            aria-label="Secciones de Mi celebración"
            className="play-no-scrollbar flex gap-2 overflow-x-auto"
          >
            {tabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#193B32] text-[#FAF8F3] shadow-sm'
                      : 'border border-[#B99A61]/35 bg-[#FAF8F3] text-[#202320]/80 hover:border-[#193B32]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
        {conflictBanner && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-xs text-amber-950">
            <div className="flex items-center gap-2.5 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
              <span>{conflictBanner}</span>
            </div>
            {onReloadRemote && (
              <Button type="button" variant="outline" size="sm" onClick={onReloadRemote}>
                <RefreshCw className="h-3.5 w-3.5" />
                Recargar versión actual de Studio
              </Button>
            )}
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * 1. RESUMEN
         * ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'resumen' && (
          <div className="space-y-6">
            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-[28px] border border-[#B99A61]/35 bg-white p-6 shadow-sm md:col-span-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#826735]">
                  {subtitle}
                </p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
                  {title}
                </h2>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#585E58]">
                  {eventDate && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#B99A61]" />
                      {new Date(eventDate).toLocaleDateString('es-CO', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  )}
                  {venueName && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[#B99A61]" />
                      {venueName}
                    </span>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider ${
                      isPublished
                        ? 'bg-emerald-500/15 text-emerald-800'
                        : 'bg-amber-500/15 text-amber-900'
                    }`}
                  >
                    {isPublished ? 'Invitación publicada' : 'Invitación en preparación'}
                  </span>

                  {isPublished && (
                    <>
                      <a
                        href={publicInviteHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:opacity-95"
                      >
                        <span>Ver mi invitación</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          const fullUrl = `${window.location.origin}${publicInviteHref}`;
                          void navigator.clipboard.writeText(fullUrl);
                          setCopiedInvite(true);
                          window.setTimeout(() => setCopiedInvite(false), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#193B32]/25 bg-white px-4 py-2 text-xs font-semibold text-[#193B32] transition hover:bg-[#FAF8F3]"
                      >
                        {copiedInvite ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedInvite ? 'Enlace copiado' : 'Copiar enlace'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-[28px] border border-[#B99A61]/35 bg-white p-6 shadow-sm">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#826735]">
                    Accesos contratados
                  </p>
                  <ul className="mt-3 space-y-2 text-xs font-medium text-[#193B32]">
                    <li className="flex items-center justify-between">
                      <span>Confirmaciones RSVP</span>
                      <strong>{rsvpEnabled ? 'Activo' : 'No incluido'}</strong>
                    </li>
                    <li className="flex items-center justify-between">
                      <span>Aurevia Play</span>
                      <strong>
                        {isDemoSandbox ? (playEnabled
                          ? playEditingLocked
                            ? 'Bloqueado'
                            : 'Disponible'
                          : 'No incluido') : individualEditing ? 'Mis juegos disponibles' : 'Edición no habilitada'}
                      </strong>
                    </li>
                  </ul>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {rsvpEnabled && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab('mis_invitados')}
                    >
                      Ver invitados
                    </Button>
                  )}
                  {(isDemoSandbox ? playEnabled : individualEditing) && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => setActiveTab('mis_juegos')}
                    >
                      Personalizar juegos
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {rsvpEnabled && stats && (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                <div className="rounded-3xl border border-emerald-200 bg-white p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Confirmados
                  </p>
                  <p className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
                    {stats.confirmed_guests}
                  </p>
                </div>
                <div className="rounded-3xl border border-amber-200 bg-white p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                    Pendientes
                  </p>
                  <p className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
                    {stats.pending_guests}
                  </p>
                </div>
                <div className="rounded-3xl border border-[#B99A61]/45 bg-white p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#826735]">
                    Grupos parciales
                  </p>
                  <p className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
                    {stats.partial_groups}
                  </p>
                </div>
                <div className="rounded-3xl border border-rose-200 bg-white p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                    No asistentes
                  </p>
                  <p className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
                    {stats.declined_guests}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * 2. MIS INVITADOS (RSVP REAL DE SUPABASE SIN TOKENS NI DATOS PRIVADOS)
         * ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'mis_invitados' && rsvpEnabled && (
          <div className="space-y-5 rounded-[30px] border border-[#B99A61]/35 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#B99A61]">
                  Confirmaciones de Asistencia en Tiempo Real
                </p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
                  Mis invitados ({stats?.total_guests ?? guests.length})
                </h2>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={filteredGuests.length === 0}
                onClick={handleDownloadLimitedCsv}
              >
                <Download className="h-3.5 w-3.5" />
                Descargar lista CSV ({filteredGuests.length})
              </Button>
            </div>

            {stats && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-[#FAF8F3] p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Confirmados
                  </span>
                  <p className="mt-1 font-serif text-2xl font-semibold text-[#193B32]">
                    {stats.confirmed_guests}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF8F3] p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                    Pendientes
                  </span>
                  <p className="mt-1 font-serif text-2xl font-semibold text-[#193B32]">
                    {stats.pending_guests}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF8F3] p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#826735]">
                    Confirmaciones parciales
                  </span>
                  <p className="mt-1 font-serif text-2xl font-semibold text-[#193B32]">
                    {stats.partial_groups}{' '}
                    <span className="text-xs font-normal text-[#585E58]">
                      ({stats.partial_guests} inv.)
                    </span>
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF8F3] p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                    No asistentes
                  </span>
                  <p className="mt-1 font-serif text-2xl font-semibold text-[#193B32]">
                    {stats.declined_guests}
                  </p>
                </div>
              </div>
            )}

            {/* Barra de búsqueda y filtros */}
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#585E58]" />
                <input
                  type="search"
                  value={rsvpSearch}
                  onChange={(e) => setRsvpSearch(e.target.value)}
                  placeholder="Buscar por invitado o familia…"
                  className="w-full rounded-full border border-[#EDE5D8] bg-[#FAF8F3] py-2.5 pl-10 pr-4 text-xs outline-none focus:border-[#193B32]"
                />
              </div>

              <div className="play-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: 'confirmed', label: 'Confirmados' },
                    { id: 'pending', label: 'Pendientes' },
                    { id: 'partial', label: 'Parciales' },
                    { id: 'declined', label: 'No asisten' },
                  ] as const
                ).map((f) => {
                  const active = rsvpFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setRsvpFilter(f.id)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-[#193B32] text-[#FAF8F3]'
                          : 'border border-[#EDE5D8] bg-white text-[#585E58] hover:border-[#B99A61]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredGuests.length === 0 ? (
              <p className="rounded-2xl bg-[#FAF8F3] p-6 text-center text-xs text-[#585E58]">
                {guests.length === 0
                  ? 'Aún no hay invitados cargados en la lista de esta celebración.'
                  : 'Ningún invitado coincide con la búsqueda o filtro seleccionado.'}
              </p>
            ) : (
              <div className="divide-y divide-[#EDE5D8] rounded-2xl border border-[#EDE5D8]">
                {filteredGuests.map((g) => (
                  <div
                    key={g.guest_id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#193B32]">{g.full_name}</p>
                      <p className="mt-0.5 text-[11px] text-[#585E58]">
                        {g.group_name} · Cupo familiar: {g.group_quota}
                        {g.group_status === 'partial' && (
                          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                            Confirmación parcial en el grupo
                          </span>
                        )}
                      </p>
                    </div>

                    <div>
                      {g.attendance_status === 'confirmed' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirmado
                        </span>
                      )}
                      {g.attendance_status === 'pending' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-800">
                          <Clock className="h-3.5 w-3.5" />
                          Pendiente
                        </span>
                      )}
                      {g.attendance_status === 'declined' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-3 py-1 text-[11px] font-bold text-rose-800">
                          <XCircle className="h-3.5 w-3.5" />
                          No asiste
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * 3. MIS JUEGOS (EDITOR SIMPLIFICADO)
         * ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'mis_juegos' && !isDemoSandbox && <PlayContentEditor key={slug} slug={slug} />}
        {activeTab === 'mis_juegos' && isDemoSandbox && playEnabled && (
          <PlayAutoClientEditor
            key={slug}
            config={config}
            onChange={onConfigChange}
            isDirty={isDirty}
            isSaving={isSavingGames}
            locked={playEditingLocked}
            isDemo={isDemoSandbox}
            onSave={onSaveGames}
          />
        )}
      </main>
    </div>
  );
}

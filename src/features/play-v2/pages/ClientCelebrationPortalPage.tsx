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
import { useDemoRsvp } from '@/features/demo/demoRsvp';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { formatSafeEventDate, normalizeEventDate } from '@/lib/eventDate.mjs';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gamepad2,
  Heart,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MonitorPlay,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { usePageSeo } from '@/lib/seo';
import type { InvitationConfig } from '@/types/template.types';
import {
  clientRegisterManualGuest,
  clientRemoveGuestRecord,
  clientUpdateGuestRecord,
  getClientCelebrationPortal,
  resolveGuestOrigin,
  saveClientCelebrationPlayDraft,
  type ClientPortalGuestRow,
} from '../clientPortalApi';
import {
  ClientGuestFormModal,
  type ManualGuestSubmitPayload,
  type SimpleTableOption,
} from '../components/ClientGuestFormModal';
import {
  assignGroupToTable,
  assignGuestToTable,
  createEventTable,
  deleteEventTable,
  getTablesBoardData,
  updateEventTable,
  type GuestForSeating,
  type TableWithGuests,
} from '@/features/tables/api/tablesApi';
import { SharedSeatingBoard } from '@/features/tables/components/SharedSeatingBoard';
import { PlayAutoClientEditor } from '../components/PlayAutoClientEditor';
import { getPlaySettings, PlayContentEditor } from '@/features/play-individual/PlayOperations';
import { SignatureMonogramCrest } from '../components/SignaturePrimitives';
import {
  saveLocalManagedEvent,
  useLocalEventBySlugOrId,
} from '../localEventStore';
import { resolvePlayV2Theme } from '../themeAdapter';
import { createDefaultPlayV2Config } from '../types';

type ClientPortalTab = 'resumen' | 'mis_invitados' | 'mis_mesas' | 'mis_juegos';
type RsvpFilter = 'all' | 'confirmed' | 'pending' | 'partial' | 'declined';

interface DemoPortalLocalState {
  manualGuests: ClientPortalGuestRow[];
  tables: Array<{ id: string; table_number: number; table_name: string; capacity: number; notes: string }>;
  assignments: Record<string, string>; // guest_id -> table_id
}

function readDemoPortalState(slug: string): DemoPortalLocalState {
  try {
    const raw = localStorage.getItem(`aurevia:demo-portal-state:v1:${slug}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoPortalLocalState>;
      return {
        manualGuests: Array.isArray(parsed.manualGuests) ? parsed.manualGuests : [],
        tables: Array.isArray(parsed.tables) ? parsed.tables : [],
        assignments: parsed.assignments && typeof parsed.assignments === 'object' ? parsed.assignments : {},
      };
    }
  } catch {
    // ignore
  }
  return {
    manualGuests: [],
    tables: [
      { id: 'demo-tbl-1', table_number: 1, table_name: 'Mesa Principal', capacity: 8, notes: '' },
      { id: 'demo-tbl-2', table_number: 2, table_name: 'Familia y Amigos', capacity: 8, notes: '' },
    ],
    assignments: {},
  };
}

function writeDemoPortalState(slug: string, state: DemoPortalLocalState) {
  try {
    localStorage.setItem(`aurevia:demo-portal-state:v1:${slug}`, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function normalizeNameKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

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
    requestPasswordReset,
    updatePassword,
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

  // Autenticación privada por invitación + correo/contraseña + recuperación
  const [authMode, setAuthMode] = useState<'login' | 'forgot'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSetupMode, setPasswordSetupMode] = useState<'activate' | 'recovery' | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    if (mode === 'activate' || mode === 'recovery') return mode;
    const hash = window.location.hash.toLowerCase();
    if (hash.includes('type=invite')) return 'activate';
    if (hash.includes('type=recovery')) return 'recovery';
    return null;
  });
  const [authError, setAuthError] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const errCode = params.get('error_code') || hashParams.get('error_code') || params.get('error') || hashParams.get('error');
    if (errCode) {
      return 'El enlace de activación o recuperación ha expirado o ya fue utilizado. Solicita un nuevo enlace a tu asesor de Aurevia o usa «¿Olvidaste tu contraseña?».';
    }
    return null;
  });
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const urlModeParam = searchParams.get('mode');
  const isPasswordSetupMode =
    passwordSetupMode !== null || urlModeParam === 'activate' || urlModeParam === 'recovery';
  const effectiveSetupMode: 'activate' | 'recovery' =
    passwordSetupMode ?? (urlModeParam === 'recovery' ? 'recovery' : 'activate');

  /* ───────────────────────────────────────────────────────────────────────────
   * A. MODO DEMOSTRACIÓN LOCAL AISLADA (EXCLUSIVO PARA `valeria-alejandro`)
   * ─────────────────────────────────────────────────────────────────────────── */
  const demoLocalEvent = useLocalEventBySlugOrId(isIsolatedDemoSlug ? cleanSlug : undefined);
  const demoResponse = useDemoRsvp(demoLocalEvent ? `local:${demoLocalEvent.id}` : undefined);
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
      !isPasswordSetupMode &&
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
    refetchInterval: canQueryRemotePortal ? 30_000 : false,
  });
  const remoteConfig = portalQuery.data?.config;
  const remoteVersion = portalQuery.data?.event.updated_at;

  useEffect(() => {
    if (isIsolatedDemoSlug) return;
    if (!remoteConfig || !remoteVersion) {
      setDraftConfig(null);
      setExpectedUpdatedAt(null);
      setIsDirty(false);
      return;
    }
    setDraftConfig(remoteConfig);
    setExpectedUpdatedAt(remoteVersion);
    setIsDirty(false);
    setConflictBanner(null);
  }, [isIsolatedDemoSlug, remoteConfig, remoteVersion]);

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

    const emailTrimmed = authEmail.trim().toLowerCase();
    if (!emailTrimmed || !emailTrimmed.includes('@')) {
      setAuthError('Ingresa un correo electrónico válido.');
      return;
    }

    setAuthSubmitting(true);
    try {
      if (authMode === 'login') {
        await signInWithEmail(emailTrimmed, authPassword);
      } else {
        const redirectUrl =
          typeof window !== 'undefined'
            ? `${window.location.origin}/mi-celebracion/${cleanSlug}?mode=recovery`
            : undefined;
        await requestPasswordReset(emailTrimmed, redirectUrl);
        setAuthInfo(
          'Si existe una cuenta activa con ese correo, enviamos un enlace seguro para restablecer tu contraseña. Revisa tu bandeja de entrada o carpeta de correo no deseado.',
        );
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      const lower = rawMsg.toLowerCase();
      if (lower.includes('invalid login credentials') || lower.includes('invalid_credentials')) {
        setAuthError(
          'Correo o contraseña incorrectos. Verifica tus datos o selecciona «¿Olvidaste tu contraseña?».',
        );
      } else if (lower.includes('email not confirmed')) {
        setAuthError(
          'Tu correo electrónico aún no ha sido activado. Abre el enlace de invitación enviado por Aurevia.',
        );
      } else {
        setAuthError(rawMsg || 'No fue posible iniciar sesión. Intenta nuevamente.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleSetPasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);

    if (newPassword.length < 8) {
      setAuthError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setAuthError('Las contraseñas no coinciden. Verifícalas e intenta de nuevo.');
      return;
    }

    setAuthSubmitting(true);
    try {
      await updatePassword(newPassword);
      try {
        await getSupabaseClient().rpc('claim_verified_client_authorizations' as never);
      } catch {
        // Si la migración aún no se aplicó en el servidor, continuar con la sesión activa
      }
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSetupMode(null);
      if (searchParams.has('mode') || searchParams.has('error') || searchParams.has('error_code')) {
        const next = new URLSearchParams(searchParams);
        next.delete('mode');
        next.delete('error');
        next.delete('error_code');
        next.delete('error_description');
        setSearchParams(next, { replace: true });
      }
      await queryClient.invalidateQueries({ queryKey: ['client-celebration-portal'] });
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No fue posible guardar tu contraseña. Solicita un nuevo enlace.',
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
        <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-6 py-12">
          <div className="w-full max-w-md rounded-[32px] border border-[#E5D8C5] bg-[#FFFDFA] p-8 text-center shadow-luxury">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#B99A65]/50 bg-[#EDE2D2] text-[#876637]">
              <Lock className="h-5 w-5" />
            </div>
            <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#876637]">
              Demostración Local Aislada · Mi celebración
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-[#342D27]">
              Valeria & Alejandro
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#716457]">
              Entorno local de demostración. Ingresa la clave de demostración (
              <code className="font-mono text-[#68574A]">cl_valeria_alejandro_2027</code>).
            </p>
            <div className="mt-6 space-y-3 text-left">
              <input
                type="password"
                value={demoKeyInput}
                onChange={(e) => setDemoKeyInput(e.target.value)}
                placeholder="cl_valeria_alejandro_2027"
                className="w-full rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] px-4 py-3 text-sm text-[#342D27] outline-none focus:border-[#B99A65]"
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
    const demoGuests: ClientPortalGuestRow[] = demoResponse
      ? [demoResponse.name, ...demoResponse.companions].map((fullName, index) => ({
          guest_id: `local-rsvp-${index}`,
          full_name: fullName,
          group_name: demoResponse.name,
          group_quota: 1 + demoResponse.companions.length,
          role_in_group: index === 0 ? 'primary' : 'companion',
          attendance_status: demoResponse.decision,
          group_status: demoResponse.decision,
          is_minor: false,
          submitted_at: demoResponse.submitted_at,
          updated_at: demoResponse.submitted_at,
        }))
      : [];

    return (
      <PortalContentShell
        isDemoSandbox={true}
        eventId={demoLocalEvent.id}
        slug={demoLocalEvent.slug}
        title={demoCfg.honorees || demoLocalEvent.title}
        subtitle={demoCfg.title || 'Demostración Local'}
        eventDate={demoCfg.eventDate || null}
        venueName={demoCfg.location.venueName || 'Hacienda Santa Bárbara'}
        eventStatus="published"
        rsvpEnabled={true}
        socialEnabled={Boolean(demoCfg.social?.enabled)}
        bigScreenEnabled={Boolean(demoCfg.social?.liveProjectionEnabled)}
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
          total_guests: demoGuests.length,
          confirmed_guests: demoResponse?.decision === 'confirmed' ? demoGuests.length : 0,
          pending_guests: 0,
          declined_guests: demoResponse?.decision === 'declined' ? demoGuests.length : 0,
          partial_guests: 0,
          total_groups: demoResponse ? 1 : 0,
          partial_groups: 0,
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-6 text-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#EDE2D2] border-t-[#B99A65]" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-[#68574A]">
          Verificando acceso seguro…
        </p>
      </div>
    );
  }

  // 1. Sin sesión autenticada (o sesión anónima de invitado): acceso privado con correo y contraseña
  if (!user || user.is_anonymous) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#E5D8C5] bg-[#FFFDFA] p-7 shadow-luxury sm:p-9">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#B99A65]/50 bg-[#EDE2D2] text-[#876637]">
              {authMode === 'forgot' ? (
                <KeyRound className="h-5 w-5" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </div>
            <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#876637]">
              Mi celebración · Aurevia
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#342D27]">
              {authMode === 'forgot' ? 'Recuperar contraseña' : 'Portal privado de anfitriones'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#716457]">
              {authMode === 'forgot'
                ? 'Ingresa el correo electrónico con el que activaste tu cuenta y te enviaremos un enlace seguro para crear una nueva contraseña.'
                : 'Ingresa con tu correo autorizado y tu contraseña para gestionar tus invitados, mesas y detalles de tu celebración.'}
            </p>
          </div>

          <form onSubmit={handleClientAuthSubmit} className="mt-6 space-y-4">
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
              <Mail className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-[#716457]" />
            </div>

            {authMode === 'login' && (
              <div className="relative">
                <Input
                  label="Contraseña"
                  type={showAuthPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="current-password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Tu contraseña"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowAuthPassword((prev) => !prev)}
                  aria-label={showAuthPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-3 top-8 rounded-md p-1 text-[#716457] transition hover:text-[#342D27]"
                >
                  {showAuthPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            )}

            {authError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {authError}
              </div>
            )}

            {authInfo && (
              <div className="rounded-xl border border-[#B99A65]/50 bg-[#EDE2D2]/70 px-3.5 py-2.5 text-xs font-medium text-[#342D27]">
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
              {authMode === 'login'
                ? 'Entrar a Mi celebración'
                : 'Enviar enlace de recuperación'}
            </Button>

            <div className="flex flex-col items-center gap-2 pt-1 text-center">
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'forgot' : 'login');
                  setAuthError(null);
                  setAuthInfo(null);
                }}
                className="text-xs font-semibold text-[#876637] underline underline-offset-4 transition hover:text-[#342D27]"
              >
                {authMode === 'login'
                  ? '¿Olvidaste tu contraseña?'
                  : 'Volver a iniciar sesión'}
              </button>
              <p className="text-[11px] leading-relaxed text-[#716457]">
                Acceso exclusivo por invitación privada. Si aún no recibes tu enlace de activación,
                solicítalo a tu asesor de Aurevia.
              </p>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // 1B. Activación de cuenta o restablecimiento de contraseña desde enlace seguro
  if (isPasswordSetupMode) {
    const isRecovery = effectiveSetupMode === 'recovery';
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#E5D8C5] bg-[#FFFDFA] p-7 shadow-luxury sm:p-9">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#B99A65]/50 bg-[#EDE2D2] text-[#876637]">
              <KeyRound className="h-5 w-5" />
            </div>
            <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#876637]">
              Mi celebración · Aurevia
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#342D27]">
              {isRecovery ? 'Crea tu nueva contraseña' : 'Activa tu acceso privado'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#716457]">
              {isRecovery
                ? 'Define una nueva contraseña segura para volver a ingresar a tu celebración.'
                : 'Tu correo ha sido verificado. Crea tu contraseña personal para ingresar directamente a Mi celebración.'}
            </p>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] px-4 py-2.5 text-xs text-[#342D27]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#876637]" />
            <span className="truncate font-medium">{user.email}</span>
          </div>

          <form onSubmit={handleSetPasswordSubmit} className="mt-5 space-y-4">
            <div className="relative">
              <Input
                label="Nueva contraseña"
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-3 top-8 rounded-md p-1 text-[#716457] transition hover:text-[#342D27]"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div>
              <Input
                label="Confirmar contraseña"
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repite tu contraseña"
              />
            </div>

            {authError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {authError}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={authSubmitting}
            >
              {isRecovery ? 'Guardar nueva contraseña' : 'Crear contraseña y entrar'}
            </Button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => void signOut()}
                className="text-xs font-medium text-[#716457] underline underline-offset-4 hover:text-[#342D27]"
              >
                Cerrar sesión
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // 2. Cuenta creada pero correo aún sin confirmar
  if (!isAdminAuthorized && !isVerifiedClientUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-6 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#E5D8C5] bg-[#FFFDFA] p-8 text-center shadow-luxury">
          <Mail className="mx-auto h-8 w-8 text-[#B99A65]" />
          <h1 className="mt-3 font-serif text-3xl font-semibold text-[#342D27]">
            Confirma tu correo electrónico
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#716457]">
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-6 text-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#EDE2D2] border-t-[#B99A65]" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-[#68574A]">
          Abriendo tu celebración…
        </p>
      </div>
    );
  }

  // 4. Acceso denegado / revocado / evento de otro cliente (sin filtrar ningún dato del evento)
  if (portalQuery.isError || !portalQuery.data || !draftConfig) {
    const denied = (portalQuery.error as { code?: string } | null)?.code === '42501';
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-6 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#E5D8C5] bg-[#FFFDFA] p-8 text-center shadow-luxury">
          <Lock className="mx-auto h-8 w-8 text-[#876637]" />
          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.26em] text-[#876637]">
            {denied ? 'Acceso restringido' : 'No se pudo cargar el portal'}
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#342D27]">
            {denied ? 'Celebración no autorizada para esta cuenta' : 'No fue posible abrir tu celebración'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#716457]">
            {denied ? (<>Has iniciado sesión como <strong>{user.email}</strong>, pero esta cuenta aún no tiene acceso activo a este evento (o fue revocado). Solicita a tu asesor de Aurevia autorizar tu correo en Studio.</>) : (<>No pudimos cargar la configuración de tu celebración. Intenta verificar de nuevo. Si el problema continúa, contacta a tu asesor de Aurevia.</>)}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void portalQuery.refetch()}
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#876637]" />
              Verificar de nuevo
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => void signOut()}
            >
              <LogOut className="h-3.5 w-3.5 text-[#876637]" />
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
      eventId={portal.event.id}
      slug={portal.event.slug}
      title={draftConfig.honorees || portal.event.title}
      subtitle={portal.event.title}
      eventDate={portal.event.event_date}
      venueName={portal.event.venue_name}
      eventStatus={portal.event.status}
      rsvpEnabled={portal.event.rsvp_enabled}
      socialEnabled={Boolean(portal.event.enabled_modules.gallery)}
      bigScreenEnabled={Boolean(portal.event.enabled_modules.big_screen)}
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
  eventId,
  slug,
  title,
  subtitle,
  eventDate,
  venueName,
  eventStatus,
  rsvpEnabled,
  socialEnabled = false,
  bigScreenEnabled = false,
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
  eventId: string;
  slug: string;
  title: string;
  subtitle: string;
  eventDate: string | null;
  venueName: string;
  eventStatus: 'draft' | 'published' | 'live' | 'archived';
  rsvpEnabled: boolean;
  socialEnabled?: boolean;
  bigScreenEnabled?: boolean;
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
  const queryClient = useQueryClient();
  const [individualEditing, setIndividualEditing] = useState(false);
  const isSimpleRsvp = config.guestRsvp?.mode === 'simple';

  // Estado local persistente exclusivamente para la demostración aislada `valeria-alejandro`
  const [demoLocalState, setDemoLocalState] = useState<DemoPortalLocalState>(() =>
    isDemoSandbox ? readDemoPortalState(slug) : { manualGuests: [], tables: [], assignments: {} },
  );
  const updateDemoState = (updater: (prev: DemoPortalLocalState) => DemoPortalLocalState) => {
    setDemoLocalState((prev) => {
      const next = updater(prev);
      writeDemoPortalState(slug, next);
      return next;
    });
  };

  // Modal de añadir / editar invitado + feedback
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [guestModalMode, setGuestModalMode] = useState<'create' | 'edit'>('create');
  const [editingGuest, setEditingGuest] = useState<ClientPortalGuestRow | null>(null);
  const [guestSaving, setGuestSaving] = useState(false);
  const [guestModalError, setGuestModalError] = useState<string | null>(null);
  const [guestSuccessBanner, setGuestSuccessBanner] = useState<string | null>(null);
  const [guestErrorBanner, setGuestErrorBanner] = useState<string | null>(null);
  const [seatingBusy, setSeatingBusy] = useState(false);
  const [seatingError, setSeatingError] = useState<string | null>(null);
  const [seatingSuccess, setSeatingSuccess] = useState<string | null>(null);

  // Datos compartidos de mesas (Aurevia Guest <-> Mi celebración) para eventos reales
  const tablesQuery = useQuery({
    queryKey: ['event-tables', eventId],
    queryFn: () => getTablesBoardData(eventId),
    enabled: !isDemoSandbox && isSupabaseConfigured && Boolean(eventId) && rsvpEnabled,
    retry: false,
    staleTime: 10_000,
  });

  // Sincronización en tiempo real (Supabase Realtime) entre cliente y administrador
  useEffect(() => {
    if (isDemoSandbox || !isSupabaseConfigured || !eventId || !rsvpEnabled) return;
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel(`client-portal-sync-${eventId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'event_tables', filter: `event_id=eq.${eventId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['event-tables', eventId] });
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'table_assignments', filter: `event_id=eq.${eventId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['event-tables', eventId] });
          void queryClient.invalidateQueries({ queryKey: ['client-celebration-portal'] });
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'guests', filter: `event_id=eq.${eventId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['event-tables', eventId] });
          void queryClient.invalidateQueries({ queryKey: ['client-celebration-portal'] });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isDemoSandbox, eventId, rsvpEnabled, queryClient]);

  useEffect(() => {
    if (isDemoSandbox) return;
    let current = true;
    void getPlaySettings(slug).then((settings) => {
      if (current) setIndividualEditing(Boolean(settings?.trivia));
    }).catch(() => { if (current) setIndividualEditing(false); });
    return () => { current = false; };
  }, [slug, isDemoSandbox]);

  // Unificar lista de invitados y mesas (servidor real o sandbox aislado)
  const effectiveTables: TableWithGuests[] = useMemo(() => {
    if (!isDemoSandbox) return tablesQuery.data?.tables ?? [];
    const combinedGuests = [...guests, ...demoLocalState.manualGuests];
    const guestMap = new Map(combinedGuests.map((g) => [g.guest_id, g]));
    return demoLocalState.tables.map((t) => {
      const assignedIds = Object.entries(demoLocalState.assignments)
        .filter(([, tid]) => tid === t.id)
        .map(([gid]) => gid);
      const assignments = assignedIds
        .map((gid) => {
          const g = guestMap.get(gid);
          if (!g) return null;
          return {
            assignment: {
              id: `asg-${gid}`,
              event_id: eventId,
              table_id: t.id,
              guest_id: gid,
              seat_note: '',
              assigned_at: g.updated_at,
            },
            guest: {
              id: g.guest_id,
              event_id: eventId,
              group_id: g.group_id ?? g.group_name,
              full_name: g.full_name,
              normalized_name: normalizeNameKey(g.full_name),
              role_in_group: (g.role_in_group === 'companion' ? 'companion' : 'primary') as 'primary' | 'companion',
              is_minor: g.is_minor,
              attendance_status: g.attendance_status,
              dietary_notes: g.dietary_notes ?? '',
              phone: g.contact_phone ?? '',
              email: '',
              created_at: g.updated_at,
              updated_at: g.updated_at,
            },
            groupName: g.group_name,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      return {
        id: t.id,
        event_id: eventId,
        table_number: t.table_number,
        table_name: t.table_name,
        capacity: t.capacity,
        notes: t.notes,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        assignments,
      };
    });
  }, [isDemoSandbox, tablesQuery.data?.tables, guests, demoLocalState, eventId]);

  const tableByGuestId = useMemo(() => {
    const map = new Map<string, { id: string; table_number: number; table_name: string }>();
    for (const t of effectiveTables) {
      for (const a of t.assignments) {
        map.set(a.guest.id, { id: t.id, table_number: t.table_number, table_name: t.table_name });
      }
    }
    return map;
  }, [effectiveTables]);

  const effectiveGuests: ClientPortalGuestRow[] = useMemo(() => {
    const rawList = isDemoSandbox ? [...guests, ...demoLocalState.manualGuests] : guests;
    const seatingMap = new Map((tablesQuery.data?.guests ?? []).map((g) => [g.id, g]));
    return rawList.map((g) => {
      const tbl = tableByGuestId.get(g.guest_id);
      const seatInfo = seatingMap.get(g.guest_id);
      return {
        ...g,
        group_id: g.group_id ?? seatInfo?.group_id ?? g.group_name,
        category_label: g.category_label ?? seatInfo?.categoryLabel,
        dietary_notes: g.dietary_notes ?? seatInfo?.dietary_notes ?? '',
        table_id: tbl?.id ?? g.table_id ?? null,
        table_number: tbl?.table_number ?? g.table_number ?? null,
        table_name: tbl?.table_name ?? g.table_name ?? null,
      };
    });
  }, [isDemoSandbox, guests, demoLocalState.manualGuests, tablesQuery.data?.guests, tableByGuestId]);

  const effectiveSeatingGuests: GuestForSeating[] = useMemo(() => {
    if (!isDemoSandbox && tablesQuery.data?.guests) return tablesQuery.data.guests;
    return effectiveGuests.map((g) => ({
      id: g.guest_id,
      event_id: eventId,
      group_id: g.group_id ?? g.group_name,
      full_name: g.full_name,
      normalized_name: normalizeNameKey(g.full_name),
      role_in_group: (g.role_in_group === 'companion' ? 'companion' : 'primary') as 'primary' | 'companion',
      is_minor: g.is_minor,
      attendance_status: g.attendance_status,
      dietary_notes: g.dietary_notes ?? '',
      phone: g.contact_phone ?? '',
      email: '',
      created_at: g.updated_at,
      updated_at: g.updated_at,
      groupName: g.group_name,
      categoryLabel: g.category_label ?? 'Invitación digital',
      assignedTableId: g.table_id ?? null,
    }));
  }, [isDemoSandbox, tablesQuery.data?.guests, effectiveGuests, eventId]);

  const tableOptions: SimpleTableOption[] = useMemo(
    () =>
      effectiveTables.map((t) => ({
        id: t.id,
        table_number: t.table_number,
        table_name: t.table_name,
        capacity: t.capacity,
        occupied: t.assignments.length,
      })),
    [effectiveTables],
  );

  const effectiveStats = useMemo(() => {
    const confirmed = effectiveGuests.filter((g) => g.attendance_status === 'confirmed').length;
    const pending = effectiveGuests.filter((g) => g.attendance_status === 'pending').length;
    const declined = effectiveGuests.filter((g) => g.attendance_status === 'declined').length;
    const assignedConfirmed = effectiveGuests.filter(
      (g) => g.attendance_status === 'confirmed' && Boolean(g.table_id),
    ).length;
    const unassignedConfirmed = Math.max(0, confirmed - assignedConfirmed);
    const groupsCount = new Set(effectiveGuests.map((g) => g.group_id ?? g.group_name)).size;
    return {
      total_guests: effectiveGuests.length,
      confirmed_guests: confirmed,
      pending_guests: pending,
      declined_guests: declined,
      partial_guests: stats?.partial_guests ?? 0,
      total_groups: groupsCount,
      partial_groups: stats?.partial_groups ?? 0,
      total_tables: effectiveTables.length,
      assigned_confirmed: assignedConfirmed,
      unassigned_confirmed: unassignedConfirmed,
    };
  }, [effectiveGuests, effectiveTables.length, stats?.partial_guests, stats?.partial_groups]);

  // Detectar posibles duplicados por nombre normalizado sin fusionar automáticamente
  const duplicateNameKeys = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of effectiveGuests) {
      const k = normalizeNameKey(g.full_name);
      if (k.length >= 3) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return new Set([...counts.entries()].filter(([, c]) => c > 1).map(([k]) => k));
  }, [effectiveGuests]);

  const syncRemoteCaches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['event-tables', eventId] }),
      queryClient.invalidateQueries({ queryKey: ['event-guests', eventId] }),
      queryClient.invalidateQueries({ queryKey: ['event-checkin', eventId] }),
      queryClient.invalidateQueries({ queryKey: ['client-celebration-portal'] }),
    ]);
    onReloadRemote?.();
  };

  async function handleSaveManualOrEditedGuest(payload: ManualGuestSubmitPayload) {
    setGuestSaving(true);
    setGuestModalError(null);
    setGuestErrorBanner(null);
    try {
      if (isDemoSandbox) {
        const nowIso = new Date().toISOString();
        if (guestModalMode === 'create') {
          const groupId = `demo-grp-${Date.now()}`;
          const groupName =
            payload.companions.length > 0 ? `${payload.fullName} y acompañantes` : payload.fullName;
          const newRows: ClientPortalGuestRow[] = [
            {
              guest_id: `demo-g-${Date.now()}-0`,
              group_id: groupId,
              full_name: payload.fullName,
              group_name: groupName,
              group_quota: 1 + payload.companions.length,
              category_label: 'Manual · Cliente',
              attendance_status: 'confirmed',
              group_status: 'confirmed',
              role_in_group: 'primary',
              dietary_notes: payload.dietaryNotes,
              observations: payload.observations,
              contact_phone: payload.contactPhone,
              is_minor: false,
              submitted_at: nowIso,
              updated_at: nowIso,
            },
            ...payload.companions.map((compName, idx) => ({
              guest_id: `demo-g-${Date.now()}-${idx + 1}`,
              group_id: groupId,
              full_name: compName,
              group_name: groupName,
              group_quota: 1 + payload.companions.length,
              category_label: 'Manual · Cliente',
              attendance_status: 'confirmed' as const,
              group_status: 'confirmed' as const,
              role_in_group: 'companion',
              is_minor: false,
              submitted_at: nowIso,
              updated_at: nowIso,
            })),
          ];
          updateDemoState((prev) => {
            const nextAssignments = { ...prev.assignments };
            if (payload.tableId) {
              for (const row of newRows) nextAssignments[row.guest_id] = payload.tableId;
            }
            return {
              ...prev,
              manualGuests: [...prev.manualGuests, ...newRows],
              assignments: nextAssignments,
            };
          });
          setGuestSuccessBanner(
            `Asistencia registrada: ${payload.fullName} (${newRows.length} ${newRows.length === 1 ? 'persona' : 'personas'}).`,
          );
        } else if (payload.guestId) {
          updateDemoState((prev) => {
            const nextAssignments = { ...prev.assignments };
            if (payload.attendanceStatus === 'declined' || !payload.tableId) {
              delete nextAssignments[payload.guestId!];
            } else {
              nextAssignments[payload.guestId!] = payload.tableId;
            }
            return {
              ...prev,
              manualGuests: prev.manualGuests.map((g) =>
                g.guest_id === payload.guestId
                  ? {
                      ...g,
                      full_name: payload.fullName,
                      attendance_status: payload.attendanceStatus,
                      dietary_notes: payload.dietaryNotes,
                      observations: payload.observations,
                      updated_at: nowIso,
                    }
                  : g,
              ),
              assignments: nextAssignments,
            };
          });
          setGuestSuccessBanner('Cambios guardados correctamente.');
        }
        setGuestModalOpen(false);
        return;
      }

      // Evento real en Supabase
      if (guestModalMode === 'create') {
        const res = await clientRegisterManualGuest({
          eventId,
          fullName: payload.fullName,
          companions: payload.companions,
          contactPhone: payload.contactPhone,
          observations: payload.observations,
          dietaryNotes: payload.dietaryNotes,
          tableId: payload.tableId,
        });
        await syncRemoteCaches();
        setGuestSuccessBanner(
          `Asistencia registrada: ${payload.fullName} (${res.total_people} ${res.total_people === 1 ? 'persona' : 'personas'}).`,
        );
      } else if (payload.guestId) {
        await clientUpdateGuestRecord({
          eventId,
          guestId: payload.guestId,
          fullName: payload.fullName,
          attendanceStatus: payload.attendanceStatus,
          dietaryNotes: payload.dietaryNotes,
          observations: payload.observations,
          tableId: payload.tableId,
        });
        await syncRemoteCaches();
        setGuestSuccessBanner('Invitado actualizado correctamente.');
      }
      setGuestModalOpen(false);
    } catch (err) {
      setGuestModalError(err instanceof Error ? err.message : 'No fue posible guardar el invitado.');
    } finally {
      setGuestSaving(false);
    }
  }

  async function handleRemoveGuest(guest: ClientPortalGuestRow) {
    if (guest.has_checkin) {
      setGuestErrorBanner('Esta persona ya registró su ingreso en recepción y no puede retirarse.');
      return;
    }
    if (!window.confirm(`¿Retirar a ${guest.full_name} de la lista? Si tenía mesa asignada, su puesto quedará libre.`)) {
      return;
    }
    setGuestErrorBanner(null);
    setGuestSuccessBanner(null);
    try {
      if (isDemoSandbox) {
        updateDemoState((prev) => {
          const nextAssignments = { ...prev.assignments };
          delete nextAssignments[guest.guest_id];
          return {
            ...prev,
            manualGuests: prev.manualGuests.filter((g) => g.guest_id !== guest.guest_id),
            assignments: nextAssignments,
          };
        });
        setGuestSuccessBanner(`${guest.full_name} fue retirado y su puesto liberado.`);
        return;
      }
      await clientRemoveGuestRecord(eventId, guest.guest_id);
      await syncRemoteCaches();
      setGuestSuccessBanner(`${guest.full_name} fue retirado y su puesto liberado.`);
    } catch (err) {
      setGuestErrorBanner(err instanceof Error ? err.message : 'No fue posible retirar el registro.');
    }
  }

  // Operaciones compartidas de Mis mesas
  async function handleCreateTable(input: { table_number: number; table_name: string; capacity: number; notes: string }) {
    setSeatingBusy(true);
    setSeatingError(null);
    setSeatingSuccess(null);
    try {
      if (isDemoSandbox) {
        if (demoLocalState.tables.some((t) => t.table_number === input.table_number)) {
          throw new Error('Ya existe una mesa con ese número.');
        }
        updateDemoState((prev) => ({
          ...prev,
          tables: [...prev.tables, { id: `demo-tbl-${Date.now()}`, ...input }].sort(
            (a, b) => a.table_number - b.table_number,
          ),
        }));
        setSeatingSuccess(`Mesa ${input.table_number} creada.`);
        return;
      }
      await createEventTable(eventId, input);
      await syncRemoteCaches();
      setSeatingSuccess(`Mesa ${input.table_number} creada correctamente.`);
    } catch (err) {
      setSeatingError(err instanceof Error ? err.message : 'No fue posible crear la mesa.');
      throw err;
    } finally {
      setSeatingBusy(false);
    }
  }

  async function handleUpdateTable(tableId: string, input: { table_number: number; table_name: string; capacity: number; notes: string }) {
    setSeatingBusy(true);
    setSeatingError(null);
    setSeatingSuccess(null);
    try {
      if (isDemoSandbox) {
        updateDemoState((prev) => ({
          ...prev,
          tables: prev.tables
            .map((t) => (t.id === tableId ? { ...t, ...input } : t))
            .sort((a, b) => a.table_number - b.table_number),
        }));
        setSeatingSuccess(`Mesa ${input.table_number} actualizada.`);
        return;
      }
      await updateEventTable(eventId, tableId, input);
      await syncRemoteCaches();
      setSeatingSuccess(`Mesa ${input.table_number} actualizada.`);
    } catch (err) {
      setSeatingError(err instanceof Error ? err.message : 'No fue posible actualizar la mesa.');
      throw err;
    } finally {
      setSeatingBusy(false);
    }
  }

  async function handleDeleteTable(tableId: string) {
    setSeatingBusy(true);
    setSeatingError(null);
    setSeatingSuccess(null);
    try {
      if (isDemoSandbox) {
        updateDemoState((prev) => {
          const nextAssignments = { ...prev.assignments };
          for (const [gid, tid] of Object.entries(nextAssignments)) {
            if (tid === tableId) delete nextAssignments[gid];
          }
          return {
            ...prev,
            tables: prev.tables.filter((t) => t.id !== tableId),
            assignments: nextAssignments,
          };
        });
        setSeatingSuccess('Mesa eliminada y puestos liberados.');
        return;
      }
      await deleteEventTable(eventId, tableId);
      await syncRemoteCaches();
      setSeatingSuccess('Mesa eliminada y puestos liberados.');
    } catch (err) {
      setSeatingError(err instanceof Error ? err.message : 'No fue posible eliminar la mesa.');
    } finally {
      setSeatingBusy(false);
    }
  }

  async function handleAssignGuestToTable(guestId: string, tableId: string | null) {
    setSeatingBusy(true);
    setSeatingError(null);
    setSeatingSuccess(null);
    try {
      if (isDemoSandbox) {
        if (tableId) {
          const targetTable = effectiveTables.find((t) => t.id === tableId);
          const alreadyThere = demoLocalState.assignments[guestId] === tableId;
          if (targetTable && !alreadyThere && targetTable.assignments.length >= targetTable.capacity) {
            throw new Error(`La Mesa ${targetTable.table_number} ya alcanzó su capacidad máxima (${targetTable.capacity} puestos).`);
          }
        }
        updateDemoState((prev) => {
          const next = { ...prev.assignments };
          if (tableId) next[guestId] = tableId;
          else delete next[guestId];
          return { ...prev, assignments: next };
        });
        setSeatingSuccess(tableId ? 'Invitado ubicado en la mesa.' : 'Invitado retirado de la mesa.');
        return;
      }
      await assignGuestToTable(eventId, guestId, tableId);
      await syncRemoteCaches();
      setSeatingSuccess(tableId ? 'Invitado ubicado en la mesa.' : 'Invitado retirado de la mesa.');
    } catch (err) {
      setSeatingError(err instanceof Error ? err.message : 'No fue posible asignar el puesto.');
    } finally {
      setSeatingBusy(false);
    }
  }

  async function handleAssignGroupToTable(groupId: string, tableId: string | null) {
    setSeatingBusy(true);
    setSeatingError(null);
    setSeatingSuccess(null);
    try {
      if (isDemoSandbox) {
        const members = effectiveSeatingGuests.filter(
          (g) => g.group_id === groupId && g.attendance_status !== 'declined',
        );
        if (tableId) {
          const targetTable = effectiveTables.find((t) => t.id === tableId);
          const othersCount = targetTable
            ? targetTable.assignments.filter((a) => !members.some((m) => m.id === a.guest.id)).length
            : 0;
          if (targetTable && othersCount + members.length > targetTable.capacity) {
            throw new Error(
              `La Mesa ${targetTable.table_number} no tiene suficientes puestos libres para esta familia (${Math.max(0, targetTable.capacity - othersCount)} libres, ${members.length} requeridos).`,
            );
          }
        }
        updateDemoState((prev) => {
          const next = { ...prev.assignments };
          for (const m of members) {
            if (tableId) next[m.id] = tableId;
            else delete next[m.id];
          }
          return { ...prev, assignments: next };
        });
        setSeatingSuccess(tableId ? `Familia ubicada (${members.length} personas).` : 'Familia retirada de la mesa.');
        return;
      }
      await assignGroupToTable(eventId, groupId, tableId);
      await syncRemoteCaches();
      setSeatingSuccess(tableId ? 'Familia ubicada en la mesa.' : 'Familia retirada de la mesa.');
    } catch (err) {
      setSeatingError(err instanceof Error ? err.message : 'No fue posible asignar la familia.');
    } finally {
      setSeatingBusy(false);
    }
  }

  const tabs = useMemo(() => {
    const list: Array<{ id: ClientPortalTab; label: string; Icon: typeof LayoutDashboard }> = [
      { id: 'resumen', label: 'Resumen', Icon: LayoutDashboard },
    ];
    if (rsvpEnabled) {
      list.push({ id: 'mis_invitados', label: 'Mis invitados', Icon: Users });
      list.push({ id: 'mis_mesas', label: 'Mis mesas', Icon: UtensilsCrossed });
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
    return effectiveGuests.filter((g) => {
      if (rsvpFilter === 'confirmed' && g.attendance_status !== 'confirmed') return false;
      if (rsvpFilter === 'pending' && g.attendance_status !== 'pending') return false;
      if (rsvpFilter === 'declined' && g.attendance_status !== 'declined') return false;
      if (rsvpFilter === 'partial' && g.group_status !== 'partial') return false;
      if (!q) return true;
      return (
        g.full_name.toLowerCase().includes(q) || g.group_name.toLowerCase().includes(q)
      );
    });
  }, [effectiveGuests, rsvpFilter, rsvpSearch]);
  const visibleRsvpFilters: Array<{ id: RsvpFilter; label: string }> = [
    { id: 'all', label: 'Todos' },
    { id: 'confirmed', label: isSimpleRsvp ? 'Sí asistirán' : 'Confirmados' },
    ...(effectiveStats.pending_guests ? [{ id: 'pending' as const, label: 'Pendientes' }] : []),
    ...(effectiveStats.partial_groups ? [{ id: 'partial' as const, label: 'Parciales' }] : []),
    { id: 'declined', label: 'No asistirán' },
  ];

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
  const socialGalleryHref = isDemoSandbox
    ? '/social/boda-valeria-alejandro?tab=galeria'
    : `/social/${slug}?tab=galeria`;
  const dedicationsHref = isDemoSandbox
    ? '/social/boda-valeria-alejandro?tab=mensajes'
    : `/social/${slug}?tab=mensajes`;
  const liveScreenHref = isDemoSandbox ? `/boda/pantalla` : `/live/${slug}`;
  const isPublished = eventStatus === 'published' || eventStatus === 'live';

  const confirmedNames = useMemo(
    () => effectiveGuests.filter((g) => g.attendance_status === 'confirmed'),
    [effectiveGuests],
  );
  const declinedNames = useMemo(
    () => effectiveGuests.filter((g) => g.attendance_status === 'declined'),
    [effectiveGuests],
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#342D27]">
      {/* Cabecera editorial Luxury Light */}
      <header className="sticky top-0 z-40 border-b border-[#E5D8C5] bg-[#FFFDFA]/94 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-4">
            <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="sm" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#876637]">
                  Mi celebración · Aurevia
                </p>
                {isDemoSandbox && (
                  <span className="rounded-full border border-[#B99A65]/50 bg-[#EDE2D2]/75 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#876637]">
                    Demostración local aislada
                  </span>
                )}
              </div>
              <h1 className="font-serif text-2xl font-semibold text-[#342D27] sm:text-3xl">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {userEmail && (
              <span className="rounded-full border border-[#E5D8C5] bg-[#FAF7F2] px-3 py-1.5 font-medium text-[#716457]">
                {userEmail}
              </span>
            )}
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5D8C5] bg-[#FFFDFA] px-3.5 py-1.5 font-semibold text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#FAF7F2]"
              >
                <LogOut className="h-3.5 w-3.5 text-[#876637]" />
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
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#342D27] shadow-sm'
                      : 'border border-[#E5D8C5] bg-[#FFFDFA] text-[#68574A] hover:border-[#B99A65]'
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#876637]" />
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
         * 1. RESUMEN PARA ANFITRIONES
         * ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'resumen' && (
          <div className="space-y-6">
            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-[28px] border border-[#E5D8C5] bg-[#FFFDFA] p-6 shadow-luxury md:col-span-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#876637]">
                  Bienvenidos · {subtitle}
                </p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-[#342D27]">
                  {title}
                </h2>
                <p className="mt-1.5 text-xs text-[#716457]">
                  Consulta tus confirmaciones, recuerdos compartidos y accesos autorizados de forma clara y directa.
                </p>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#716457]">
                  {normalizeEventDate(eventDate) && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#B99A65]" />
                      {formatSafeEventDate(eventDate, { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  )}
                  {venueName && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[#B99A65]" />
                      {venueName}
                    </span>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider ${
                      isPublished
                        ? 'border-[#B99A65]/55 bg-[#EDE2D2]/80 text-[#342D27]'
                        : 'border-amber-300 bg-amber-50 text-amber-900'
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
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#B99A65] bg-gradient-to-r from-[#EDE2D2] via-[#E5D3B8] to-[#EDE2D2] px-4 py-2 text-xs font-bold text-[#342D27] shadow-sm transition hover:brightness-[1.03]"
                      >
                        <span>Ver mi invitación</span>
                        <ExternalLink className="h-3.5 w-3.5 text-[#876637]" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          const fullUrl = `${window.location.origin}${publicInviteHref}`;
                          void navigator.clipboard.writeText(fullUrl);
                          setCopiedInvite(true);
                          window.setTimeout(() => setCopiedInvite(false), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E5D8C5] bg-[#FAF7F2] px-4 py-2 text-xs font-semibold text-[#68574A] transition hover:border-[#B99A65]"
                      >
                        {copiedInvite ? (
                          <Check className="h-3.5 w-3.5 text-[#876637]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#B99A65]" />
                        )}
                        <span>{copiedInvite ? 'Enlace copiado' : 'Copiar enlace'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-[28px] border border-[#E5D8C5] bg-[#FFFDFA] p-6 shadow-luxury">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#876637]">
                    Experiencias disponibles
                  </p>
                  <ul className="mt-3 space-y-2 text-xs font-medium text-[#342D27]">
                    <li className="flex items-center justify-between">
                      <span className="text-[#716457]">Confirmaciones RSVP</span>
                      <strong>{rsvpEnabled ? 'Activo' : 'No incluido'}</strong>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="text-[#716457]">Fotos y galería Social</span>
                      <strong>{socialEnabled ? 'Activo' : 'No incluido'}</strong>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="text-[#716457]">Pantalla gigante Live</span>
                      <strong>{bigScreenEnabled ? 'Activo' : 'No incluido'}</strong>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="text-[#716457]">Aurevia Play</span>
                      <strong>
                        {isDemoSandbox
                          ? playEnabled
                            ? playEditingLocked
                              ? 'Bloqueado'
                              : 'Disponible'
                            : 'No incluido'
                          : individualEditing
                            ? 'Disponible'
                            : 'No habilitado'}
                      </strong>
                    </li>
                  </ul>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {rsvpEnabled && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveTab('mis_invitados')}
                      >
                        Mis invitados
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveTab('mis_mesas')}
                      >
                        Mis mesas
                      </Button>
                    </>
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

            {/* Accesos directos autorizados a recuerdos y pantalla en vivo */}
            {(socialEnabled || bigScreenEnabled) && isPublished && (
              <div className="grid gap-3 sm:grid-cols-3">
                {socialEnabled && (
                  <a
                    href={socialGalleryHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-2xl border border-[#E5D8C5] bg-[#FFFDFA] p-4 transition hover:border-[#B99A65]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EDE2D2] text-[#876637]">
                        <Camera className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#342D27]">Fotografías y galería</p>
                        <p className="text-[11px] text-[#716457]">Ver fotos y álbum compartido</p>
                      </div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-[#B99A65]" />
                  </a>
                )}

                {socialEnabled && (
                  <a
                    href={dedicationsHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-2xl border border-[#E5D8C5] bg-[#FFFDFA] p-4 transition hover:border-[#B99A65]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EDE2D2] text-[#876637]">
                        <Heart className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#342D27]">Dedicatorias</p>
                        <p className="text-[11px] text-[#716457]">Leer mensajes y firmas</p>
                      </div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-[#B99A65]" />
                  </a>
                )}

                {bigScreenEnabled && (
                  <a
                    href={liveScreenHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-2xl border border-[#E5D8C5] bg-[#FFFDFA] p-4 transition hover:border-[#B99A65]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EDE2D2] text-[#876637]">
                        <MonitorPlay className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#342D27]">Aurevia Live 16:9</p>
                        <p className="text-[11px] text-[#716457]">Abrir pantalla de recuerdos</p>
                      </div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-[#B99A65]" />
                  </a>
                )}
              </div>
            )}

            {rsvpEnabled && (
              <>
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                  <button
                    type="button"
                    onClick={() => {
                      setRsvpFilter('confirmed');
                      setActiveTab('mis_invitados');
                    }}
                    className="rounded-3xl border border-[#B99A65]/55 bg-[#FFFDFA] p-5 text-left shadow-sm transition hover:border-[#B99A65]"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#876637]">
                      Personas confirmadas
                    </p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-[#342D27]">
                      {effectiveStats.confirmed_guests}
                    </p>
                  </button>

                  {effectiveStats.pending_guests > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setRsvpFilter('pending');
                        setActiveTab('mis_invitados');
                      }}
                      className="rounded-3xl border border-[#E5D8C5] bg-[#FFFDFA] p-5 text-left shadow-sm transition hover:border-[#B99A65]"
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#716457]">
                        Invitados pendientes
                      </p>
                      <p className="mt-1 font-serif text-3xl font-semibold text-[#342D27]">
                        {effectiveStats.pending_guests}
                      </p>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveTab('mis_mesas')}
                    className="rounded-3xl border border-[#E5D8C5] bg-[#FFFDFA] p-5 text-left shadow-sm transition hover:border-[#B99A65]"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#876637]">
                      Mesas creadas
                    </p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-[#342D27]">
                      {effectiveStats.total_tables}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('mis_mesas')}
                    className="rounded-3xl border border-[#E5D8C5] bg-[#FFFDFA] p-5 text-left shadow-sm transition hover:border-[#B99A65]"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#876637]">
                      Con mesa asignada
                    </p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-[#342D27]">
                      {effectiveStats.assigned_confirmed}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('mis_mesas')}
                    className="rounded-3xl border border-[#E5D8C5] bg-[#FFFDFA] p-5 text-left shadow-sm transition hover:border-[#B99A65]"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#716457]">
                      Confirmados sin mesa
                    </p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-[#342D27]">
                      {effectiveStats.unassigned_confirmed}
                    </p>
                  </button>
                </div>

                {/* Vista directa: Quién viene / Quién no viene */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-[26px] border border-[#E5D8C5] bg-[#FFFDFA] p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#876637]">
                        Quienes asistirán ({confirmedNames.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setRsvpFilter('confirmed');
                          setActiveTab('mis_invitados');
                        }}
                        className="text-xs font-semibold text-[#876637] underline underline-offset-4"
                      >
                        Ver todos
                      </button>
                    </div>
                    {confirmedNames.length === 0 ? (
                      <p className="mt-3 text-xs text-[#716457]">
                        Aún no hay confirmaciones registradas.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-2 text-xs">
                        {confirmedNames.slice(0, 5).map((g) => (
                          <li
                            key={g.guest_id}
                            className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-3 py-2"
                          >
                            <span className="font-semibold text-[#342D27]">{g.full_name}</span>
                            <span className="text-[11px] text-[#716457]">{g.group_name}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-[26px] border border-[#E5D8C5] bg-[#FFFDFA] p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#716457]">
                        Quienes no asistirán ({declinedNames.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setRsvpFilter('declined');
                          setActiveTab('mis_invitados');
                        }}
                        className="text-xs font-semibold text-[#68574A] underline underline-offset-4"
                      >
                        Ver todos
                      </button>
                    </div>
                    {declinedNames.length === 0 ? (
                      <p className="mt-3 text-xs text-[#716457]">
                        Ningún invitado ha declinado hasta ahora.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-2 text-xs">
                        {declinedNames.slice(0, 5).map((g) => (
                          <li
                            key={g.guest_id}
                            className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-3 py-2"
                          >
                            <span className="font-semibold text-[#342D27]">{g.full_name}</span>
                            <span className="text-[11px] text-[#716457]">{g.group_name}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * 2. MIS INVITADOS (RSVP REAL DE SUPABASE SIN TOKENS NI DATOS PRIVADOS)
         * ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'mis_invitados' && rsvpEnabled && (
          <div className="space-y-5 rounded-[30px] border border-[#E5D8C5] bg-[#FFFDFA] p-6 shadow-luxury sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#876637]">
                  Organizar mi celebración · Lista unificada
                </p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-[#342D27]">
                  Mis invitados ({effectiveStats.total_guests})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setGuestModalMode('create');
                    setEditingGuest(null);
                    setGuestModalError(null);
                    setGuestModalOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  + Añadir invitado
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={filteredGuests.length === 0}
                  onClick={handleDownloadLimitedCsv}
                >
                  <Download className="h-3.5 w-3.5 text-[#876637]" />
                  Exportar CSV ({filteredGuests.length})
                </Button>
              </div>
            </div>

            {guestSuccessBanner && (
              <div role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{guestSuccessBanner}</span>
              </div>
            )}
            {guestErrorBanner && (
              <div role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{guestErrorBanner}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#B99A65]/50 bg-[#FAF7F2] p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#876637]">
                  Personas confirmadas
                </span>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">
                  {effectiveStats.confirmed_guests}
                </p>
              </div>
              <div className="rounded-2xl border border-[#EDE2D2] bg-[#FAF7F2] p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#876637]">
                  Con mesa asignada
                </span>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">
                  {effectiveStats.assigned_confirmed}
                </p>
              </div>
              <div className="rounded-2xl border border-[#EDE2D2] bg-[#FAF7F2] p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#716457]">
                  Pendientes de mesa
                </span>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">
                  {effectiveStats.unassigned_confirmed}
                </p>
              </div>
              <div className="rounded-2xl border border-[#EDE2D2] bg-[#FAF7F2] p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                  No asistirán
                </span>
                <p className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">
                  {effectiveStats.declined_guests}
                </p>
              </div>
            </div>

            {/* Barra de búsqueda y filtros */}
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#716457]" />
                <input
                  type="search"
                  value={rsvpSearch}
                  onChange={(e) => setRsvpSearch(e.target.value)}
                  placeholder="Buscar por invitado o familia…"
                  className="w-full rounded-full border border-[#E5D8C5] bg-[#FAF7F2] py-2.5 pl-10 pr-4 text-xs text-[#342D27] outline-none focus:border-[#B99A65]"
                />
              </div>

              <div className="play-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                {visibleRsvpFilters.map((f) => {
                  const active = rsvpFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setRsvpFilter(f.id)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#342D27]'
                          : 'border border-[#E5D8C5] bg-[#FFFDFA] text-[#716457] hover:border-[#B99A65]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredGuests.length === 0 ? (
              <p className="rounded-2xl bg-[#FAF7F2] p-6 text-center text-xs text-[#716457]">
                {effectiveGuests.length === 0
                  ? 'Aún no hay invitados registrados. Usa «+ Añadir invitado» para agregar confirmaciones recibidas por llamada o WhatsApp.'
                  : 'Ningún invitado coincide con la búsqueda o filtro seleccionado.'}
              </p>
            ) : (
              <div className="divide-y divide-[#EDE2D2] rounded-2xl border border-[#E5D8C5]">
                {filteredGuests.map((g) => {
                  const origin = resolveGuestOrigin(g.category_label);
                  const isPossibleDuplicate = duplicateNameKeys.has(normalizeNameKey(g.full_name));
                  return (
                    <div
                      key={g.guest_id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-[#342D27]">{g.full_name}</p>
                          {g.role_in_group === 'companion' && (
                            <span className="rounded-full bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-medium text-[#716457]">
                              Acompañante
                            </span>
                          )}
                          <span className="rounded-full border border-[#E5D8C5] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#68574A]">
                            {origin.label}
                          </span>
                          {g.table_number && (
                            <span className="rounded-full border border-[#B99A65]/50 bg-[#EDE2D2]/80 px-2 py-0.5 text-[10px] font-bold text-[#342D27]">
                              Mesa {g.table_number}{g.table_name ? ` · ${g.table_name}` : ''}
                            </span>
                          )}
                          {isPossibleDuplicate && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                              Posible duplicado
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#716457]">
                          {g.group_name}{!isSimpleRsvp && ` · Cupo familiar: ${g.group_quota}`}
                          {g.dietary_notes && ` · Dieta: ${g.dietary_notes}`}
                          {g.observations && ` · ${g.observations}`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {g.attendance_status === 'confirmed' && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#B99A65]/55 bg-[#EDE2D2]/80 px-3 py-1 text-[11px] font-bold text-[#342D27]">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#876637]" />
                            Confirmado
                          </span>
                        )}
                        {g.attendance_status === 'pending' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">
                            <Clock className="h-3.5 w-3.5" />
                            Pendiente
                          </span>
                        )}
                        {g.attendance_status === 'declined' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-800">
                            <XCircle className="h-3.5 w-3.5" />
                            No asiste
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setGuestModalMode('edit');
                            setEditingGuest(g);
                            setGuestModalError(null);
                            setGuestModalOpen(true);
                          }}
                          aria-label={`Editar a ${g.full_name}`}
                          className="rounded-lg border border-[#E5D8C5] bg-white p-1.5 text-[#68574A] transition hover:border-[#B99A65] hover:text-[#342D27]"
                          title="Editar invitado"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveGuest(g)}
                          aria-label={`Retirar a ${g.full_name}`}
                          className="rounded-lg border border-[#E5D8C5] bg-white p-1.5 text-[#68574A] transition hover:border-rose-300 hover:text-rose-700"
                          title="Retirar registro"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * 3. MIS MESAS (INFRAESTRUCTURA COMPARTIDA CON AUREVIA GUEST)
         * ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'mis_mesas' && rsvpEnabled && (
          <SharedSeatingBoard
            tables={effectiveTables}
            guests={effectiveSeatingGuests}
            isLoading={!isDemoSandbox && tablesQuery.isLoading}
            isBusy={seatingBusy}
            errorText={seatingError}
            successText={seatingSuccess}
            onCreateTable={handleCreateTable}
            onUpdateTable={handleUpdateTable}
            onDeleteTable={handleDeleteTable}
            onAssignGuest={handleAssignGuestToTable}
            onAssignGroup={handleAssignGroupToTable}
            exportSlug={slug}
          />
        )}

        {/* ═════════════════════════════════════════════════════════════════════
         * 4. MIS JUEGOS (EDITOR SIMPLIFICADO)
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

      <ClientGuestFormModal
        open={guestModalOpen}
        mode={guestModalMode}
        initialGuest={editingGuest}
        existingGuests={effectiveGuests}
        tables={tableOptions}
        showDietaryField={config.rsvpFields?.dietaryRestrictions !== false}
        isSubmitting={guestSaving}
        errorMessage={guestModalError}
        onClose={() => setGuestModalOpen(false)}
        onSubmit={handleSaveManualOrEditedGuest}
      />
    </div>
  );
}

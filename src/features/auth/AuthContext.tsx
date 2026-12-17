import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { queryClient } from '@/lib/queryClient';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type { ProfileRecord } from '@/types/event.types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: ProfileRecord | null;
  isLoading: boolean;
  isAdminAuthorized: boolean;
  isVerifiedClientUser: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  sendClientMagicLinkOrOtp: (email: string, emailRedirectTo?: string) => Promise<void>;
  verifyClientEmailOtp: (email: string, token: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  signUpClientAccount: (
    email: string,
    password: string,
    fullName: string,
    emailRedirectTo?: string,
  ) => Promise<{ needsEmailConfirm: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function authErrorInSpanish(error: { message: string }) {
  const message = error.message.toLowerCase();
  if (message.includes('invalid login credentials')) return 'El correo o la contraseña no son correctos.';
  if (message.includes('email not confirmed')) return 'Confirma tu correo electrónico antes de iniciar sesión.';
  if (message.includes('user not found')) return 'No encontramos una cuenta con ese correo. Si es tu primera vez, solicita acceso al administrador.';
  if (message.includes('password should be at least') || message.includes('weak password')) return 'La contraseña debe tener al menos 8 caracteres.';
  if (message.includes('auth session missing') || message.includes('session from recovery')) return 'El enlace de recuperación venció o no se abrió en esta sesión. Solicita uno nuevo desde este equipo.';
  if (message.includes('otp_expired') || message.includes('email link is invalid or has expired')) return 'El enlace de recuperación venció o ya fue usado. Solicita uno nuevo desde este equipo.';
  if (message.includes('over_email_send_rate_limit') || message.includes('email rate limit exceeded')) return 'Supabase alcanzó su límite de dos correos por hora. Usa el enlace de recuperación que ya recibiste o espera una hora antes de solicitar otro.';
  if (message.includes('rate limit') || message.includes('too many requests')) return 'Se hicieron muchos intentos. Espera unos minutos y vuelve a intentarlo.';
  if (message.includes('network') || message.includes('fetch')) return 'No fue posible conectar con Aurevia. Revisa tu conexión e inténtalo de nuevo.';
  return 'No fue posible completar la autenticación. Verifica los datos e inténtalo de nuevo.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const lastUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    const supabase = getSupabaseClient();
    let mounted = true;
    let revision = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function applySession(nextSession: Session | null) {
      if (!mounted) return;
      const currentRevision = ++revision;
      if (timer !== undefined) clearTimeout(timer);
      const nextUserId = nextSession?.user?.id ?? null;
      if (lastUserIdRef.current !== nextUserId) {
        queryClient.clear();
      }
      lastUserIdRef.current = nextUserId;
      setSession(nextSession);
      setProfile(null);

      if (!nextSession?.user || nextSession.user.is_anonymous) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      // Salir del callback de Auth antes de realizar otra consulta a Supabase.
      const userId = nextSession.user.id;
      timer = setTimeout(() => {
        void (async () => {
          try {
            if (nextSession.user.email_confirmed_at) {
              // Vincula automáticamente pre-autorizaciones de «Mi celebración» asociadas a este correo verificado
              await supabase.rpc('claim_verified_client_authorizations' as never).then(() => undefined, () => undefined);
            }
            const { data, error } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', userId)
              .maybeSingle();
            if (error) throw error;
            if (!mounted || currentRevision !== revision || lastUserIdRef.current !== userId) return;
            const record = data as ProfileRecord | null;
            setProfile(record?.id === userId ? record : null);
          } catch (error) {
            if (mounted && currentRevision === revision) {
              setProfile(null);
              console.warn('Aurevia: no se pudo verificar el perfil administrativo.');
            }
          } finally {
            if (mounted && currentRevision === revision) setIsLoading(false);
          }
        })();
      }, 0);
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      applySession(nextSession);
    });

    // Respaldo para la carga inicial, sin sobrescribir eventos de Auth más recientes.
    const initialRevision = revision;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (mounted && revision === initialRevision) applySession(error ? null : data.session);
    }).catch(() => {
      if (mounted && revision === initialRevision) applySession(null);
    });

    return () => {
      mounted = false;
      revision++;
      if (timer !== undefined) clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  async function signInWithEmail(email: string, password: string) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(authErrorInSpanish(error));
  }

  async function requestPasswordReset(email: string) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/admin/login?recovery=1`,
    });
    if (error) throw new Error(authErrorInSpanish(error));
  }

  async function updatePassword(password: string) {
    const supabase = getSupabaseClient();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const session = sessionData.session;
    if (sessionError || !session || !session.expires_at || session.expires_at * 1000 <= Date.now()) {
      throw new Error('El enlace de recuperación venció o no se abrió en esta sesión. Solicita uno nuevo desde este equipo.');
    }
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || userData.user?.id !== session.user.id) {
      throw new Error('La sesión de recuperación no pudo verificarse. Abre nuevamente el enlace seguro.');
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(authErrorInSpanish(error));
  }

  /**
   * Registro exclusivo para clientes anfitriones en /mi-celebracion/:eventSlug.
   * El trigger handle_new_user en Supabase asigna siempre rol 'guest' (nunca organizador ni superadmin).
   */
  async function signUpClientAccount(
    email: string,
    password: string,
    fullName: string,
    emailRedirectTo?: string,
  ) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo,
      },
    });
    if (error) throw error;
    return { needsEmailConfirm: Boolean(data.user && !data.session) };
  }

  async function sendClientMagicLinkOrOtp(email: string, emailRedirectTo?: string) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo,
        shouldCreateUser: true,
      },
    });
    if (error) throw new Error(authErrorInSpanish(error));
  }

  async function verifyClientEmailOtp(email: string, token: string) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: 'email',
    });
    if (error) throw new Error(authErrorInSpanish(error));
  }

  async function signOut() {
    if (!isSupabaseConfigured) return;
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    lastUserIdRef.current = null;
    setSession(null);
    setProfile(null);
    queryClient.clear();
  }

  const user = session?.user ?? null;

  // Acceso administrativo exclusivo para superadmin verificado
  const isAdminAuthorized = Boolean(
    user &&
      !user.is_anonymous &&
      profile &&
      !profile.is_anonymous &&
      profile.id === user.id &&
      profile.role === 'superadmin',
  );

  // Cliente autenticado con correo verificado (su autorización por evento se valida en servidor por RPC)
  const isVerifiedClientUser = Boolean(
    user && !user.is_anonymous && Boolean(user.email_confirmed_at),
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        isLoading,
        isAdminAuthorized,
        isVerifiedClientUser,
        signInWithEmail,
        sendClientMagicLinkOrOtp,
        verifyClientEmailOtp,
        requestPasswordReset,
        updatePassword,
        signUpClientAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  return ctx;
}

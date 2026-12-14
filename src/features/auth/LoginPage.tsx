import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Crown, Lock, Mail } from 'lucide-react';
import { useAuth } from './AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

export function LoginPage() {
  const { isAdminAuthorized, signInWithEmail, requestPasswordReset, updatePassword, signOut, isLoading, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const recovery = searchParams.get('recovery') === '1';
  const resetSent = searchParams.get('sent') === '1';

  useEffect(() => {
    if (recovery && user?.email) setEmail(user.email);
  }, [recovery, user?.email]);

  if (!isLoading && isAdminAuthorized && !recovery) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!isSupabaseConfigured) {
      setErrorMsg(
        'Faltan variables de Supabase (.env.local). Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY antes de autenticar.',
      );
      return;
    }

    setSubmitting(true);
    try {
      if (recovery) {
        if (!isAdminAuthorized) throw new Error('La sesión de recuperación no pertenece a una cuenta administradora autorizada.');
        if (password !== confirmPassword) throw new Error('Las contraseñas no coinciden.');
        await updatePassword(password);
        const verifiedEmail = email.trim();
        await signOut();
        await signInWithEmail(verifiedEmail, password);
        setPassword('');
        setConfirmPassword('');
        setSuccessMsg('Contraseña actualizada e inicio de sesión verificado.');
        setSearchParams({}, { replace: true });
      } else {
        await signInWithEmail(email.trim(), password);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No fue posible completar la autenticación.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordReset() {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!email.trim()) {
      setErrorMsg('Escribe tu correo electrónico para enviarte un enlace seguro.');
      return;
    }
    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSuccessMsg('Si la cuenta existe, enviaremos un enlace para establecer una contraseña. Revisa tu correo.');
      setSearchParams({ sent: '1' }, { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible enviar el enlace.');
    } finally {
      setSubmitting(false);
    }
  }

  const hasNonAdminSession = Boolean(!isLoading && user && !user.is_anonymous && !isAdminAuthorized);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#B99A65]/55 bg-[#EDE2D2] text-[#876637] shadow-luxury">
          <Crown className="h-6 w-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-[0.2em] text-[#342D27]">
          AUREVIA
        </h1>
        <p className="mt-1 text-xs uppercase tracking-[0.25em] text-[#876637]">
          Consola Administrativa Exclusiva
        </p>
      </div>

      <Card className="w-full max-w-md border-[#D9C8B3] bg-[#FFFDFA] p-6 shadow-luxury sm:p-8">
        {!isSupabaseConfigured && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-bold">Supabase pendiente de configuración</p>
              <p className="mt-0.5 leading-relaxed">
                Copia <code className="font-mono font-semibold">.env.example</code> a{' '}
                <code className="font-mono font-semibold">.env.local</code> y agrega tu URL y Anon Key.
              </p>
            </div>
          </div>
        )}

        <p className="mb-6 text-center text-xs font-medium text-[#57483D]">
          {recovery ? 'Establece una contraseña nueva para tu cuenta.' : 'Acceso reservado exclusivamente al administrador autorizado de Aurevia.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Input
              label="Correo electrónico"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="administrador@aurevia.com"
            />
            <Mail className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-[#7A6351]" />
          </div>

          <div className="relative">
            <Input
              label={recovery ? 'Nueva contraseña' : 'Contraseña'}
              type="password"
              required
              minLength={8}
              autoComplete={recovery ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            <Lock className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-[#7A6351]" />
          </div>

          {recovery && <Input label="Confirma la nueva contraseña" type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />}

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}
          {successMsg && <div role="status" className="rounded-xl border border-[#B99A65]/50 bg-[#EDE2D2]/65 px-3.5 py-2.5 text-xs font-medium text-[#342D27]">{successMsg}</div>}

          {hasNonAdminSession && !errorMsg && (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <p className="font-semibold">Esta cuenta no tiene permisos administrativos.</p>
              <p className="opacity-85">
                Si eres anfitrión de un evento, ingresa desde el enlace privado{' '}
                <code className="font-mono">/mi-celebracion/tu-evento</code> compartido por Aurevia.
              </p>
              <button
                type="button"
                onClick={() => void signOut()}
                className="font-bold underline"
              >
                Cerrar esta sesión para cambiar de cuenta
              </button>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full !bg-[#876637] !bg-none !text-[#FFFDFA] hover:!bg-[#6E512A]"
            isLoading={submitting || isLoading}
          >
            {recovery ? 'Guardar contraseña' : 'Entrar al panel'}
          </Button>
          {!recovery && <button type="button" disabled={submitting} onClick={() => void handlePasswordReset()} className="w-full py-2 text-sm font-medium text-[#6B4E23] underline-offset-4 hover:text-[#342D27] hover:underline disabled:opacity-50">Olvidé mi contraseña</button>}
          {resetSent && !successMsg && <p role="status" className="text-center text-xs text-emeraldDeep">Solicita el enlace nuevamente si no llega. Revisa también la carpeta de correo no deseado.</p>}
        </form>
      </Card>
    </div>
  );
}

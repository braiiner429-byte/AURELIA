import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertTriangle, Crown, Lock, Mail, User as UserIcon } from 'lucide-react';
import { useAuth } from './AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

export function LoginPage() {
  const { isAdminAuthorized, signInWithEmail, signUpOrganizer } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAdminAuthorized) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isSupabaseConfigured) {
      setErrorMsg(
        'Faltan variables de Supabase (.env.local). Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY antes de autenticar.',
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password);
        navigate('/admin', { replace: true });
      } else {
        if (fullName.trim().length < 2) {
          throw new Error('Ingresa tu nombre completo.');
        }
        const { needsEmailConfirm } = await signUpOrganizer(email.trim(), password, fullName.trim());
        if (needsEmailConfirm) {
          setInfoMsg(
            'Cuenta creada. Revisa tu bandeja de correo para confirmar tu cuenta antes de iniciar sesión.',
          );
          setMode('login');
        } else {
          navigate('/admin', { replace: true });
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible completar la autenticación.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-champagne/60 bg-emeraldDeep text-champagne shadow-luxury">
          <Crown className="h-6 w-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-[0.2em] text-emeraldDeep">
          AUREVIA
        </h1>
        <p className="mt-1 text-xs uppercase tracking-[0.25em] text-champagne-dark">
          Consola Administrativa Multi-Evento
        </p>
      </div>

      <Card className="w-full max-w-md p-6 sm:p-8">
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

        <div className="mb-6 grid grid-cols-2 rounded-xl bg-ivory-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition ${
              mode === 'login'
                ? 'bg-emeraldDeep text-ivory shadow'
                : 'text-graphite-muted hover:text-emeraldDeep'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
            }}
            className={`rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition ${
              mode === 'register'
                ? 'bg-emeraldDeep text-ivory shadow'
                : 'text-graphite-muted hover:text-emeraldDeep'
            }`}
          >
            Crear Cuenta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="relative">
              <Input
                label="Nombre completo"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ej. Valeria Mendoza"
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="organizador@aurevia.com"
            />
            <Mail className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-graphite-light" />
          </div>

          <div className="relative">
            <Input
              label="Contraseña"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            <Lock className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-graphite-light" />
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {infoMsg}
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={submitting}>
            {mode === 'login' ? 'Entrar al Panel' : 'Registrar Organizador'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, Lock, MapPin, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  validateGuestEventAccess,
  type GuestEventPayload,
} from '@/features/events/api/eventsApi';
import { isSupabaseConfigured } from '@/lib/supabase';
import { formatEventDate } from '@/lib/utils';

export function PublicEventGatePage() {
  const { slug } = useParams<{ slug: string }>();
  const [payload, setPayload] = useState<GuestEventPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function runValidation(inputPin?: string) {
    if (!slug || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await validateGuestEventAccess(slug, inputPin);
      setPayload(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible validar el acceso al evento.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void runValidation();
  }, [slug]);

  function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    void runValidation(pin);
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <Card className="max-w-md p-6 text-center">
          <h1 className="font-serif text-2xl font-bold text-emeraldDeep">AUREVIA · Ruta Pública</h1>
          <p className="mt-2 text-xs text-graphite-muted">
            Configura las variables de Supabase en <code className="font-mono">.env.local</code> para activar la validación anónima de invitados.
          </p>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-champagne border-t-emeraldDeep" />
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <Card className="max-w-md p-8 text-center">
          <h1 className="font-serif text-3xl font-bold text-emeraldDeep">Evento no disponible</h1>
          <p className="mt-2 text-xs text-graphite-muted">
            El enlace <code className="font-mono">/e/{slug}</code> no corresponde a un evento publicado o en vivo.
          </p>
        </Card>
      </div>
    );
  }

  if (payload.require_guest_pin && !payload.access_granted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <Card className="w-full max-w-md p-7 text-center">
          <Lock className="mx-auto mb-3 h-8 w-8 text-champagne-dark" />
          <h1 className="font-serif text-3xl font-bold text-emeraldDeep">{payload.title}</h1>
          <p className="mt-1 text-xs text-graphite-muted">
            Este evento requiere el PIN privado de invitación para continuar.
          </p>
          <form onSubmit={handlePinSubmit} className="mt-5 space-y-3 text-left">
            <Input
              label="PIN de Invitación"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Ingresa el PIN"
              required
            />
            {errorMsg && <p className="text-xs font-medium text-red-600">{errorMsg}</p>}
            <Button type="submit" variant="primary" className="w-full">
              Validar Acceso
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen px-4 py-10"
      style={{
        backgroundColor: payload.theme_config.backgroundColor,
        color: payload.theme_config.textColor,
      }}
    >
      <div className="mx-auto max-w-lg space-y-5">
        <Card className="p-7 text-center">
          <div className="mb-3 flex justify-center gap-2">
            <Badge tone="emerald">
              <ShieldCheck className="h-3 w-3" /> Sesión Anónima Validada
            </Badge>
            <Badge tone="champagne">{payload.status}</Badge>
          </div>
          <h1
            className="text-4xl font-bold"
            style={{
              color: payload.theme_config.primaryColor,
              fontFamily: payload.theme_config.fontHeading,
            }}
          >
            {payload.title}
          </h1>
          {payload.subtitle && (
            <p className="mt-1 text-sm italic text-graphite-muted">{payload.subtitle}</p>
          )}

          <div className="mt-6 space-y-2 rounded-xl bg-ivory p-4 text-left text-xs">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-champagne-dark" />
              <span>{formatEventDate(payload.event_date)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-champagne-dark" />
              <span>{payload.venue_name || 'Ubicación por confirmar'}</span>
            </div>
          </div>

          <p className="mt-5 text-[11px] text-graphite-muted">
            Fase 1 completada: acceso validado por RLS en Supabase para este evento. Los módulos interactivos de invitados (RSVP, Galería y Juegos) se activarán en las Fases 2–5.
          </p>
        </Card>
      </div>
    </div>
  );
}

import { CalendarCheck } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

/**
 * Punto de extensión modular reservado para la Fase 3 (Sistema avanzado de RSVP y mesas).
 * En la Fase 2 no simula envío ni persistencia de RSVP para evitar integraciones ficticias.
 */
export function EventRSVP({ config }: { config: InvitationConfig }) {
  return (
    <section
      className={`mx-4 my-4 rounded-2xl border p-6 text-center shadow-sm anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <CalendarCheck className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent)' }} />
      <p
        className="text-[10px] font-bold uppercase tracking-[0.25em]"
        style={{ color: 'var(--ev-accent)' }}
      >
        Asistencia (Fase 3)
      </p>
      <h2
        className="mt-1 text-2xl font-bold"
        style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
      >
        Confirmación de Invitados
      </h2>
      <p className="mt-2 text-xs leading-relaxed opacity-75">
        Módulo de confirmación RSVP y asignación de mesas preparado como punto de extensión para la Fase 3.
      </p>
    </section>
  );
}

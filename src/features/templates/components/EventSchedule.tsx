import { Clock } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

export function EventSchedule({ config }: { config: InvitationConfig }) {
  return (
    <section
      className={`mx-4 my-4 rounded-2xl border p-6 shadow-sm anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <div className="mb-4 text-center">
        <Clock className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }} />
        <p
          className="text-[10px] font-bold uppercase tracking-[0.25em]"
          style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }}
        >
          Itinerario
        </p>
        <h2
          className="mt-1 text-2xl font-bold"
          style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
        >
          Cronograma del Evento
        </h2>
      </div>

      {config.schedule.length === 0 ? (
        <p className="text-center text-xs opacity-70">Sin momentos configurados aún.</p>
      ) : (
        <ol className="space-y-3 border-l-2 pl-4" style={{ borderColor: 'var(--ev-accent)' }}>
          {config.schedule.map((item) => (
            <li key={item.id} className="relative">
              <span
                className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2"
                style={{
                  backgroundColor: 'var(--ev-surface)',
                  borderColor: 'var(--ev-accent)',
                }}
              />
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }}
              >
                {item.time}
              </span>
              <h3 className="text-sm font-bold">{item.title}</h3>
              {item.description && <p className="text-xs opacity-75">{item.description}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

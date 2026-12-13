import { useEffect, useState } from 'react';
import type { InvitationConfig } from '@/types/template.types';

function computeTimeLeft(targetIso: string | null) {
  if (!targetIso) return null;
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / 1000 / 60) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    reached: false,
  };
}

export function EventCountdown({ config }: { config: InvitationConfig }) {
  const [timeLeft, setTimeLeft] = useState(() => computeTimeLeft(config.eventDate));

  useEffect(() => {
    setTimeLeft(computeTimeLeft(config.eventDate));
    if (!config.eventDate) return;
    const timer = window.setInterval(() => {
      setTimeLeft(computeTimeLeft(config.eventDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [config.eventDate]);

  return (
    <section
      className={`mx-4 my-4 rounded-2xl border p-5 text-center shadow-sm anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <p
        className="text-[10px] font-bold uppercase tracking-[0.25em]"
        style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }}
      >
        Cuenta Regresiva
      </p>

      {!timeLeft ? (
        <p className="mt-2 text-xs opacity-75">Configura la fecha del evento para activar el contador.</p>
      ) : timeLeft.reached ? (
        <p
          className="mt-2 text-2xl font-bold"
          style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
        >
          ¡El Gran Día Ha Llegado!
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {[
            { val: timeLeft.days, lbl: 'Días' },
            { val: String(timeLeft.hours).padStart(2, '0'), lbl: 'Horas' },
            { val: String(timeLeft.minutes).padStart(2, '0'), lbl: 'Min' },
            { val: String(timeLeft.seconds).padStart(2, '0'), lbl: 'Seg' },
          ].map((item) => (
            <div
              key={item.lbl}
              data-countdown-box
              className="rounded-xl border py-2.5 px-1"
              style={{
                backgroundColor: 'var(--ev-bg)',
                borderColor: 'color-mix(in srgb, var(--ev-accent) 30%, transparent)',
              }}
            >
              <div
                className="text-xl font-bold sm:text-2xl"
                style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
              >
                {item.val}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wider opacity-80">
                {item.lbl}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

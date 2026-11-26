import { useMotionPreferences } from '@/components/cinematic/MotionContext';

/**
 * Confeti dorado moderado en CSS puro para celebraciones y premiaciones.
 * Respeta prefers-reduced-motion y no genera destellos rápidos ni estroboscópicos.
 */
export function GoldenConfettiBurst({ active }: { active: boolean }) {
  const { reducedMotion } = useMotionPreferences();
  if (!active || reducedMotion) return null;

  const pieces = Array.from({ length: 14 }, (_, i) => ({
    left: `${(i * 7 + 5) % 92}%`,
    delay: `${(i % 5) * 0.12}s`,
    duration: `${1.8 + (i % 3) * 0.4}s`,
    color: i % 3 === 0 ? '#B99A61' : i % 3 === 1 ? '#D4AF37' : '#FAF8F3',
  }));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-52 overflow-hidden"
    >
      {pieces.map((p, idx) => (
        <span
          key={idx}
          className="absolute -top-2 h-2.5 w-1.5 rounded-sm"
          style={{
            left: p.left,
            backgroundColor: p.color,
            animation: `aureviaConfettiFall ${p.duration} ease-out ${p.delay} forwards`,
          }}
        />
      ))}
    </div>
  );
}

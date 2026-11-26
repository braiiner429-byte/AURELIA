import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { useMotionPreferences, useViewportVisibility } from './MotionContext';

export type RevealVariant =
  | 'fade-up'
  | 'fade-in'
  | 'scale-subtle'
  | 'slide-left'
  | 'slide-right'
  | 'curtain';

const VARIANT_HIDDEN: Record<RevealVariant, string> = {
  'fade-up': 'opacity-0 translate-y-7',
  'fade-in': 'opacity-0',
  'scale-subtle': 'opacity-0 scale-[0.96]',
  'slide-left': 'opacity-0 -translate-x-7',
  'slide-right': 'opacity-0 translate-x-7',
  curtain: 'opacity-0 translate-y-4 scale-[0.985]',
};

const VARIANT_VISIBLE = 'opacity-100 translate-y-0 translate-x-0 scale-100';

export function RevealOnScroll({
  children,
  variant = 'fade-up',
  delayMs = 0,
  durationMs = 700,
  className = '',
}: {
  children: ReactNode;
  variant?: RevealVariant;
  delayMs?: number;
  durationMs?: number;
  className?: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const { ref, hasBeenVisible } = useViewportVisibility<HTMLDivElement>({
    once: true,
    threshold: 0.1,
    rootMargin: '0px 0px -30px 0px',
  });

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      style={{
        transitionDuration: `${durationMs}ms`,
        transitionDelay: `${delayMs}ms`,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`transition-all will-change-transform ${
        hasBeenVisible ? VARIANT_VISIBLE : VARIANT_HIDDEN[variant]
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Botón discreto para que cualquier visitante pueda reducir o reactivar efectos visuales
 * en las páginas comerciales o de demostración.
 */
export function EffectsToggleButton({ dark = false }: { dark?: boolean }) {
  const { userDisabledEffects, toggleEffects } = useMotionPreferences();

  return (
    <button
      type="button"
      onClick={toggleEffects}
      aria-pressed={userDisabledEffects}
      title={userDisabledEffects ? 'Activar animaciones y efectos' : 'Reducir animaciones'}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
        dark
          ? 'border-white/20 bg-black/25 text-white/80 hover:bg-black/45'
          : 'border-[#EDE5D8] bg-white/80 text-[#585E58] hover:border-[#B99A61]/60 hover:text-[#193B32]'
      }`}
    >
      <Sparkles className="h-3 w-3 text-[#B99A61]" />
      <span>{userDisabledEffects ? 'Efectos reducidos' : 'Efectos activos'}</span>
    </button>
  );
}

import { useEffect, useRef, useState } from 'react';

interface TactileCursorFollowerProps {
  disabled: boolean;
}

/**
 * Lente translúcida con interpolación lerp (0.14) que solo aparece sobre zonas
 * interactivas marcadas con `data-cursor-label`, manteniendo intacto el cursor nativo.
 */
export function TactileCursorFollower({ disabled }: TactileCursorFollowerProps) {
  const orbRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string>('');

  useEffect(() => {
    if (disabled || typeof window === 'undefined') return;
    if (!window.matchMedia?.('(pointer: fine)').matches) return;

    let rafId = 0;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.5;
    let curX = targetX;
    let curY = targetY;

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      const target = (e.target as HTMLElement | null)?.closest?.('[data-cursor-label]');
      const nextLabel = target?.getAttribute('data-cursor-label') ?? '';
      setLabel((prev) => (prev === nextLabel ? prev : nextLabel));
    };

    const loop = () => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      if (orbRef.current) {
        orbRef.current.style.transform = `translate3d(${(curX - 38).toFixed(1)}px, ${(curY - 38).toFixed(1)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <div
      ref={orbRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-50 hidden lg:block"
    >
      <div
        className={`flex h-[76px] w-[76px] items-center justify-center rounded-full border border-[#FAF6EE]/55 bg-[#261F1A]/35 text-center text-[9px] font-bold uppercase tracking-[0.22em] text-[#FAF6EE] backdrop-blur-xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          label ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
        }`}
      >
        <span>{label}</span>
      </div>
    </div>
  );
}

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'emerald' | 'champagne' | 'slate' | 'amber' | 'rose';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneMap: Record<BadgeTone, string> = {
  emerald: 'bg-emeraldDeep/10 text-emeraldDeep border-emeraldDeep/25',
  champagne: 'bg-champagne-light/70 text-champagne-dark border-champagne/50',
  slate: 'bg-stone-100 text-stone-700 border-stone-300',
  amber: 'bg-amber-50 text-amber-800 border-amber-300',
  rose: 'bg-rose-50 text-rose-800 border-rose-300',
};

export function Badge({ tone = 'champagne', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider',
        toneMap[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

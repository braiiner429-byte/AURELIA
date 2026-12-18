import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'emerald' | 'champagne' | 'slate' | 'amber' | 'rose';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneMap: Record<BadgeTone, string> = {
  emerald: 'bg-[#EDE2D2]/85 text-[#342D27] border-[#B99A65]/55',
  champagne: 'bg-[#FAF7F2] text-[#876637] border-[#D9C8B3]',
  slate: 'bg-[#F5F1EB] text-[#716457] border-[#E5D8C5]',
  amber: 'bg-amber-50 text-[#876637] border-amber-300/70',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
};

export function Badge({ tone = 'champagne', children, className }: BadgeProps) {
  return (
    <span
      data-tone={tone}
      className={cn(
        'aurevia-ui-badge inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider',
        toneMap[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

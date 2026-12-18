import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  variant?: 'default' | 'emerald';
}

export function Card({ children, variant = 'default', className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'aurevia-ui-card rounded-2xl border transition-all duration-200',
        variant === 'emerald'
          ? 'bg-gradient-to-br from-[#FAF7F2] to-[#EDE2D2]/85 text-[#342D27] border-[#B99A65]/55 shadow-luxury'
          : 'bg-[#FFFDFA] text-[#342D27] border-[#E5D8C5] shadow-luxury',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

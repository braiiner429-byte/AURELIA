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
        'rounded-2xl border transition-all duration-200',
        variant === 'emerald'
          ? 'bg-gradient-to-br from-emeraldDeep to-emeraldDeep-dark text-ivory border-champagne/60 shadow-luxury'
          : 'bg-white text-graphite border-champagne/35 shadow-luxury',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

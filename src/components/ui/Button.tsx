import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'champagne' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-emeraldDeep text-ivory border border-champagne/60 hover:bg-emeraldDeep-soft shadow-luxury',
  champagne:
    'bg-gradient-to-r from-[#d8b775] via-champagne to-champagne-dark text-emeraldDeep-dark font-semibold shadow-goldGlow hover:brightness-105',
  outline:
    'bg-white text-emeraldDeep border border-champagne/70 hover:bg-ivory-muted',
  ghost:
    'bg-transparent text-graphite hover:bg-ivory-muted border border-transparent',
  danger:
    'bg-red-700 text-white border border-red-800 hover:bg-red-800',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-xs tracking-wider uppercase',
  lg: 'px-6 py-3 text-sm tracking-wider uppercase',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {isLoading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}

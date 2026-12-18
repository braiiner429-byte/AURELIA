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
    'bg-gradient-to-r from-[#EDE2D2] via-[#E5D3B8] to-[#EDE2D2] text-[#342D27] border border-[#B99A65] shadow-[0_10px_24px_-12px_rgba(185,154,101,0.48)] hover:brightness-[1.03]',
  champagne:
    'bg-[#B99A65] text-[#FFFDFA] border border-[#876637]/30 font-semibold shadow-goldGlow hover:bg-[#876637]',
  outline:
    'bg-[#FFFDFA] text-[#68574A] border border-[#E5D8C5] hover:border-[#B99A65] hover:bg-[#FAF7F2]',
  ghost:
    'bg-transparent text-[#68574A] hover:bg-[#EDE2D2]/60 border border-transparent',
  danger:
    'bg-rose-50 text-rose-800 border border-rose-300 hover:bg-rose-100',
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
      data-variant={variant}
      disabled={disabled || isLoading}
      className={cn(
        'aurevia-ui-btn inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed',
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

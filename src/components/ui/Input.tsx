import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const inputId = id ?? props.name;
    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep"
          >
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            'w-full rounded-xl border bg-ivory-soft px-3.5 py-2.5 text-sm text-graphite placeholder:text-graphite-light/80 focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/25 transition',
            error ? 'border-red-500' : 'border-champagne/40',
            className,
          )}
          {...props}
        />
        {hint && !error && <p className="text-[11px] text-graphite-muted">{hint}</p>}
        {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';

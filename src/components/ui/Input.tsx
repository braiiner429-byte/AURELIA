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
      <div className="aurevia-ui-field space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="aurevia-ui-label block text-[11px] font-semibold uppercase tracking-wider text-[#68574A]"
          >
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            'aurevia-ui-input w-full rounded-xl border bg-[#FFFDFA] px-3.5 py-2.5 text-sm text-[#342D27] placeholder:text-[#716457]/65 focus:border-[#B99A65] focus:outline-none focus:ring-2 focus:ring-[#B99A65]/25 transition',
            error ? 'border-rose-500' : 'border-[#E5D8C5]',
            className,
          )}
          {...props}
        />
        {hint && !error && <p className="text-[11px] text-[#716457]">{hint}</p>}
        {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';

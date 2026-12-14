import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
  right?: ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, Props>(function TextField({ label, error, icon, right, className, id, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fid} className="block text-xs font-medium text-muted">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">{icon}</span>}
        <input
          ref={ref}
          id={fid}
          aria-invalid={!!error}
          className={cn(
            'h-10 w-full rounded-lg border bg-app/60 text-sm text-fg outline-none transition placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/25',
            error ? 'border-red-500/70' : 'border-line',
            icon ? 'pl-9' : 'pl-3',
            right ? 'pr-10' : 'pr-3',
            className,
          )}
          {...rest}
        />
        {right && <span className="absolute right-1.5 top-1/2 -translate-y-1/2">{right}</span>}
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
});

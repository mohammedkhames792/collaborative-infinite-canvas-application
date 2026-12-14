import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { TextField } from '@/components/ui/TextField';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const PasswordField = forwardRef<HTMLInputElement, Props>(function PasswordField({ label, error, ...rest }, ref) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      ref={ref}
      label={label}
      error={error}
      type={show ? 'text' : 'password'}
      icon={<Lock className="h-4 w-4" />}
      right={
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="rounded-md p-1.5 text-muted hover:bg-surface2 hover:text-fg">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
      {...rest}
    />
  );
});

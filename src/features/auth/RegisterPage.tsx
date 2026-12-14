import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, User } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { PasswordField } from '@/features/auth/PasswordField';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { registerSchema, type RegisterValues } from '@/lib/schemas';
import { navigate } from '@/hooks/useRoute';

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) s++;
  return s;
}

export function RegisterPage() {
  const registerUser = useAuthStore((s) => s.register);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, control, formState } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirm: '', terms: false },
  });
  const pw = useWatch({ control, name: 'password' }) ?? '';
  const s = strength(pw);

  const submit = async (v: RegisterValues) => {
    setError(null);
    const res = await registerUser({ name: v.name, email: v.email, password: v.password });
    if (!res.ok) return setError(res.error ?? 'Could not create account.');
    toast.success('Account created — welcome to Lumina!');
    navigate('/workspace');
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start organising ideas on an infinite canvas."
      footer={
        <>
          Already have an account?{' '}
          <a href="#/login" className="font-medium text-primary hover:underline">
            Sign in
          </a>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <TextField label="Full name" autoComplete="name" placeholder="Alex Morgan" icon={<User className="h-4 w-4" />} error={formState.errors.name?.message} {...register('name')} />
        <TextField label="Email" type="email" autoComplete="email" placeholder="you@company.com" icon={<Mail className="h-4 w-4" />} error={formState.errors.email?.message} {...register('email')} />
        <div>
          <PasswordField label="Password" autoComplete="new-password" placeholder="At least 8 characters" error={formState.errors.password?.message} {...register('password')} />
          {pw && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className="h-1 flex-1 rounded-full" style={{ background: i < s ? ['#EF4444', '#F59E0B', '#22D3EE', '#10B981'][s - 1] : 'var(--c-line)' }} />
                ))}
              </div>
              <span className="text-[11px] text-muted">{['', 'Weak', 'Fair', 'Good', 'Strong'][s]}</span>
            </div>
          )}
        </div>
        <PasswordField label="Confirm password" autoComplete="new-password" placeholder="Repeat password" error={formState.errors.confirm?.message} {...register('confirm')} />
        <div>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-muted">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" {...register('terms')} />
            <span>I understand this is a simulated demo and data stays in my browser.</span>
          </label>
          {formState.errors.terms && <p className="mt-1 text-xs text-red-400">{formState.errors.terms.message}</p>}
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={formState.isSubmitting}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}

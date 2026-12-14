import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { PasswordField } from '@/features/auth/PasswordField';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { loginSchema, type LoginValues } from '@/lib/schemas';
import { navigate } from '@/hooks/useRoute';
import { DEMO_ACCOUNT } from '@/constants';

export function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const [error, setError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const { register, handleSubmit, formState } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });

  const submit = async (v: LoginValues) => {
    setError(null);
    const res = await login(v.email, v.password, v.remember);
    if (!res.ok) return setError(res.error ?? 'Could not sign in.');
    toast.success('Welcome back!');
    navigate('/workspace');
  };

  const demo = async () => {
    setError(null);
    setDemoLoading(true);
    const res = await login(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password, true);
    setDemoLoading(false);
    if (!res.ok) return setError(res.error ?? 'Could not sign in.');
    toast.success('Signed in with the demo account');
    navigate('/workspace');
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue to your visual workspace."
      footer={
        <>
          New to Lumina?{' '}
          <a href="#/register" className="font-medium text-primary hover:underline">
            Create an account
          </a>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <TextField label="Email" type="email" autoComplete="email" placeholder="you@company.com" icon={<Mail className="h-4 w-4" />} error={formState.errors.email?.message} {...register('email')} />
        <PasswordField label="Password" autoComplete="current-password" placeholder="••••••••" error={formState.errors.password?.message} {...register('password')} />
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-muted">
            <input type="checkbox" className="h-4 w-4 accent-primary" {...register('remember')} />
            Remember me
          </label>
          <a href="#/forgot" className="text-primary hover:underline">
            Forgot password?
          </a>
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={formState.isSubmitting}>
          Sign in
        </Button>
        <div className="relative py-1 text-center text-xs text-muted before:absolute before:left-0 before:top-1/2 before:h-px before:w-[42%] before:bg-line after:absolute after:right-0 after:top-1/2 after:h-px after:w-[42%] after:bg-line">or</div>
        <Button variant="secondary" size="lg" className="w-full" onClick={demo} loading={demoLoading}>
          <Sparkles className="h-4 w-4 text-accent" /> Use demo account
        </Button>
        <p className="text-center text-[11px] text-muted">
          Demo: {DEMO_ACCOUNT.email} / {DEMO_ACCOUNT.password}
        </p>
      </form>
    </AuthLayout>
  );
}

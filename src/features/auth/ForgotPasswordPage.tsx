import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { PasswordField } from '@/features/auth/PasswordField';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { forgotSchema, resetSchema, type ForgotValues, type ResetValues } from '@/lib/schemas';
import { RESET_CODE } from '@/constants';
import { navigate } from '@/hooks/useRoute';

export function ForgotPasswordPage() {
  const [step, setStep] = useState<'email' | 'reset' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const resetPassword = useAuthStore((s) => s.resetPassword);

  const emailForm = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } });
  const resetForm = useForm<ResetValues>({ resolver: zodResolver(resetSchema), defaultValues: { code: '', password: '', confirm: '' } });

  const sendCode = async (v: ForgotValues) => {
    await new Promise((r) => setTimeout(r, 500));
    setEmail(v.email);
    // Always show the generic flow (as real products do); the code is shown in a toast because no email is sent.
    toast.info(`Simulated email · your reset code is ${RESET_CODE}`, { duration: 12000 });
    setStep('reset');
  };

  const doReset = async (v: ResetValues) => {
    setError(null);
    if (v.code !== RESET_CODE) return resetForm.setError('code', { message: 'That code is not correct.' });
    const res = await resetPassword(email, v.password);
    if (!res.ok) return setError(res.error ?? 'Could not reset password.');
    setStep('done');
  };

  return (
    <AuthLayout
      title={step === 'done' ? 'Password updated' : 'Reset your password'}
      subtitle={step === 'email' ? 'Enter your email and we’ll “send” you a reset code.' : step === 'reset' ? `Enter the code sent to ${email} and choose a new password.` : 'You can now sign in with your new password.'}
      footer={
        <a href="#/login" className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </a>
      }
    >
      {step === 'email' && (
        <form onSubmit={emailForm.handleSubmit(sendCode)} className="space-y-4" noValidate>
          <TextField label="Email" type="email" placeholder="you@company.com" icon={<Mail className="h-4 w-4" />} error={emailForm.formState.errors.email?.message} {...emailForm.register('email')} />
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={emailForm.formState.isSubmitting}>
            Send reset code
          </Button>
        </form>
      )}
      {step === 'reset' && (
        <form onSubmit={resetForm.handleSubmit(doReset)} className="space-y-4" noValidate>
          <TextField label="6-digit code" inputMode="numeric" maxLength={6} placeholder="000000" icon={<KeyRound className="h-4 w-4" />} error={resetForm.formState.errors.code?.message} {...resetForm.register('code')} />
          <PasswordField label="New password" autoComplete="new-password" error={resetForm.formState.errors.password?.message} {...resetForm.register('password')} />
          <PasswordField label="Confirm new password" autoComplete="new-password" error={resetForm.formState.errors.confirm?.message} {...resetForm.register('confirm')} />
          {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={resetForm.formState.isSubmitting}>
            Update password
          </Button>
        </form>
      )}
      {step === 'done' && (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
          <Button variant="primary" size="lg" className="w-full" onClick={() => navigate('/login')}>
            Continue to sign in
          </Button>
        </div>
      )}
    </AuthLayout>
  );
}

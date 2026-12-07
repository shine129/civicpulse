import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import { safeErrorMessage } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { SetupNotice } from '@/components/SetupNotice';

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

type FormValues = z.infer<typeof schema>;

export function Login() {
  const { signIn, configured } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      await signIn(values.email, values.password);
      toast.success('Welcome back', 'You are signed in to CivicPulse.');
      navigate(from ?? '/dashboard', { replace: true });
    } catch (caught) {
      setError(safeErrorMessage(caught, 'Could not sign in with those details.'));
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to track your reports, add your support and check official updates."
      footer={
        <>
          New to CivicPulse?{' '}
          <Link to="/register" className="font-semibold text-brand-700 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {!configured ? (
        <SetupNotice compact title="Authentication is not connected yet" />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card-surface space-y-4 p-5 sm:p-6">
          <Field
            label="Email address"
            htmlFor="email"
            required
            error={errors.email?.message}
            hint="Use the email address you registered with."
          >
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              invalid={Boolean(errors.email)}
              {...register('email')}
            />
          </Field>

          <Field label="Password" htmlFor="password" required error={errors.password?.message}>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Your password"
                invalid={Boolean(errors.password)}
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>

          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-muted">
              <Lock className="h-3.5 w-3.5" /> Secure session
            </span>
            <Link to="/forgot-password" className="text-[12.5px] font-semibold text-brand-700 hover:underline">
              Forgot password?
            </Link>
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2.5 text-[12.5px] font-medium text-red-700">{error}</p>
          ) : null}

          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            Sign in <ArrowRight className="h-4 w-4" />
          </Button>

          <p className="text-center text-[11.5px] leading-relaxed text-ink-muted">
            Demonstration accounts are created by you in Supabase. CivicPulse never ships with a
            hardcoded administrator password.
          </p>
        </form>
      )}
    </AuthShell>
  );
}

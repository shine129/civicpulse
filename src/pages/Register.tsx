import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, MailCheck } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import { safeErrorMessage } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { SetupNotice } from '@/components/SetupNotice';

const schema = z
  .object({
    full_name: z.string().trim().min(2, 'Enter your full name.').max(80, 'Name is too long.'),
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters.')
      .max(20, 'Username is too long.')
      .regex(/^[a-zA-Z0-9_.-]+$/, 'Use letters, numbers, dots, underscores or hyphens.'),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirm_password: z.string(),
  })
  .refine((values) => values.password === values.confirm_password, {
    path: ['confirm_password'],
    message: 'Passwords do not match.',
  });

type FormValues = z.infer<typeof schema>;

export function Register() {
  const { signUp, configured } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: '',
      username: '',
      email: '',
      password: '',
      confirm_password: '',
    },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      const result = await signUp({
        fullName: values.full_name,
        username: values.username,
        email: values.email,
        password: values.password,
      });
      if (result.needsConfirmation) {
        setConfirmationEmail(values.email);
        return;
      }
      toast.success('Account created', 'Welcome to CivicPulse.');
      navigate('/dashboard', { replace: true });
    } catch (caught) {
      setError(safeErrorMessage(caught, 'Could not create your account.'));
    }
  }

  if (confirmationEmail) {
    return (
      <AuthShell
        title="Confirm your email"
        subtitle="One last step before you can start reporting civic issues."
      >
        <div className="card-surface p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-600">
            <MailCheck className="h-6 w-6" />
          </span>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            Your account was created, but this project still asks for email confirmation. Open the
            link sent to <span className="font-semibold text-heading">{confirmationEmail}</span>, then
            sign in.
          </p>
          <p className="mt-2 text-[11.5px] leading-relaxed text-ink-muted">
            To let new members sign in immediately, turn off “Confirm email” in Supabase →
            Authentication → Providers → Email.
          </p>
          <Link to="/login" className="mt-5 inline-flex w-full">
            <Button className="w-full">Go to sign in</Button>
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Report issues, support your neighbours and follow progress until problems are fixed."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {!configured ? (
        <SetupNotice compact title="Authentication is not connected yet" />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card-surface space-y-4 p-5 sm:p-6">
          <Field label="Full name" htmlFor="full_name" required error={errors.full_name?.message}>
            <Input
              id="full_name"
              autoComplete="name"
              placeholder="Ananya Sharma"
              invalid={Boolean(errors.full_name)}
              {...register('full_name')}
            />
          </Field>

          <Field
            label="Username"
            htmlFor="username"
            required
            error={errors.username?.message}
            hint="Your public name on CivicPulse. Sign in with your email address."
          >
            <Input
              id="username"
              autoComplete="username"
              placeholder="ananya.sharma"
              invalid={Boolean(errors.username)}
              {...register('username')}
            />
          </Field>

          <Field label="Email address" htmlFor="email" required error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              invalid={Boolean(errors.email)}
              {...register('email')}
            />
          </Field>

          <Field
            label="Password"
            htmlFor="password"
            required
            error={errors.password?.message}
            hint="At least 8 characters with one letter and one number."
          >
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Create a password"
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

          <Field label="Confirm password" htmlFor="confirm_password" required error={errors.confirm_password?.message}>
            <Input
              id="confirm_password"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat your password"
              invalid={Boolean(errors.confirm_password)}
              {...register('confirm_password')}
            />
          </Field>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2.5 text-[12.5px] font-medium text-red-700">{error}</p>
          ) : null}

          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            Create account <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

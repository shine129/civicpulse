import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import { getSupabase } from '@/lib/supabase';
import { safeErrorMessage } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';

const schema = z
  .object({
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

export function ResetPassword() {
  const { session, configured } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirm_password: '' },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      const { error: updateError } = await getSupabase().auth.updateUser({ password: values.password });
      if (updateError) throw updateError;
      toast.success('Password updated', 'Use your new password next time you sign in.');
      navigate('/dashboard', { replace: true });
    } catch (caught) {
      setError(safeErrorMessage(caught, 'Could not update your password.'));
    }
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Your recovery link gives you a one-time secure session to set a new password."
      footer={
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          Back to sign in
        </Link>
      }
    >
      {!configured ? (
        <p className="card-surface p-5 text-sm text-ink-soft">
          Supabase is not configured, so password recovery is unavailable.
        </p>
      ) : !session ? (
        <div className="card-surface p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <KeyRound className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-base font-bold text-heading">This link is missing or expired</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            Password reset links can only be used once and expire quickly. Request a fresh link to
            continue.
          </p>
          <Link to="/forgot-password" className="mt-5 block">
            <Button className="w-full">Request a new link</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card-surface space-y-4 p-5 sm:p-6">
          <Field
            label="New password"
            htmlFor="password"
            required
            error={errors.password?.message}
            hint="At least 8 characters with one letter and one number."
          >
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              invalid={Boolean(errors.password)}
              {...register('password')}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm_password" required error={errors.confirm_password?.message}>
            <Input
              id="confirm_password"
              type="password"
              autoComplete="new-password"
              invalid={Boolean(errors.confirm_password)}
              {...register('confirm_password')}
            />
          </Field>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2.5 text-[12.5px] font-medium text-red-700">{error}</p>
          ) : null}

          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, MailCheck, Send } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { useAuth } from '@/context/AuthContext';
import { safeErrorMessage } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { SetupNotice } from '@/components/SetupNotice';

const schema = z.object({
  email: z.string().trim().email('Enter the email linked to your account.'),
});

type FormValues = z.infer<typeof schema>;

export function ForgotPassword() {
  const { sendPasswordReset, configured } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      await sendPasswordReset(values.email);
      setSent(true);
    } catch (caught) {
      setError(safeErrorMessage(caught, 'Could not send the reset email.'));
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We will email you a secure link to choose a new password."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
        </Link>
      }
    >
      {!configured ? (
        <SetupNotice compact title="Authentication is not connected yet" />
      ) : sent ? (
        <div className="card-surface p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-600">
            <MailCheck className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-base font-bold text-heading">Check your inbox</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            If an account exists for <span className="font-semibold text-heading">{getValues('email')}</span>,
            a password reset link is on its way. The link expires after a short time.
          </p>
          <Link to="/login" className="mt-5 block">
            <Button variant="outline" className="w-full">
              Return to sign in
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card-surface space-y-4 p-5 sm:p-6">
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

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2.5 text-[12.5px] font-medium text-red-700">{error}</p>
          ) : null}

          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            <Send className="h-4 w-4" /> Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

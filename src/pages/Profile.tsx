import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CalendarDays,
  Copy,
  Fingerprint,
  KeyRound,
  Mail,
  MapPin,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import { listIssues } from '@/lib/api';
import { ROLE_LABEL } from '@/lib/constants';
import type { IssueWithMeta } from '@/lib/types';
import { formatDate, safeErrorMessage } from '@/lib/utils';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { Avatar, Card, EmptyState, Skeleton, StatusBadge } from '@/components/ui/Primitives';

const schema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Please enter your full name.')
    .max(80, 'Keep your name under 80 characters.'),
});

type FormValues = z.infer<typeof schema>;

export function Profile() {
  const { profile, user, updateProfile, sendPasswordReset, isOfficer } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [history, setHistory] = useState<IssueWithMeta[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: profile?.full_name ?? '' },
  });

  useEffect(() => {
    reset({ full_name: profile?.full_name ?? '' });
  }, [profile?.full_name, reset]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    listIssues({ reporterId: user.id, pageSize: 6, sort: 'newest' })
      .then((result) => {
        if (active) setHistory(result.issues);
      })
      .catch(() => {
        if (active) setHistory([]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  async function onSubmit(values: FormValues) {
    setSaving(true);
    try {
      await updateProfile(values);
      toast.success('Profile updated', 'Your display name was saved.');
    } catch (caught) {
      toast.error('Could not update your profile', safeErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordReset() {
    if (!profile?.email) return;
    setSendingReset(true);
    try {
      await sendPasswordReset(profile.email);
      toast.success('Password reset email sent', 'Check your inbox for the secure link.');
    } catch (caught) {
      toast.error('Could not send the reset email', safeErrorMessage(caught));
    } finally {
      setSendingReset(false);
    }
  }

  async function copyAccountId() {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      toast.success('Account ID copied', 'Paste it into the Supabase SQL editor when needed.');
    } catch {
      toast.error('Could not copy', 'Select the ID and copy it manually.');
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-heading sm:text-3xl">Profile & history</h1>
        <p className="mt-1.5 text-[14px] text-ink-soft">
          Your public identity is limited to a shortened name. Email addresses are never shown on
          reports.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <Avatar name={profile?.full_name ?? profile?.email} size="lg" />
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-heading">{profile?.full_name ?? 'CivicPulse member'}</h2>
              <p className="truncate text-[12.5px] text-ink-muted">{profile?.email}</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-brand-700">
                <ShieldCheck className="h-3 w-3" /> {profile ? ROLE_LABEL[profile.role] : 'Citizen'}
              </span>
            </div>
          </div>

          <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-[13px]">
            <div className="flex items-center gap-2.5">
              <Fingerprint className="h-4 w-4 text-slate-400" />
              <dt className="text-ink-muted">Account ID</dt>
              <dd className="ml-auto">
                <button
                  type="button"
                  onClick={() => void copyAccountId()}
                  title="Copy your Supabase Auth UUID"
                  className="inline-flex max-w-[11rem] items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 font-mono text-[11px] font-semibold text-ink-soft transition hover:bg-slate-100 hover:text-heading"
                >
                  <span className="truncate">{user?.id}</span>
                  <Copy className="h-3 w-3 shrink-0" />
                </button>
              </dd>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-slate-400" />
              <dt className="text-ink-muted">Email</dt>
              <dd className="ml-auto truncate font-medium text-heading">{profile?.email}</dd>
            </div>
            <div className="flex items-center gap-2.5">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <dt className="text-ink-muted">Member since</dt>
              <dd className="ml-auto font-medium text-heading">{formatDate(profile?.created_at)}</dd>
            </div>
            <div className="flex items-center gap-2.5">
              <UserRound className="h-4 w-4 text-slate-400" />
              <dt className="text-ink-muted">Recent reports</dt>
              <dd className="ml-auto font-medium text-heading">{loadingHistory ? '—' : history.length}</dd>
            </div>
          </dl>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 border-t border-slate-100 pt-5">
            <Field label="Display name" htmlFor="full_name" required error={errors.full_name?.message} hint="Public reports show only your first name and last initial.">
              <Input id="full_name" invalid={Boolean(errors.full_name)} {...register('full_name')} />
            </Field>
            <Button type="submit" className="mt-3 w-full" loading={saving} disabled={!isDirty}>
              <Save className="h-4 w-4" /> Save changes
            </Button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-heading">
              <KeyRound className="h-4 w-4 text-brand-600" /> Security
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
              Passwords are managed by Supabase Auth and are never visible to CivicPulse. Send yourself a
              secure reset link to change it.
            </p>
            <Button variant="outline" className="mt-4" onClick={handlePasswordReset} loading={sendingReset}>
              Send password reset link
            </Button>
            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11.5px] leading-relaxed text-ink-muted">
              Signed in as <span className="font-semibold text-heading">{user?.email}</span>. Your
              account ID above is the UUID used to assign the exclusive super admin role. Roles and
              department assignments can only be changed inside the database — never from the browser.
            </p>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-heading">Reporting history</h2>
              {isOfficer ? (
                <Link to="/admin" className="text-[12px] font-semibold text-brand-700 hover:underline">
                  Admin console
                </Link>
              ) : null}
            </div>
            {loadingHistory ? (
              <div className="space-y-2 p-5">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : history.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="No reports yet"
                description="Your submitted complaints and their progress will appear here."
                action={
                  <Link to="/report" className={buttonStyles({ size: 'sm' })}>
                    Report an issue
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {history.map((issue) => (
                  <li key={issue.id} className="flex items-center gap-3 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/issues/${issue.id}`}
                        className="block truncate text-[13px] font-semibold text-heading hover:text-brand-700"
                      >
                        {issue.title}
                      </Link>
                      <p className="mt-0.5 truncate text-[11.5px] text-ink-muted">
                        {issue.reference_number} · {formatDate(issue.created_at)} · {issue.location}
                      </p>
                    </div>
                    <StatusBadge status={issue.status} size="sm" />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

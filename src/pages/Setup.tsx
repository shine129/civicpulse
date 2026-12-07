import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Copy,
  Database,
  ExternalLink,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useToast } from '@/context/ToastProvider';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Card } from '@/components/ui/Primitives';
import { cn } from '@/lib/utils';

const ENV_SNIPPET = `# .env (project root)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key`;

const ADMIN_SNIPPET = `-- Run in Supabase SQL Editor after you have signed up in the app
update public.profiles
set role = 'admin',
    department_id = null
where email = 'your-admin-email@example.com';`;

const SUPER_ADMIN_SNIPPET = `-- Run in Supabase SQL Editor, after you have registered AND run
-- supabase/migrations/2026-12-05-super-admin.sql

-- 1) Find your account. Copy the id (the Supabase Auth UUID).
select id, email, role, created_at
from public.profiles
order by created_at;   -- in the app: Profile -> Account ID -> copy

-- 2) Grant the exclusive super admin role to your account.
select public.grant_super_admin(
  (select id from public.profiles where email = 'you@example.com'),
  'primary owner'
);

-- 3) Confirm: exactly one row, one super_admin.
select * from public.platform_owner;`;

const TABLES = [
  'profiles — citizens, department staff and administrators',
  'issues — complaints with status, category and location',
  'comments — public discussion on a report',
  'votes — one support per citizen per report',
  'status_history — permanent audit trail of official updates',
  'notifications — in-app alerts for reporters',
  'departments — municipal service departments',
];

export function Setup() {
  const toast = useToast();
  const [copying, setCopying] = useState<string | null>(null);

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopying(label);
      toast.success('Copied to clipboard');
      window.setTimeout(() => setCopying(null), 1500);
    } catch {
      toast.error('Could not copy', 'Select the text and copy it manually.');
    }
  }

  const steps = [
    {
      title: 'Create a Supabase project',
      body: (
        <>
          Go to{' '}
          <a
            href="https://supabase.com/dashboard"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
          >
            supabase.com/dashboard <ExternalLink className="h-3 w-3" />
          </a>{' '}
          and create a free project. Open <strong>Project Settings → API</strong> and copy the{' '}
          <strong>Project URL</strong> and the <strong>anon public</strong> key.
        </>
      ),
      code: null,
    },
    {
      title: 'Add the two public values to .env',
      body: (
        <>
          Copy <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px]">.env.example</code> to{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px]">.env</code> and paste your
          values. Vite only exposes variables that start with{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px]">VITE_</code>.
        </>
      ),
      code: ENV_SNIPPET,
    },
    {
      title: 'Run the database schema',
      body: (
        <>
          Open <strong>SQL Editor → New query</strong> in Supabase, paste the whole contents of{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px]">supabase/schema.sql</code> and
          run it. It creates the tables, indexes, triggers, storage bucket and all Row Level Security
          policies. If you want the exclusive super admin role, run{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px]">
            supabase/migrations/2026-12-05-super-admin.sql
          </code>{' '}
          afterwards — it is safe to re-run and never rewrites existing roles.
        </>
      ),
      code: null,
    },
    {
      title: 'Restart the dev server',
      body: (
        <>
          Stop and start <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px]">npm run dev</code>{' '}
          so Vite reloads the new environment variables, then reload this page.
        </>
      ),
      code: null,
    },
    {
      title: 'Create your account and load demo data',
      body: (
        <>
          Register in the app. Optionally run{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px]">supabase/seed.sql</code> to add
          eight departments and clearly labelled demonstration reports attached to your account.
        </>
      ),
      code: null,
    },
    {
      title: 'Assign the exclusive super admin role',
      body: (
        <>
          Register your own account first, then copy your UUID from <strong>Profile → Account ID</strong>{' '}
          and run this in the SQL editor. Only the SQL editor can grant it — there is no registration
          option, no admin screen button and no API path to it, and the database refuses a second
          super admin.
        </>
      ),
      code: SUPER_ADMIN_SNIPPET,
    },
    {
      title: 'Promote a department administrator (optional)',
      body: (
        <>
          Sign up with a separate account for the officer role, then run this in the SQL editor.
          Administrators can manage citizens and staff, but they can never grant super admin.
        </>
      ),
      code: ADMIN_SNIPPET,
    },
  ];

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Setup guide</span>
        <h1 className="mt-2 text-3xl font-extrabold text-heading sm:text-4xl">Connect CivicPulse to Supabase</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
          CivicPulse is a real full-stack application: every report, vote and comment is stored in
          PostgreSQL. Until the two public credentials are present it runs in configuration mode and
          clearly says so instead of faking successful writes.
        </p>

        <Card
          className={cn(
            'mt-6 flex flex-wrap items-center gap-3 p-4',
            isSupabaseConfigured ? 'border-emerald-200 bg-emerald-50/60' : 'border-amber-200 bg-amber-50/60',
          )}
        >
          {isSupabaseConfigured ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <TriangleAlert className="h-5 w-5 text-amber-600" />
          )}
          <div className="flex-1">
            <p className="text-[13.5px] font-bold text-heading">
              {isSupabaseConfigured
                ? 'Supabase credentials detected'
                : 'Supabase credentials not found in this build'}
            </p>
            <p className="text-[12px] text-ink-soft">
              {isSupabaseConfigured
                ? 'If tables or policies are still missing, run supabase/schema.sql again — it is idempotent.'
                : 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart the dev server.'}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            <RefreshCw className="h-3.5 w-3.5" /> Recheck
          </Button>
        </Card>

        <ol className="mt-8 space-y-4">
          {steps.map((step, index) => (
            <li key={step.title} className="card-surface p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-[12px] font-bold text-white">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[15px] font-bold text-heading">{step.title}</h2>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">{step.body}</p>
                  {step.code ? (
                    <div className="relative mt-3 overflow-hidden rounded-xl bg-navy-950">
                      <button
                        type="button"
                        onClick={() => void copy(step.title, step.code ?? '')}
                        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/20"
                      >
                        {copying === step.title ? <CheckCircle2 className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copying === step.title ? 'Copied' : 'Copy'}
                      </button>
                      <pre className="overflow-x-auto p-4 text-[12px] leading-relaxed text-slate-300">
                        <code>{step.code}</code>
                      </pre>
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-brand-600" />
              <h2 className="text-sm font-bold text-heading">What the schema creates</h2>
            </div>
            <ul className="mt-3 space-y-2">
              {TABLES.map((table) => (
                <li key={table} className="flex gap-2 text-[12.5px] leading-relaxed text-ink-soft">
                  <Circle className="mt-1.5 h-1.5 w-1.5 shrink-0 fill-slate-300 text-slate-300" />
                  <span>{table}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              <h2 className="text-sm font-bold text-heading">Security model</h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-ink-soft">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                Row Level Security is enabled on every table; the browser only ever uses the public anon
                key.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                Official status changes run through SECURITY DEFINER functions that check the caller’s
                role.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                Photos are limited to 5 MB JPG/PNG/WebP inside a public bucket, with uploads scoped to the
                signed-in user’s folder.
              </li>
            </ul>
            <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 p-2.5 text-[11.5px] leading-relaxed text-amber-800">
              <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Never put the Supabase service_role key in a VITE_ variable or anywhere in this frontend.
            </p>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/register" className={buttonStyles({ size: 'md' })}>
            Create an account
          </Link>
          <Link to="/community" className={buttonStyles({ variant: 'outline', size: 'md' })}>
            Browse community issues
          </Link>
        </div>
      </div>
    </div>
  );
}

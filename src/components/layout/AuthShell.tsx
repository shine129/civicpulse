import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const BENEFITS = [
  'Report civic problems with photos and coordinates',
  'Follow every official status change in one timeline',
  'Support your neighbours’ reports with an upvote',
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col overflow-hidden bg-navy-sheen p-12 lg:flex">
        <div className="absolute inset-0 bg-grid-dark opacity-50" aria-hidden />
        <div
          className="absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl"
          aria-hidden
        />

        <div className="relative">
          <Logo variant="light" />
        </div>

        <div className="relative my-auto max-w-md animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-brand-200 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400" aria-hidden />
            Civic infrastructure, in public
          </span>
          <h2 className="mt-5 text-[34px] font-extrabold leading-[1.1] text-white">
            Your Voice. Your City. Your Change.
          </h2>
          <p className="mt-4 text-[13.5px] leading-relaxed text-white/80">
            CivicPulse is the shared record between residents and municipal departments — every report
            has an owner, a reference number and a public status trail.
          </p>
          <ul className="mt-8 space-y-3">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5 text-[13px] text-white/80">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-500/20">
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand-300" />
                </span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[11px] text-white/60">
          <ShieldCheck className="h-3.5 w-3.5" />
          Authentication, data and storage are secured by Supabase with row level security.
        </div>
      </aside>

      <main className="relative flex flex-col bg-surface">
        <div className="absolute right-4 top-4 lg:right-6 lg:top-6">
          <ThemeToggle />
        </div>

        <div className="flex items-center justify-between p-5 lg:hidden">
          <Logo />
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-ink-soft transition hover:text-heading"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-md animate-page-in">
            <div className="mb-6 hidden lg:block">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-ink-muted transition hover:text-heading"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to CivicPulse
              </Link>
            </div>
            <h1 className="text-[26px] font-extrabold leading-tight text-heading sm:text-[30px]">
              {title}
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">{subtitle}</p>
            <div className="mt-6 rounded-3xl border border-slate-200/70 bg-card p-5 shadow-card sm:p-6">
              {children}
            </div>
            {footer ? (
              <div className="mt-5 text-center text-[12.5px] text-ink-muted">{footer}</div>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}

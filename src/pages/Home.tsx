import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardList,
  MapPin,
  MessageSquare,
  Quote,
  ShieldCheck,
  ThumbsUp,
  TrendingUp,
  Users,
} from 'lucide-react';
import { CATEGORIES } from '@/lib/constants';
import { getPlatformStats, listIssues, type PlatformStats } from '@/lib/api';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { IssueWithMeta } from '@/lib/types';
import { cn, formatNumber, percent, safeErrorMessage } from '@/lib/utils';
import { StatusBadge, IssueCardSkeleton, SectionHeading } from '@/components/ui/Primitives';
import { buttonStyles } from '@/components/ui/Button';
import { IssueCard } from '@/components/issues/IssueCard';
import { SetupNotice } from '@/components/SetupNotice';
import { AmbientBackground } from '@/components/effects/AmbientBackground';
import { AnimatedHeadline } from '@/components/effects/AnimatedHeadline';
import { Counter } from '@/components/effects/Counter';
import { Marquee } from '@/components/effects/Marquee';
import { Reveal } from '@/components/effects/Reveal';

const STEPS = [
  {
    icon: MapPin,
    title: 'Report the problem',
    body: 'Pin the location, attach a photo and describe what is wrong. It takes under two minutes.',
  },
  {
    icon: ClipboardList,
    title: 'Officers review it',
    body: 'Your report gets a reference number and is verified by the municipal control room.',
  },
  {
    icon: Building2,
    title: 'Assigned to a department',
    body: 'The responsible department receives the work order with a public status trail.',
  },
  {
    icon: CheckCircle2,
    title: 'Track it to resolution',
    body: 'Follow every update, add your feedback and see the resolution evidence when it closes.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'The streetlight outside our gate was fixed in five days. Being able to see the work order status made all the difference.',
    name: 'Ananya S.',
    role: 'Resident, Ward 4',
  },
  {
    quote:
      'We reported the same drainage overflow for months on phone calls. One CivicPulse report got 60 supporters and a real inspection.',
    name: 'Rahul M.',
    role: 'Resident Welfare Association',
  },
  {
    quote:
      'As a department engineer I finally get photographs and exact coordinates instead of vague complaint letters.',
    name: 'Kavita D.',
    role: 'Sanitation Department',
  },
];

const TRUST = ['Privacy-first reporting', 'Role-based access', 'Full audit trail'];

export function Home() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [recent, setRecent] = useState<IssueWithMeta[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    (async () => {
      try {
        const [platformStats, list] = await Promise.all([
          getPlatformStats(),
          listIssues({ pageSize: 6, sort: 'newest' }),
        ]);
        if (!active) return;
        setStats(platformStats);
        setRecent(list.issues);
      } catch (caught) {
        if (active) {
          setStats(null);
          setError(safeErrorMessage(caught, 'Could not load live data from the database.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const resolutionRate = percent(stats?.resolved_issues ?? 0, stats?.total_issues ?? 0);
  const ticker = useMemo(
    () => recent.map((issue) => `${issue.reference_number} · ${issue.title}`),
    [recent],
  );

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-navy text-white">
        <AmbientBackground network grid />
        <div className="container-page relative grid items-center gap-16 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-28">
          <div>
            <span className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11.5px] font-semibold text-teal-300 backdrop-blur">
              <span className="relative flex h-2 w-2" aria-hidden>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-300/60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-300" />
              </span>
              Civic engagement, made accountable
            </span>

            <h1 className="mt-6 text-[2.65rem] font-extrabold leading-[1.03] tracking-[-0.03em] sm:text-6xl lg:text-[64px]">
              <AnimatedHeadline words={['Make', 'your', 'city', 'better,']} />
              <AnimatedHeadline
                words={['one', 'report', 'at', 'a', 'time.']}
                delay={420}
                wordClassName="text-aurora"
              />
            </h1>

            <p className="mt-6 max-w-xl animate-fade-up text-[15.5px] leading-relaxed text-white/80 sm:text-base [animation-delay:180ms]">
              CivicPulse is the shared workspace between residents and local authorities. Report
              potholes, garbage, water or streetlight problems, rally your neighbours behind them, and
              follow every official update until the work is actually done.
            </p>

            <div className="mt-8 flex animate-fade-up flex-col gap-3 [animation-delay:260ms] sm:flex-row">
              <Link to="/report" className={buttonStyles({ size: 'lg', className: 'shadow-glow' })}>
                Report an Issue <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/community"
                className={buttonStyles({
                  size: 'lg',
                  variant: 'outline',
                  className:
                    'border-white/20 bg-white/5 text-white backdrop-blur hover:border-white/40 hover:bg-white/10',
                })}
              >
                Explore Community Issues
              </Link>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-semibold text-white/70">
              {TRUST.map((item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand-400" /> {item}
                </li>
              ))}
            </ul>

            <dl className="mt-10 grid max-w-lg animate-fade-up grid-cols-3 gap-4 border-t border-white/10 pt-6 [animation-delay:340ms]">
              <Metric
                label="Reports filed"
                value={stats ? <Counter value={stats.total_issues} /> : '—'}
              />
              <Metric
                label="Issues resolved"
                value={stats ? <Counter value={stats.resolved_issues} /> : '—'}
              />
              <Metric
                label="Citizens onboard"
                value={stats ? <Counter value={stats.citizens} /> : '—'}
              />
            </dl>
          </div>

          <HeroPreview />
        </div>
      </section>

      {/* Live activity strip */}
      <section className="border-b border-slate-200/70 bg-card">
        <div className="container-page py-4">
          <div className="flex items-center gap-4">
            <span className="flex shrink-0 items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
              <span className="relative flex h-1.5 w-1.5" aria-hidden>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500/60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-500" />
              </span>
              Live activity
            </span>
            {ticker.length > 0 ? (
              <Marquee items={ticker} className="min-w-0 flex-1" />
            ) : (
              <p className="truncate text-[12px] text-ink-muted">
                Community reports appear here the moment a resident files one.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="container-page scroll-mt-24 py-16 sm:py-20">
        <Reveal>
          <SectionHeading
            eyebrow="How CivicPulse works"
            title="A transparent path from complaint to completion"
            description="Every report follows the same audited lifecycle. Citizens, officers and department staff all work from the same record."
            align="center"
          />
        </Reveal>
        <div className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div
            className="hairline-x pointer-events-none absolute left-[8%] right-[8%] top-8 hidden h-px lg:block"
            aria-hidden
          />
          {STEPS.map((step, index) => (
            <Reveal key={step.title} delay={index * 90} className="h-full">
              <div className="group relative h-full rounded-3xl border border-slate-200/70 bg-card p-6 shadow-card transition-all duration-300 ease-out-expo hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-card-hover">
                <span className="pointer-events-none absolute right-5 top-4 text-4xl font-extrabold text-slate-100 transition-colors duration-300 group-hover:text-brand-50">
                  0{index + 1}
                </span>
                <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100 transition-all duration-300 group-hover:bg-brand-sheen group-hover:text-white group-hover:shadow-glow-sm">
                  <step.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-[15px] font-bold text-heading">{step.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Live stats */}
      <section className="border-y border-slate-200/70 bg-card">
        <div className="container-page py-12">
          {!isSupabaseConfigured ? (
            <SetupNotice
              title="Live city statistics appear here"
              description="Counts are calculated from real database records — no hardcoded numbers. Connect Supabase to load them."
            />
          ) : error ? (
            <DataError message={error} />
          ) : (
            <Reveal>
              <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:items-center">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">
                    Live platform numbers
                  </span>
                  <h2 className="mt-2 text-2xl font-bold text-heading sm:text-3xl">
                    Real reports from real residents
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
                    Every number on this page is counted straight from the CivicPulse database. Seeded
                    demonstration reports are labelled so they can never be mistaken for live
                    complaints.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2">
                  <StatTile icon={ClipboardList} label="Total reports" value={stats?.total_issues ?? 0} />
                  <StatTile icon={CheckCircle2} label="Resolved" value={stats?.resolved_issues ?? 0} tone="teal" />
                  <StatTile icon={Users} label="Citizens" value={stats?.citizens ?? 0} tone="violet" />
                  <StatTile icon={Building2} label="Departments" value={stats?.departments ?? 0} tone="amber" />
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-16 sm:py-20">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="Popular categories"
              title="What are neighbours reporting?"
              description="Choose a category to jump straight into the community feed."
            />
            <Link to="/community" className={buttonStyles({ variant: 'outline', size: 'sm' })}>
              Browse all reports <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {CATEGORIES.map((category) => {
              const count = stats?.category_counts?.[category.value] ?? 0;
              return (
                <Link
                  key={category.value}
                  to={`/community?category=${category.value}`}
                  className="group flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-card p-4 shadow-card transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-brand-200 hover:shadow-card-hover"
                >
                  <span
                    className={cn(
                      'grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-transform duration-300 ease-out-expo group-hover:scale-110 group-hover:-rotate-3',
                      category.tint,
                    )}
                  >
                    <category.icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-bold text-heading">
                      {category.label}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-ink-muted">
                      {isSupabaseConfigured ? `${formatNumber(count)} reports` : 'Report a problem'}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* Recent reports */}
      <section className="bg-card py-16 sm:py-20">
        <div className="container-page">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading
                eyebrow="Recently reported"
                title="Issues from your community"
                description="Support a report with an upvote to push it higher on the municipal priority list."
              />
              <Link to="/community" className={buttonStyles({ variant: 'outline', size: 'sm' })}>
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>

          {!isSupabaseConfigured ? (
            <div className="mt-8">
              <SetupNotice />
            </div>
          ) : loading ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <IssueCardSkeleton key={index} />
              ))}
            </div>
          ) : error ? (
            <div className="mt-8">
              <DataError message={error} />
            </div>
          ) : recent.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-surface p-10 text-center">
              <h3 className="text-base font-semibold text-heading">No reports yet</h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
                Once residents start reporting, the newest civic issues will appear here. Be the first
                to raise one.
              </p>
              <Link to="/report" className={buttonStyles({ className: 'mt-5', size: 'sm' })}>
                Report the first issue
              </Link>
            </div>
          ) : (
            <div className="stagger-children mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map((issue) => (
                <IssueCard key={issue.id} issue={issue} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Impact */}
      <section className="container-page py-16 sm:py-20">
        <Reveal>
          <div
            className="group relative overflow-hidden rounded-4xl bg-navy px-6 py-12 sm:px-12"
            onMouseMove={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
              event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
            }}
          >
            <AmbientBackground network fade={false} />
            <div
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              style={{
                background:
                  'radial-gradient(340px circle at var(--mx, 50%) var(--my, 50%), rgb(52 211 153 / 0.16), transparent 70%)',
              }}
              aria-hidden
            />
            <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-teal-300">
                  Community impact
                </span>
                <h2 className="mt-2 text-2xl font-bold text-white sm:text-[32px] sm:leading-tight">
                  Accountability you can measure
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/80">
                  CivicPulse keeps a permanent record of every status change and official remark.
                  That means residents can verify progress, and departments can show their work.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/report" className={buttonStyles({ size: 'md' })}>
                    Report an Issue
                  </Link>
                  <Link
                    to="/about"
                    className={buttonStyles({
                      variant: 'outline',
                      size: 'md',
                      className: 'border-white/20 bg-white/5 text-white hover:bg-white/10',
                    })}
                  >
                    Why transparency matters
                  </Link>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur transition-colors duration-300 hover:border-white/20 hover:bg-white/10">
                  <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-white/70">
                    <TrendingUp className="h-4 w-4 text-teal-300" /> Resolution rate
                  </p>
                  <Counter
                    value={resolutionRate}
                    suffix="%"
                    className="mt-2 block text-3xl font-extrabold text-white"
                  />
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-400 to-brand-400 transition-all duration-700"
                      style={{ width: `${resolutionRate}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11.5px] text-white/60">
                    {formatNumber(stats?.resolved_issues ?? 0)} of{' '}
                    {formatNumber(stats?.total_issues ?? 0)} reports closed
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur transition-colors duration-300 hover:border-white/20 hover:bg-white/10">
                  <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-white/70">
                    <BellRing className="h-4 w-4 text-teal-300" /> Status updates
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-white">6</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-white/70">
                    Tracked stages from <span className="text-white">Reported</span> to{' '}
                    <span className="text-white">Resolved</span>, each with a timestamp and officer
                    remark.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur sm:col-span-2">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-300" />
                    <p className="text-[13px] leading-relaxed text-white/80">
                      Citizens can only edit their own open reports. Official statuses, department
                      assignments and resolution notes are restricted to authorised municipal roles by
                      database-level security policies.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Testimonials */}
      <section className="bg-card py-16 sm:py-20">
        <div className="container-page">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading
                eyebrow="Community voices"
                title="What residents and officers say"
                description="Illustrative sample content created for this academic project demonstration."
              />
              <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-700 ring-1 ring-inset ring-amber-200">
                Sample content
              </span>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((testimonial, index) => (
              <Reveal key={testimonial.name} delay={index * 90} className="h-full">
                <figure className="h-full rounded-3xl border border-slate-200/80 bg-surface p-6 transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-brand-200/70 hover:shadow-card-hover">
                  <Quote className="h-6 w-6 text-brand-300" />
                  <blockquote className="mt-3 text-[14px] leading-relaxed text-ink-soft">
                    “{testimonial.quote}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-slate-200 pt-4">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-navy text-xs font-bold text-white">
                      {testimonial.name.slice(0, 1)}
                    </span>
                    <span>
                      <span className="block text-[13px] font-bold text-heading">
                        {testimonial.name}
                      </span>
                      <span className="block text-[12px] text-ink-muted">{testimonial.role}</span>
                    </span>
                    <span className="ml-auto rounded bg-card px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 ring-1 ring-inset ring-slate-200">
                      Sample
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pb-20 pt-4">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-4xl bg-gradient-to-br from-brand-700 via-brand-600 to-teal-500 px-6 py-14 text-center sm:px-12">
            <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-25" aria-hidden />
            <div
              className="pointer-events-none absolute -left-16 -top-24 h-72 w-72 animate-aurora rounded-full bg-white/20 blur-3xl"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute -bottom-28 -right-10 h-72 w-72 animate-aurora rounded-full bg-teal-200/25 blur-3xl [animation-delay:-9s]"
              aria-hidden
            />
            <div className="relative mx-auto max-w-2xl">
              <h2 className="text-2xl font-extrabold text-white sm:text-[34px] sm:leading-tight">
                See something broken? Say something useful.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-blue-50">
                A clear photo, an accurate location and a short description is all it takes to start a
                paper trail that departments have to answer.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/report"
                  className={buttonStyles({
                    size: 'lg',
                    className: 'bg-card text-brand-700 hover:bg-blue-50',
                  })}
                >
                  <Camera className="h-4 w-4" /> Report an Issue
                </Link>
                <Link
                  to="/community"
                  className={buttonStyles({
                    size: 'lg',
                    variant: 'outline',
                    className: 'border-white/30 bg-white/10 text-white backdrop-blur hover:bg-white/20',
                  })}
                >
                  <MessageSquare className="h-4 w-4" /> Join the discussion
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}

function DataError({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
      <p className="text-sm font-bold text-red-800">The database did not respond</p>
      <p className="mt-1 text-[13px] leading-relaxed text-red-700">
        {message} Check that <code className="rounded bg-slate-100 px-1">supabase/schema.sql</code> has
        been run and the credentials in <code className="rounded bg-slate-100 px-1">.env</code> are
        correct — nothing on this page is a placeholder number.
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="mt-0.5 text-[11.5px] font-medium uppercase tracking-wide text-white/70">
        {label}
      </dt>
      <dd className="text-2xl font-extrabold text-white">{value}</dd>
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  tone = 'brand',
}: {
  icon: typeof Users;
  label: string;
  value: number;
  tone?: 'brand' | 'teal' | 'violet' | 'amber';
}) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600',
    teal: 'bg-teal-50 text-teal-600',
    violet: 'bg-violet-50 text-violet-600',
    amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-surface p-4 transition-all duration-300 ease-out-expo hover:-translate-y-0.5 hover:border-brand-200/70">
      <span
        className={cn(
          'grid h-8 w-8 place-items-center rounded-lg transition-transform duration-300 group-hover:scale-110',
          tones[tone],
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <Counter
        value={value}
        className="mt-2.5 block text-2xl font-extrabold text-heading"
      />
      <p className="text-[11.5px] font-medium uppercase tracking-wide text-ink-muted">{label}</p>
    </div>
  );
}

function HeroPreview() {
  return (
    <div className="relative mx-auto hidden w-full max-w-md animate-fade-up sm:block [animation-delay:220ms]">
      <div className="absolute -left-6 top-24 z-20 w-44 animate-float rounded-xl border border-white/20 bg-card p-3 shadow-2xl">
        <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600">
          <CheckCircle2 className="h-3.5 w-3.5" /> Resolution uploaded
        </p>
        <p className="mt-1 text-[11px] leading-snug text-ink-muted">
          Streetlight replaced · Ward 4
        </p>
      </div>

      <div className="absolute -right-4 bottom-16 z-20 w-40 animate-float rounded-xl border border-white/20 bg-card p-3 shadow-2xl [animation-delay:-3s]">
        <p className="flex items-center gap-1.5 text-[11px] font-bold text-heading">
          <ThumbsUp className="h-3.5 w-3.5 text-teal-600" /> 12 neighbours
        </p>
        <p className="mt-1 text-[11px] leading-snug text-ink-muted">supported this report</p>
      </div>

      <div className="relative rounded-3xl border border-white/10 bg-white/[0.07] p-3 backdrop-blur">
        <div className="rounded-2xl bg-card p-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              CP-001042 · Roads
            </span>
            <StatusBadge status="in_progress" size="sm" />
          </div>
          <h3 className="mt-2 text-[15px] font-bold leading-snug text-heading">
            Deep pothole near Sector 12 market entrance
          </h3>
          <div className="mt-3 grid h-28 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200">
            <div className="text-center">
              <Camera className="mx-auto h-6 w-6 text-ink-muted" />
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                Photo attached
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" /> Sector 12, Ward 4
            </span>
            <span>2 days ago</span>
          </div>
          <div className="mt-3.5 flex items-center gap-1">
            {[0, 1, 2, 3, 4, 5].map((step) => (
              <span
                key={step}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors duration-500',
                  step <= 4 ? 'bg-brand-500' : 'bg-slate-200',
                )}
              />
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
            <span>Reported</span>
            <span className="text-brand-600">In progress</span>
            <span>Resolved</span>
          </div>
          <div className="mt-3.5 flex items-center gap-2 rounded-xl bg-slate-50 p-2.5">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-navy text-[9px] font-bold text-white">
              RD
            </span>
            <div className="min-w-0 flex-1">
              <div className="h-1.5 w-24 rounded-full bg-slate-200" />
              <div className="mt-1 h-1.5 w-16 rounded-full bg-slate-200/70" />
            </div>
            <BarChart3 className="h-4 w-4 text-ink-muted" />
          </div>
        </div>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { SITE } from '@/lib/constants';

const COLUMNS = [
  {
    title: 'Platform',
    links: [
      { to: '/community', label: 'Community Issues' },
      { to: '/report', label: 'Report an Issue' },
      { to: '/dashboard', label: 'Citizen Dashboard' },
      { to: '/#how-it-works', label: 'How it works' },
    ],
  },
  {
    title: 'Organisation',
    links: [
      { to: '/about', label: 'About CivicPulse' },
      { to: '/contact', label: 'Contact' },
      { to: '/admin/analytics', label: 'City Analytics' },
      { to: '/setup', label: 'Setup guide' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { to: '/privacy', label: 'Privacy Policy' },
      { to: '/terms', label: 'Terms of Use' },
      { to: '/community', label: 'Community Guidelines' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-white/10 bg-navy-sheen text-white/80">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-40" aria-hidden />
      <div
        className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-brand-500/15 blur-3xl"
        aria-hidden
      />
      <div className="container-page relative grid gap-10 py-14 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo variant="light" />
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-white/70">
            CivicPulse is an independent civic engagement platform that helps residents report public
            infrastructure problems and follow them through to resolution.
          </p>
          <div className="mt-5 space-y-2 text-[13px] text-white/70">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand-300" /> {SITE.city}
            </p>
            <a
              href={`mailto:${SITE.email}`}
              className="flex items-center gap-2 transition hover:text-white"
            >
              <Mail className="h-4 w-4 text-brand-300" /> {SITE.email}
            </a>
          </div>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h3 className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-white/60">
              {column.title}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group inline-flex items-center gap-1 text-[13px] text-white/70 transition hover:text-white"
                  >
                    {link.label}
                    <ArrowUpRight className="h-3 w-3 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-60" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="relative border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-[11.5px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CivicPulse. Built as an academic civic-tech project.</p>
          <p>
            Not affiliated with any government body. Seeded demonstration reports are clearly labelled
            “Demo data”.
          </p>
        </div>
      </div>
    </footer>
  );
}

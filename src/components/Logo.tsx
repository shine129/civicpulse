import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Logo({
  variant = 'dark',
  className,
  to = '/',
}: {
  variant?: 'dark' | 'light';
  className?: string;
  to?: string;
}) {
  return (
    <Link
      to={to}
      className={cn('group inline-flex items-center gap-2.5', className)}
      aria-label="CivicPulse home"
    >
      <span
        className={cn(
          'relative grid h-9 w-9 place-items-center rounded-2xl transition-all duration-300 ease-out-expo group-hover:-rotate-6 group-hover:scale-105',
          variant === 'dark'
            ? 'bg-gradient-to-br from-navy-800 to-navy-950 shadow-card'
            : 'bg-white/10 ring-1 ring-inset ring-white/20 backdrop-blur',
        )}
      >
        <Activity className="h-[18px] w-[18px] text-brand-300" strokeWidth={2.8} aria-hidden />
        <span
          className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-brand-400 ring-2 ring-card"
          aria-hidden
        />
      </span>
      <span
        className={cn(
          'text-[17px] font-extrabold tracking-tight',
          variant === 'dark' ? 'text-heading' : 'text-white',
        )}
      >
        Civic
        <span
          className={cn(
            'bg-gradient-to-r bg-clip-text text-transparent',
            variant === 'dark' ? 'from-brand-500 to-teal-500' : 'from-brand-300 to-teal-300',
          )}
        >
          Pulse
        </span>
      </span>
    </Link>
  );
}

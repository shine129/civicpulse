import { Link } from 'react-router-dom';
import { ArrowRight, Database } from 'lucide-react';
import { buttonStyles } from '@/components/ui/Button';

export function SetupNotice({
  title = 'Connect the database to see live data',
  description = 'CivicPulse reads every report, comment and vote from Supabase. Add your project URL and anon key, then run the SQL schema — the setup guide walks through each step.',
  compact = false,
}: {
  title?: string;
  description?: string;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-5' : 'rounded-2xl border border-dashed border-slate-300 bg-card p-8 text-center'}>
      <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <Database className="h-5 w-5" />
      </span>
      <h3 className="mt-3 text-base font-semibold text-heading">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">{description}</p>
      <Link to="/setup" className={buttonStyles({ size: 'sm', className: 'mt-4' })}>
        Open setup guide <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

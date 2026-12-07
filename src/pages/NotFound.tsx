import { Link } from 'react-router-dom';
import { Compass, Home, Search } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { buttonStyles } from '@/components/ui/Button';

export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <div className="container-page flex h-16 items-center">
        <Logo />
      </div>
      <div className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="w-full max-w-lg text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
            <Compass className="h-7 w-7" />
          </span>
          <p className="mt-5 text-[64px] font-extrabold leading-none text-heading">404</p>
          <h1 className="mt-2 text-xl font-bold text-heading">This page is not on the map</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            The link may be broken or the report may have been removed. Head back to the community feed to
            keep exploring civic issues.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link to="/" className={buttonStyles({ size: 'md' })}>
              <Home className="h-4 w-4" /> Back to home
            </Link>
            <Link to="/community" className={buttonStyles({ variant: 'outline', size: 'md' })}>
              <Search className="h-4 w-4" /> Community issues
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

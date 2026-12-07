import { Link, Outlet } from 'react-router-dom';
import { ArrowRight, TriangleAlert } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { PageTransition } from './PageTransition';
import { isSupabaseConfigured } from '@/lib/supabase';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {!isSupabaseConfigured ? (
        <div className="border-b border-amber-200/70 bg-amber-50 text-amber-900">
          <div className="container-page flex flex-wrap items-center justify-center gap-2 py-2 text-center text-[12.5px] font-semibold">
            <TriangleAlert className="h-4 w-4" />
            Backend not connected. CivicPulse is running in configuration mode —
            <Link
              to="/setup"
              className="inline-flex items-center gap-1 font-extrabold underline underline-offset-2"
            >
              view the Supabase setup steps <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : null}
      <Navbar />
      <main id="main" className="flex-1">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}

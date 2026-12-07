import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

/**
 * Re-keys on every pathname change so each page animates in with the same
 * short, eased transition instead of snapping into place.
 */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className={cn('animate-page-in', className)}>
      {children}
    </div>
  );
}

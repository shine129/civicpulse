import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * A hairline progress bar that tracks how far the reader has scrolled.
 * Positioned by its parent (the sticky navigation header).
 */
export function ScrollProgress({ className }: { className?: string }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      className={cn('pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden', className)}
      aria-hidden
    >
      <div
        className="h-full rounded-r-full bg-gradient-to-r from-brand-500 via-teal-400 to-brand-300 shadow-[0_0_12px_rgb(var(--c-brand-500)/0.7)]"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}

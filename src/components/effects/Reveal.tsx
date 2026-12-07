import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Stagger in milliseconds. */
  delay?: number;
  /** Keep observing after the first reveal (rarely needed). */
  repeat?: boolean;
}

/**
 * Fades and lifts its children into view the first time they enter the
 * viewport. The hidden state is only applied once JS runs, so without
 * JavaScript (or with reduced motion) the content is simply visible.
 */
export function Reveal({ children, className, delay = 0, repeat = false }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (!('IntersectionObserver' in window)) {
      node.dataset.reveal = 'in';
      return;
    }

    node.dataset.reveal = 'out';
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.dataset.reveal = 'in';
            if (!repeat) observer.disconnect();
          } else if (repeat) {
            node.dataset.reveal = 'out';
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [repeat]);

  return (
    <div
      ref={ref}
      className={cn(className)}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

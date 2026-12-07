import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface CounterProps {
  value: number;
  /** Animation length in milliseconds. */
  duration?: number;
  /** Custom formatter, e.g. `formatNumber`. */
  format?: (value: number) => string;
  className?: string;
  prefix?: string;
  suffix?: string;
}

/**
 * Counts up from zero (or from the previous value) the first time it scrolls
 * into view. Falls back to the final value instantly for reduced motion.
 */
export function Counter({
  value,
  duration = 1400,
  format,
  className,
  prefix = '',
  suffix = '',
}: CounterProps) {
  const nodeRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(0);
  const displayRef = useRef(0);
  const frameRef = useRef(0);
  const startedRef = useRef(false);

  useEffect(() => {
    if (reduced) {
      displayRef.current = value;
      setDisplay(value);
      return;
    }

    const run = () => {
      window.cancelAnimationFrame(frameRef.current);
      const from = displayRef.current;
      const delta = value - from;
      if (delta === 0) {
        setDisplay(value);
        return;
      }
      const started = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - started) / duration);
        const eased = 1 - Math.pow(1 - progress, 4);
        displayRef.current = from + delta * eased;
        setDisplay(displayRef.current);
        if (progress < 1) {
          frameRef.current = window.requestAnimationFrame(tick);
        } else {
          displayRef.current = value;
          setDisplay(value);
        }
      };
      frameRef.current = window.requestAnimationFrame(tick);
    };

    const node = nodeRef.current;
    const canObserve = node && 'IntersectionObserver' in window;

    if (startedRef.current || !canObserve) {
      startedRef.current = true;
      run();
      return () => window.cancelAnimationFrame(frameRef.current);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startedRef.current = true;
          observer.disconnect();
          run();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frameRef.current);
    };
  }, [value, duration, reduced]);

  const text = format ? format(display) : Math.round(display).toLocaleString('en-IN');

  return (
    <span ref={nodeRef} className={className}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
}

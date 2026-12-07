import { cn } from '@/lib/utils';

interface MarqueeProps {
  items: string[];
  className?: string;
  /** Seconds for one full loop. */
  speed?: number;
  /** Tailwind classes applied to each item chip. */
  itemClassName?: string;
}

/**
 * An infinite horizontal ticker. The list is duplicated to create a seamless
 * loop, the duplicate is hidden from assistive technology, and hovering pauses
 * the animation so the content stays readable.
 */
export function Marquee({ items, className, speed = 44, itemClassName }: MarqueeProps) {
  if (items.length === 0) return null;
  const track = [...items, ...items];

  return (
    <div className={cn('group/marquee relative overflow-hidden', className)}>
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-card to-transparent" aria-hidden />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-card to-transparent" aria-hidden />
      <div
        className="flex w-max animate-marquee items-center gap-2.5 pr-2.5 group-hover/marquee:[animation-play-state:paused]"
        style={{ animationDuration: `${speed}s` }}
      >
        {track.map((item, index) => (
          <span
            key={`${item}-${index}`}
            aria-hidden={index >= items.length}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200/70 bg-surface px-3.5 py-1.5 text-[12px] font-semibold text-ink-soft',
              itemClassName,
            )}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500/80" aria-hidden />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

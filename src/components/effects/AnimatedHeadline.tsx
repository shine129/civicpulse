import { Fragment } from 'react';
import { cn } from '@/lib/utils';

interface AnimatedHeadlineProps {
  words: string[];
  className?: string;
  wordClassName?: string;
  /** Base delay before the first word animates. */
  delay?: number;
  /** Milliseconds between words. */
  stagger?: number;
}

/**
 * Renders a headline word by word so each word can rise and un-blur into
 * place. Screen readers still read it as one continuous sentence.
 */
export function AnimatedHeadline({
  words,
  className,
  wordClassName,
  delay = 120,
  stagger = 55,
}: AnimatedHeadlineProps) {
  return (
    <span className={cn('block', className)}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span
            className={cn('headline-word', wordClassName)}
            style={{ animationDelay: `${delay + index * stagger}ms` }}
          >
            {word}
          </span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </span>
  );
}

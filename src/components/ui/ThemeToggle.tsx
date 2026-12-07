import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

export function ThemeToggle({
  className,
  variant = 'card',
  size = 'md',
}: {
  className?: string;
  variant?: 'card' | 'onNavy';
  size?: 'sm' | 'md';
}) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      className={cn(
        'tap-none group relative grid place-items-center overflow-hidden rounded-xl border transition-all duration-300 ease-out-expo active:scale-95',
        size === 'sm' ? 'h-9 w-9' : 'h-10 w-10',
        variant === 'onNavy'
          ? 'border-white/15 bg-white/5 text-teal-200 hover:border-white/25 hover:bg-white/10 hover:text-white'
          : 'border-slate-200 bg-card text-ink-muted hover:-translate-y-0.5 hover:border-brand-200 hover:text-brand-700 hover:shadow-soft',
        className,
      )}
    >
      <span
        className={cn(
          'absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100',
          variant === 'onNavy'
            ? 'bg-gradient-to-br from-teal-400/20 to-brand-500/10'
            : 'bg-gradient-to-br from-brand-50 to-teal-50',
        )}
        aria-hidden
      />
      <Sun
        className={cn(
          'absolute h-[18px] w-[18px] transition-all duration-300 ease-out-expo',
          isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100',
        )}
        aria-hidden
      />
      <Moon
        className={cn(
          'absolute h-[18px] w-[18px] transition-all duration-300 ease-out-expo',
          isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
        )}
        aria-hidden
      />
      <span className="sr-only">{isDark ? 'Dark mode on' : 'Light mode on'}</span>
    </button>
  );
}

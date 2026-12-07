import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'navy';
type Size = 'sm' | 'md' | 'lg' | 'icon';

const BASE =
  'group/btn relative inline-flex select-none items-center justify-center gap-2 overflow-hidden rounded-2xl font-semibold tracking-[-0.01em] transition-all duration-300 ease-out-expo tap-none disabled:pointer-events-none disabled:opacity-55 active:scale-[0.97] disabled:active:scale-100';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-brand-sheen text-white shadow-glow-sm hover:-translate-y-0.5 hover:shadow-glow hover:brightness-[1.03]',
  secondary:
    'bg-teal-600 text-white shadow-glow-teal hover:-translate-y-0.5 hover:bg-teal-500 hover:shadow-glow-teal',
  outline:
    'border border-slate-200 bg-card text-heading shadow-soft hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-800 hover:shadow-card',
  ghost: 'text-ink-soft hover:bg-slate-100 hover:text-heading',
  danger:
    'bg-red-600 text-white shadow-[0_12px_28px_-16px_rgb(var(--c-red-600)/0.9)] hover:-translate-y-0.5 hover:bg-red-700',
  navy: 'bg-navy text-white shadow-card hover:-translate-y-0.5 hover:bg-navy-800',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 gap-1.5 px-3.5 text-[13px]',
  md: 'h-11 gap-2 px-5 text-sm',
  lg: 'h-12 gap-2 px-6 text-[15px]',
  icon: 'h-10 w-10',
};

export function buttonStyles(
  options: { variant?: Variant; size?: Size; className?: string } = {},
) {
  const { variant = 'primary', size = 'md', className } = options;
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading = false, disabled, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={buttonStyles({ variant, size, className })}
      {...props}
    >
      {variant === 'primary' || variant === 'secondary' ? (
        <span
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out-expo group-hover/btn:translate-x-full"
          aria-hidden
        />
      ) : null}
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
});

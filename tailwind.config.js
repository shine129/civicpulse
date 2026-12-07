/** @type {import('tailwindcss').Config} */

// Every colour resolves to an RGB channel variable declared in src/index.css, so a
// single `dark` class on <html> re-themes the entire app without duplicating classes.
const rgb = (name) => `rgb(var(${name}) / <alpha-value>)`;
const scale = (family, shades) =>
  Object.fromEntries(shades.map((shade) => [shade, rgb(`--c-${family}-${shade}`)]));

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        white: 'rgb(255 255 255 / <alpha-value>)',
        black: 'rgb(0 0 0 / <alpha-value>)',
        // Semantic surfaces
        card: rgb('--c-card'),
        surface: rgb('--c-surface'),
        heading: rgb('--c-heading'),
        ink: {
          DEFAULT: rgb('--c-ink'),
          soft: rgb('--c-ink-soft'),
          muted: rgb('--c-ink-muted'),
        },
        navy: {
          DEFAULT: rgb('--c-navy-900'),
          ...scale('navy', [50, 100, 200, 700, 800, 900, 950]),
        },
        brand: {
          DEFAULT: rgb('--c-brand-600'),
          ...scale('brand', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        },
        teal: scale('teal', [50, 100, 200, 300, 400, 500, 600, 700, 800]),
        emerald: scale('emerald', [50, 100, 200, 300, 400, 500, 600, 700, 800]),
        amber: scale('amber', [50, 100, 200, 300, 500, 600, 700, 800, 900]),
        sky: scale('sky', [50, 100, 200, 300, 500, 600, 700]),
        violet: scale('violet', [50, 100, 200, 300, 500, 600, 700]),
        lime: scale('lime', [50, 100, 700]),
        cyan: scale('cyan', [50, 100, 200, 700]),
        yellow: scale('yellow', [50, 100, 700]),
        red: scale('red', [50, 200, 300, 400, 500, 600, 700, 800]),
        slate: scale('slate', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(var(--shadow-rgb) / 0.05)',
        card: '0 1px 2px rgb(var(--shadow-rgb) / 0.04), 0 18px 44px -30px rgb(var(--shadow-rgb) / 0.38)',
        'card-hover':
          '0 2px 6px rgb(var(--shadow-rgb) / 0.06), 0 32px 64px -34px rgb(var(--shadow-rgb) / 0.48)',
        glow: '0 16px 38px -18px rgb(var(--c-brand-600) / 0.55)',
        'glow-sm': '0 10px 24px -14px rgb(var(--c-brand-600) / 0.65)',
        'glow-teal': '0 16px 38px -18px rgb(var(--c-teal-500) / 0.55)',
        'inner-line': 'inset 0 1px 0 rgb(255 255 255 / 0.12)',
        'inner-soft': 'inset 0 1px 0 rgb(255 255 255 / 0.7)',
        ring: '0 0 0 1px rgb(var(--c-slate-200) / 0.9)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      backgroundImage: {
        'brand-sheen': 'linear-gradient(135deg, rgb(var(--c-brand-400)) 0%, rgb(var(--c-brand-600)) 55%, rgb(var(--c-teal-600)) 100%)',
        'navy-sheen': 'linear-gradient(160deg, rgb(var(--c-navy-800)) 0%, rgb(var(--c-navy-950)) 100%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'page-in': {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.994)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'slide-in-left': {
          '0%': { opacity: '0', transform: 'translateX(-12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        pulseRing: {
          '0%': { transform: 'scale(.85)', opacity: '0.7' },
          '80%,100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pop: {
          '0%': { opacity: '0', transform: 'scale(.9)' },
          '60%': { transform: 'scale(1.03)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        aurora: {
          '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '33%': { transform: 'translate3d(3%,-4%,0) scale(1.08)' },
          '66%': { transform: 'translate3d(-3%,3%,0) scale(.96)' },
        },
        marquee: {
          '0%': { transform: 'translate3d(0,0,0)' },
          '100%': { transform: 'translate3d(-50%,0,0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .6s cubic-bezier(.16,1,.3,1) both',
        'fade-in': 'fade-in .25s ease both',
        'page-in': 'page-in .45s cubic-bezier(.16,1,.3,1) both',
        'slide-in': 'slide-in .24s cubic-bezier(.16,1,.3,1) both',
        'slide-in-left': 'slide-in-left .3s cubic-bezier(.16,1,.3,1) both',
        shimmer: 'shimmer 1.6s infinite',
        'pulse-ring': 'pulseRing 2.4s cubic-bezier(.24,.4,.36,1) infinite',
        float: 'float 6s ease-in-out infinite',
        pop: 'pop .35s cubic-bezier(.16,1,.3,1) both',
        aurora: 'aurora 26s ease-in-out infinite',
        marquee: 'marquee 44s linear infinite',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(.16,1,.3,1)',
      },
    },
  },
  plugins: [],
};

import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: 'rgb(var(--c-bg-rgb) / <alpha-value>)',
        surface: 'rgb(var(--c-surface-rgb) / <alpha-value>)',
        elevated: 'rgb(var(--c-elevated-rgb) / <alpha-value>)',
        ink: 'rgb(var(--c-text-rgb) / <alpha-value>)',
        muted: 'rgb(var(--c-muted-rgb) / <alpha-value>)',
        line: 'rgb(var(--c-border-rgb) / <alpha-value>)',
        brand: 'rgb(var(--c-brand-rgb) / <alpha-value>)',
        'brand-strong': 'rgb(var(--c-brand-strong-rgb) / <alpha-value>)',
        caramel: 'rgb(var(--c-caramel-rgb) / <alpha-value>)',
        peach: 'rgb(var(--c-peach-rgb) / <alpha-value>)',
        sage: 'rgb(var(--c-sage-rgb) / <alpha-value>)',
        rose: 'rgb(var(--c-rose-rgb) / <alpha-value>)',
        danger: 'rgb(var(--c-danger-rgb) / <alpha-value>)',
        success: 'rgb(var(--c-success-rgb) / <alpha-value>)',
        warning: 'rgb(var(--c-warning-rgb) / <alpha-value>)',
      },
      fontFamily: {
        display: ['Cairo', 'Tajawal', 'Segoe UI', 'sans-serif'],
        sans: ['Tajawal', 'Cairo', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.75rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(80,50,30,.04), 0 12px 32px -12px rgba(80,50,30,.18)',
        lift: '0 2px 4px rgba(80,50,30,.05), 0 24px 48px -20px rgba(80,50,30,.28)',
        inset: 'inset 0 1px 0 rgba(255,255,255,.35)',
      },
      maxWidth: {
        app: '1440px',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: { '100%': { transform: 'translateX(-100%)' } },
        float: {
          '0%,100%': { transform: 'translateY(0) rotate(-2deg)' },
          '50%': { transform: 'translateY(-10px) rotate(1deg)' },
        },
        'pulse-soft': {
          '0%,100%': { opacity: '1' },
          '50%': { opacity: '.55' },
        },
        'slide-up': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in .35s ease both',
        'fade-up': 'fade-up .45s cubic-bezier(.2,.7,.3,1) both',
        'scale-in': 'scale-in .25s cubic-bezier(.2,.7,.3,1) both',
        shimmer: 'shimmer 1.6s infinite',
        float: 'float 7s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        'slide-up': 'slide-up .3s ease both',
      },
    },
  },
  plugins: [],
} satisfies Config;

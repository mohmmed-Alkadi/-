import { Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils/helpers';

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label,
  suffix = 'أفراد',
  className,
  compact,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
  suffix?: string;
  className?: string;
  compact?: boolean;
}) {
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      {label && <span className="me-1 text-sm text-muted">{label}</span>}
      <div className="inline-flex items-center rounded-2xl border border-line bg-surface p-1">
        <button
          type="button"
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= min}
          className="grid h-9 w-9 place-items-center rounded-xl text-ink transition hover:bg-peach/60 disabled:opacity-35 dark:hover:bg-elevated"
          aria-label="تقليل"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className={cn('flex min-w-[4.25rem] items-baseline justify-center gap-1 px-1 text-center', compact && 'min-w-[3.25rem]')}>
          <span className="text-lg font-bold tabular-nums">{value}</span>
          <span className="text-[0.7rem] text-muted">{suffix}</span>
        </div>
        <button
          type="button"
          onClick={() => onChange(clamp(value + 1))}
          disabled={value >= max}
          className="grid h-9 w-9 place-items-center rounded-xl text-ink transition hover:bg-peach/60 disabled:opacity-35 dark:hover:bg-elevated"
          aria-label="زيادة"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function ProgressBar({
  value,
  className,
  tone = 'brand',
  label = 'نسبة التقدم',
}: {
  value: number;
  className?: string;
  tone?: 'brand' | 'sage';
  label?: string;
}) {
  const safe = Math.min(100, Math.max(0, value));
  return (
    <div
      className={cn('h-2 w-full overflow-hidden rounded-full bg-line/70', className)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(safe)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', tone === 'brand' ? 'bg-caramel' : 'bg-sage')}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

export function ProgressRing({ value, size = 64, stroke = 6, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const safe = Math.min(100, Math.max(0, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safe / 100) * circumference;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--c-border)" strokeWidth={stroke} opacity={0.6} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--c-caramel)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset .6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children ?? <span className="text-xs font-bold">{Math.round(safe)}%</span>}</div>
      <span className="sr-only">{Math.round(safe)} بالمئة</span>
    </div>
  );
}

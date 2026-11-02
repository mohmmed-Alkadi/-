import type { ReactNode } from 'react';
import { cn } from '@/utils/helpers';

export function Badge({
  children,
  className,
  tone = 'neutral',
}: {
  children: ReactNode;
  className?: string;
  tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'sage';
}) {
  const tones = {
    neutral: 'bg-elevated text-muted border-line',
    brand: 'bg-peach/70 text-brand border-transparent dark:bg-elevated dark:text-brand',
    success: 'bg-[#E5EEDC] text-[#48603A] border-transparent dark:bg-[#2F3B29] dark:text-[#C4D9B4]',
    warning: 'bg-[#F7E7CC] text-[#7A5A24] border-transparent dark:bg-[#3B3221] dark:text-[#E7C98C]',
    danger: 'bg-[#F5DBD6] text-[#864036] border-transparent dark:bg-[#3D2825] dark:text-[#EEB8AD]',
    sage: 'bg-[#E3EBD8] text-[#52643F] border-transparent dark:bg-[#2C3526] dark:text-[#BDD0AC]',
  } as const;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.72rem] font-semibold leading-none',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Dot({ className }: { className?: string }) {
  return <span className={cn('inline-block h-1.5 w-1.5 rounded-full', className)} />;
}

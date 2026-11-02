import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@/utils/helpers';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: ReactNode;
}

export function Tabs({
  items,
  value,
  onChange,
  className,
  variant = 'underline',
  ariaLabel,
}: {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
  variant?: 'underline' | 'pills';
  ariaLabel?: string;
}) {
  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? -1 : 1;
    const next = (index + direction + items.length) % items.length;
    onChange(items[next].id);
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'no-scrollbar flex gap-1 overflow-x-auto',
        variant === 'underline' ? 'border-b border-line' : 'rounded-2xl bg-elevated p-1.5',
        className,
      )}
    >
      {items.map((item, index) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-semibold transition',
              variant === 'underline'
                ? [
                    'relative -mb-px rounded-t-xl border-b-2',
                    active
                      ? 'border-caramel text-brand'
                      : 'border-transparent text-muted hover:text-ink',
                  ]
                : [
                    'rounded-xl',
                    active ? 'bg-surface text-ink shadow-soft' : 'text-muted hover:text-ink',
                  ],
            )}
          >
            {item.icon}
            {item.label}
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[0.68rem]',
                  active ? 'bg-peach text-brand dark:bg-elevated' : 'bg-line/60 text-muted',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

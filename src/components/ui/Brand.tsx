import { cn } from '@/utils/helpers';

/** Brand mark: a warm cooking pot with steam forming a heart. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('h-10 w-10', className)} role="img" aria-label="شعار فزعة أخوك">
      <defs>
        <linearGradient id="fazat-pot" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C69A6D" />
          <stop offset="1" stopColor="#8A5A3A" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="52" height="52" rx="18" fill="#F5D7C5" />
      <path
        d="M24 15c0-4.2 3.2-6.5 5.6-6.5 2 0 3.4 1 4.4 3.1 1-2.1 2.5-3.1 4.4-3.1 2.4 0 5.6 2.3 5.6 6.5 0 4.8-5.8 8.6-10 12.4-4.2-3.8-10-7.6-10-12.4Z"
        fill="#B3413A"
        opacity="0.9"
      />
      <path d="M17 29h30v3H17z" fill="#70452E" />
      <path d="M20 32h24l-3.4 17.2c-.4 2-2.1 3.4-4.1 3.4H27.5c-2 0-3.7-1.4-4.1-3.4L20 32Z" fill="url(#fazat-pot)" />
      <path d="M17.5 34h-3.4a2 2 0 0 0 0 4h3.6M46.5 34h3.4a2 2 0 0 1 0 4h-3.6" fill="none" stroke="#70452E" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M27 39c0 3 2.3 4.6 4 4.6 1.5 0 2.5-.7 3.2-2.2.7 1.5 1.7 2.2 3.2 2.2 1.7 0 4-1.6 4-4.6" fill="none" stroke="#FFF8EF" strokeWidth="2" strokeLinecap="round" opacity=".9" />
    </svg>
  );
}

export function BrandLockup({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <BrandMark className={compact ? 'h-9 w-9' : 'h-10 w-10'} />
      <span className="flex flex-col leading-tight">
        <span className="font-display text-lg font-extrabold tracking-tight">فزعة أخوك</span>
        {!compact && <span className="text-[0.68rem] font-medium text-muted">مساعد الطبخ العائلي</span>}
      </span>
    </span>
  );
}

import { useEffect, useState, type ReactNode } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { cn } from '@/utils/helpers';

export function ImageWithFallback({
  src,
  alt,
  className,
  imgClassName,
  eager,
  fallbackLabel,
}: {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);

  // A new image should always get a fresh chance to load: without this, a
  // previously broken path kept showing the fallback even after the user picked
  // a valid cover/photo in the same component.
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showFallback = !src || failed;

  return (
    <div className={cn('relative overflow-hidden bg-peach/60 dark:bg-elevated', className)} data-image-fallback={showFallback || undefined}>
      {showFallback ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[linear-gradient(135deg,#EFD9C6,#F7EADF_45%,#E3E9DA)] px-2 text-[#8B6A50] dark:bg-[linear-gradient(135deg,#3A3027,#2B2520_60%,#33392D)] dark:text-[#C8B39E]">
          <UtensilsCrossed className="h-8 w-8 opacity-70" aria-hidden />
          <span className="line-clamp-2 max-w-[90%] text-center text-xs font-semibold opacity-90">{fallbackLabel ?? alt}</span>
          <span className="text-[0.65rem] font-medium opacity-70">الصورة غير متوفرة</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className={cn('h-full w-full object-cover', imgClassName)}
        />
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-surface/60 px-6 py-12 text-center',
        className,
      )}
    >
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-peach/60 text-brand dark:bg-elevated">
        {icon ?? <UtensilsCrossed className="h-7 w-7" />}
      </div>
      <h3 className="font-display text-lg font-bold">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-2xl', className)} aria-hidden />;
}

export function RecipeCardSkeleton() {
  return (
    <div className="surface-card overflow-hidden">
      <Skeleton className="h-44 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="page-container">
      <Skeleton className="mb-6 h-8 w-52" />
      <Skeleton className="mb-8 h-4 w-80" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <RecipeCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

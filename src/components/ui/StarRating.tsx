import { Star } from 'lucide-react';
import { cn } from '@/utils/helpers';

export function StarRating({
  value,
  onChange,
  size = 'md',
  readOnly,
  label = 'التقييم',
}: {
  value: number;
  onChange?: (value: number) => void;
  size?: 'sm' | 'md' | 'lg';
  readOnly?: boolean;
  label?: string;
}) {
  const sizes = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-7 w-7' };
  return (
    <div className="inline-flex items-center gap-0.5" role={readOnly ? 'img' : 'group'} aria-label={`${label}: ${value} من 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        if (readOnly) {
          return (
            <Star
              key={star}
              className={cn(sizes[size], filled ? 'fill-[#D9A441] text-[#D9A441]' : 'text-line')}
              aria-hidden
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            className="rounded-md p-0.5 transition hover:scale-110"
            aria-label={`${star} نجوم`}
            aria-pressed={filled}
          >
            <Star className={cn(sizes[size], filled ? 'fill-[#D9A441] text-[#D9A441]' : 'text-line')} />
          </button>
        );
      })}
    </div>
  );
}

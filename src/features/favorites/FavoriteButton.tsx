import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { toggleFavorite } from '@/services/repository';
import { toastError } from '@/store/feedbackStore';
import { cn } from '@/utils/helpers';

export function FavoriteButton({
  recipeId,
  className,
  size = 'md',
  withLabel,
}: {
  recipeId: string;
  className?: string;
  size?: 'sm' | 'md';
  withLabel?: boolean;
}) {
  const favorite = useLiveQuery(() => db.favorites.get(recipeId), [recipeId]);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const active = optimistic ?? Boolean(favorite);

  useEffect(() => {
    setOptimistic(null);
  }, [favorite]);

  const handleClick = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const next = !active;
    setOptimistic(next);
    try {
      await toggleFavorite(recipeId, next);
    } catch {
      setOptimistic(null);
      toastError('ما قدرنا نحفظ المفضلة', 'جرب مرة ثانية.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-full transition active:scale-90',
        size === 'md' ? 'h-10 w-10' : 'h-8 w-8',
        withLabel && 'w-auto px-3 text-sm font-semibold',
        active
          ? 'bg-[#B3413A] text-white shadow-[0_8px_18px_-10px_rgba(179,65,58,.8)]'
          : 'bg-white/90 text-[#70452E] hover:bg-white dark:bg-[#2b2520]/90 dark:text-[#F5EBDD] dark:hover:bg-[#3a332b]',
        className,
      )}
    >
      <Heart className={cn(size === 'md' ? 'h-5 w-5' : 'h-4 w-4', active && 'fill-current')} />
      {withLabel && <span>{active ? 'في المفضلة' : 'أضف للمفضلة'}</span>}
    </button>
  );
}

import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Clock3, Users } from 'lucide-react';
import type { Recipe } from '@/types';
import { CATEGORY_MAP, DIFFICULTY_LABELS } from '@/data/categories';
import { formatDurationShort } from '@/utils/arabic';
import { cn } from '@/utils/helpers';
import { ImageWithFallback } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';
import { StarRating } from '@/components/ui/StarRating';
import { FavoriteButton } from '@/features/favorites/FavoriteButton';

interface RecipeCardProps {
  recipe: Recipe;
  rating?: { average: number; count: number };
  priority?: boolean;
  className?: string;
  compact?: boolean;
}

export function RecipeCard({ recipe, rating, priority, className, compact }: RecipeCardProps) {
  const category = CATEGORY_MAP[recipe.category];
  const totalTime = recipe.prepMinutes + recipe.cookMinutes;

  if (compact) {
    return (
      <Link
        to={`/recipes/${recipe.id}`}
        className={cn(
          'group flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 transition hover:border-caramel',
          className,
        )}
      >
        <ImageWithFallback
          src={recipe.image}
          alt={recipe.title}
          className="h-16 w-16 shrink-0 rounded-xl"
          imgClassName="transition duration-500 group-hover:scale-105"
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold">{recipe.title}</h3>
          <p className="mt-0.5 flex items-center gap-2 text-[0.72rem] text-muted">
            <Clock3 className="h-3.5 w-3.5" /> {formatDurationShort(totalTime)}
            <span className="text-line">•</span>
            {DIFFICULTY_LABELS[recipe.difficulty]}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <article className={cn('group relative', className)}>
      <Link
        to={`/recipes/${recipe.id}`}
        className="surface-card hover-lift block overflow-hidden focus-visible:outline-offset-4"
      >
        <div className="relative">
          <ImageWithFallback
            src={recipe.image}
            alt={recipe.title}
            className="aspect-[4/3] w-full"
            imgClassName="transition duration-700 ease-out group-hover:scale-[1.045]"
            eager={priority}
            fallbackLabel={recipe.title}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#241a12]/45 via-transparent to-black/5" />
          <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-[#fff8ef]/92 px-2.5 py-1 text-[0.7rem] font-bold text-[#5b3a26] shadow-sm backdrop-blur">
              {category?.emoji} {category?.short}
            </span>
            {!recipe.isSample && (
              <span className="rounded-full bg-[#70452e]/90 px-2.5 py-1 text-[0.68rem] font-bold text-[#fff8ef] backdrop-blur">
                من العائلة
              </span>
            )}
          </div>
          <div className="absolute bottom-3 start-3 flex items-center gap-1.5 rounded-full bg-[#2a1d14]/55 px-2.5 py-1 text-[0.72rem] font-semibold text-white backdrop-blur-sm">
            <Clock3 className="h-3.5 w-3.5" />
            {formatDurationShort(totalTime)}
          </div>
        </div>

        <div className="p-4">
          <div className="mb-1.5 flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-display text-[1.05rem] font-bold transition group-hover:text-brand">
              {recipe.title}
            </h3>
            {rating && rating.count > 0 && (
              <span className="flex shrink-0 items-center gap-1 pt-0.5 text-[0.72rem] font-semibold text-muted">
                <StarRating value={rating.average} readOnly size="sm" />
                <span className="pt-0.5">({rating.count})</span>
              </span>
            )}
          </div>
          <p className="line-clamp-2 min-h-[2.7rem] text-[0.83rem] leading-relaxed text-muted">{recipe.description}</p>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
            <span className="flex items-center gap-1.5 text-[0.75rem] font-medium text-muted">
              <Users className="h-3.5 w-3.5" /> {recipe.servings} أفراد
            </span>
            <div className="flex items-center gap-1.5">
              {recipe.tags.includes('رمضان') && <Badge tone="warning">رمضان</Badge>}
              <Badge tone={recipe.difficulty === 'easy' ? 'success' : recipe.difficulty === 'medium' ? 'warning' : 'danger'}>
                {DIFFICULTY_LABELS[recipe.difficulty]}
              </Badge>
            </div>
          </div>
        </div>
      </Link>
      <div className="absolute end-3 top-3 z-10">
        <FavoriteButton recipeId={recipe.id} />
      </div>
    </article>
  );
}

export function MiniRecipeRow({ recipe }: { recipe: Recipe }) {
  return <RecipeCard recipe={recipe} compact />;
}

export function RecipeGrid({
  recipes,
  ratings,
  className,
  emptyState,
}: {
  recipes: Recipe[];
  ratings?: Map<string, { average: number; count: number }>;
  className?: string;
  emptyState?: ReactNode;
}) {
  if (!recipes.length && emptyState) return <>{emptyState}</>;
  return (
    <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', className)}>
      {recipes.map((recipe, index) => (
        <RecipeCard key={recipe.id} recipe={recipe} rating={ratings?.get(recipe.id)} priority={index < 4} />
      ))}
    </div>
  );
}

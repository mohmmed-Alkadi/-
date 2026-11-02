import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Heart, Plus, Search, SlidersHorizontal, UtensilsCrossed, X } from 'lucide-react';
import { useFavoriteIds, useRecipeRatings, useRecipes } from '@/hooks/useLibrary';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { CATEGORIES, DIFFICULTY_LABELS, TIME_FILTERS } from '@/data/categories';
import { filterRecipes } from '@/utils/search';
import { RecipeGrid } from '@/features/recipes/RecipeCard';
import { Button } from '@/components/ui/Button';
import { Select, TextInput } from '@/components/ui/Form';
import { EmptyState } from '@/components/ui/Feedback';
import { cn } from '@/utils/helpers';

const SORTS = [
  { value: 'featured', label: 'المختارة أولاً' },
  { value: 'rating', label: 'الأعلى تقييماً' },
  { value: 'newest', label: 'الأحدث' },
  { value: 'time', label: 'الأسرع' },
  { value: 'title', label: 'أبجدياً' },
];

export function RecipesPage() {
  useDocumentTitle('الوصفات');
  const [params, setParams] = useSearchParams();
  const recipes = useRecipes();
  const ratings = useRecipeRatings();
  const favorites = useFavoriteIds();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [showFilters, setShowFilters] = useState(false);

  const category = params.get('category') ?? 'all';
  const difficulty = params.get('difficulty') ?? 'all';
  const maxTime = Number(params.get('time') ?? 0);
  const sort = params.get('sort') ?? 'featured';
  const onlyFavorites = params.get('favorites') === '1';
  const occasion = params.get('occasion') ?? '';

  useEffect(() => {
    setQuery(params.get('q') ?? '');
  }, [params]);

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all' || value === '0') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const onSubmitSearch = (value: string) => {
    setQuery(value);
    update('q', value || null);
  };

  const results = useMemo(() => {
    let list = filterRecipes(recipes, {
      category,
      difficulty,
      maxTime: maxTime || undefined,
      query: params.get('q') ?? '',
      tags: occasion ? [occasion] : undefined,
      onlyFavorites,
      favorites,
    });
    if (sort === 'rating') {
      list = [...list].sort(
        (a, b) => (ratings.get(b.id)?.average ?? 0) - (ratings.get(a.id)?.average ?? 0),
      );
    } else if (sort === 'time') {
      list = [...list].sort((a, b) => a.prepMinutes + a.cookMinutes - (b.prepMinutes + b.cookMinutes));
    } else if (sort === 'title') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'ar'));
    } else if (sort === 'newest') {
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else {
      list = [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return list;
  }, [recipes, category, difficulty, maxTime, params, occasion, onlyFavorites, favorites, sort, ratings]);

  const activeFilters =
    (category !== 'all' ? 1 : 0) +
    (difficulty !== 'all' ? 1 : 0) +
    (maxTime ? 1 : 0) +
    (onlyFavorites ? 1 : 0) +
    (occasion ? 1 : 0);

  const clearAll = () => {
    setQuery('');
    setParams(new URLSearchParams(), { replace: true });
  };

  return (
    <div className="page-container">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-caramel">مطبخ العائلة</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold sm:text-4xl">كل الوصفات</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {recipes.length} وصفة بين يديك: أكلات شعبية، أطباق رئيسية، حلويات ومخبوزات. استخدم البحث والفلاتر ووصل
            للي تبيه بسرعة.
          </p>
        </div>
        <Link
          to="/recipes/new"
          className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-5 text-sm font-bold text-[#fff8ef] transition hover:bg-brand-strong dark:text-[#221a13]"
        >
          <Plus className="h-4 w-4" /> وصفة جديدة
        </Link>
      </div>

      <div className="mt-6 space-y-3">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmitSearch(query);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <TextInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث باسم الوصفة أو المكوّن…"
              className="ps-11"
              aria-label="البحث في الوصفات"
            />
            {query && (
              <button
                type="button"
                onClick={() => onSubmitSearch('')}
                className="absolute end-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-peach/60 dark:hover:bg-elevated"
                aria-label="مسح البحث"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button type="submit" icon={<Search className="h-4 w-4" />} className="hidden sm:inline-flex">
            بحث
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setShowFilters((value) => !value)}
            className="relative shrink-0"
            aria-expanded={showFilters}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">فلترة</span>
            {activeFilters > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[0.65rem] text-[#fff8ef] dark:text-[#221a13]">
                {activeFilters}
              </span>
            )}
          </Button>
        </form>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => update('category', null)}
            className="chip shrink-0"
            data-active={category === 'all'}
          >
            🍽️ الكل
          </button>
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => update('category', item.id)}
              className="chip shrink-0"
              data-active={category === item.id}
            >
              {item.emoji} {item.short}
            </button>
          ))}
          <button
            type="button"
            onClick={() => update('favorites', onlyFavorites ? null : '1')}
            className="chip shrink-0"
            data-active={onlyFavorites}
          >
            <Heart className={cn('h-4 w-4', onlyFavorites && 'fill-current')} /> المفضلة
          </button>
        </div>

        {showFilters && (
          <div className="grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1.5">
              <span className="text-xs font-bold text-muted">الصعوبة</span>
              <Select value={difficulty} onChange={(event) => update('difficulty', event.target.value)}>
                <option value="all">كل المستويات</option>
                {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-bold text-muted">الوقت</span>
              <Select value={String(maxTime)} onChange={(event) => update('time', event.target.value)}>
                {TIME_FILTERS.map((filter) => (
                  <option key={filter.value} value={filter.value}>
                    {filter.label}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-bold text-muted">المناسبة</span>
              <Select value={occasion} onChange={(event) => update('occasion', event.target.value)}>
                <option value="">كل المناسبات</option>
                {['رمضان', 'العيد', 'عزيمة', 'فطور', 'قهوة', 'حلى ضيوف', 'كل يوم'].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-bold text-muted">الترتيب</span>
              <Select value={sort} onChange={(event) => update('sort', event.target.value)}>
                {SORTS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </label>
            {activeFilters > 0 && (
              <div className="sm:col-span-2 lg:col-span-4">
                <Button size="sm" variant="ghost" onClick={clearAll} icon={<X className="h-4 w-4" />}>
                  إزالة كل الفلاتر
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        <p className="text-sm text-muted">
          <span className="font-bold text-ink">{results.length}</span> وصفة
          {params.get('q') ? ` لـ «${params.get('q')}»` : ''}
        </p>
        {activeFilters > 0 && (
          <button type="button" onClick={clearAll} className="text-xs font-bold text-brand">
            مسح الفلاتر ({activeFilters})
          </button>
        )}
      </div>

      <div className="mt-4">
        <h2 className="sr-only">نتائج الوصفات</h2>
        {results.length ? (
          <RecipeGrid recipes={results} ratings={ratings} />
        ) : (
          <EmptyState
            icon={<UtensilsCrossed className="h-7 w-7" />}
            title="ما فيه وصفات بهذه الفلاتر"
            description="جرّب كلمة بحث ثانية أو خفّف الفلاتر. تقدر أيضاً تضيف وصفة العائلة وتصير ضمن كتابكم."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="secondary" onClick={clearAll}>
                  إزالة الفلاتر
                </Button>
                <Link
                  to="/recipes/new"
                  className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-5 text-sm font-bold text-[#fff8ef] dark:text-[#221a13]"
                >
                  <Plus className="h-4 w-4" /> أضف وصفة
                </Link>
              </div>
            }
          />
        )}
      </div>

    </div>
  );
}

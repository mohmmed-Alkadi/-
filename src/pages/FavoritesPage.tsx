import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChefHat,
  Heart,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useFavoriteIds, useRecipeRatings, useRecipes } from '@/hooks/useLibrary';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { CATEGORIES } from '@/data/categories';
import { clearFavorites } from '@/services/repository';
import { confirmDialog, toastError, toastSuccess } from '@/store/feedbackStore';
import { searchRecipes } from '@/utils/search';
import { formatDurationShort } from '@/utils/arabic';
import { Button } from '@/components/ui/Button';
import { Select, TextInput } from '@/components/ui/Form';
import { EmptyState } from '@/components/ui/Feedback';
import { RecipeGrid } from '@/features/recipes/RecipeCard';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/helpers';

const SORTS = [
  { value: 'recent', label: 'آخر ما أضفت' },
  { value: 'rating', label: 'الأعلى تقييماً' },
  { value: 'time', label: 'الأسرع' },
  { value: 'title', label: 'أبجدياً' },
];

export function FavoritesPage() {
  useDocumentTitle('المفضلة');
  const navigate = useNavigate();
  const recipes = useRecipes();
  const favorites = useFavoriteIds();
  const ratings = useRecipeRatings();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('recent');
  const [clearing, setClearing] = useState(false);

  const favoriteRecipes = useMemo(
    () => recipes.filter((recipe) => favorites.has(recipe.id)),
    [recipes, favorites],
  );

  const availableCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const recipe of favoriteRecipes) {
      counts.set(recipe.category, (counts.get(recipe.category) ?? 0) + 1);
    }
    return CATEGORIES.filter((item) => counts.has(item.id)).map((item) => ({
      ...item,
      count: counts.get(item.id) ?? 0,
    }));
  }, [favoriteRecipes]);

  const results = useMemo(() => {
    let list = favoriteRecipes;
    if (category !== 'all') list = list.filter((recipe) => recipe.category === category);
    if (query.trim()) list = searchRecipes(list, query);
    switch (sort) {
      case 'rating':
        return [...list].sort(
          (a, b) => (ratings.get(b.id)?.average ?? 0) - (ratings.get(a.id)?.average ?? 0),
        );
      case 'time':
        return [...list].sort(
          (a, b) => a.prepMinutes + a.cookMinutes - (b.prepMinutes + b.cookMinutes),
        );
      case 'title':
        return [...list].sort((a, b) => a.title.localeCompare(b.title, 'ar'));
      default:
        return list;
    }
  }, [favoriteRecipes, category, query, sort, ratings]);

  const stats = useMemo(() => {
    const rated = favoriteRecipes
      .map((recipe) => ratings.get(recipe.id))
      .filter((rating): rating is { average: number; count: number } => Boolean(rating && rating.count > 0));
    const average = rated.length
      ? rated.reduce((total, rating) => total + rating.average, 0) / rated.length
      : 0;
    const quickest = favoriteRecipes.length
      ? Math.min(...favoriteRecipes.map((recipe) => recipe.prepMinutes + recipe.cookMinutes))
      : 0;
    return { average, quickest, family: favoriteRecipes.filter((recipe) => !recipe.isSample).length };
  }, [favoriteRecipes, ratings]);

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setSort('recent');
  };

  const pickRandom = () => {
    const pool = results.length ? results : favoriteRecipes;
    if (!pool.length) return;
    const recipe = pool[Math.floor(Math.random() * pool.length)];
    navigate(`/recipes/${recipe.id}`);
  };

  const handleClear = async () => {
    const ok = await confirmDialog({
      title: 'مسح كل المفضلة؟',
      description: `بنشيل ${favoriteRecipes.length} وصفة من قائمة المفضلة. الوصفات نفسها ما تنحذف، وتقدر ترجع تضيفها أي وقت.`,
      confirmLabel: 'امسح المفضلة',
      tone: 'danger',
    });
    if (!ok) return;
    setClearing(true);
    try {
      await clearFavorites();
      toastSuccess('انمسحت المفضلة', 'وصفاتك كلها موجودة، بس القائمة صارت فاضية.');
    } catch {
      toastError('تعذّر مسح المفضلة');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="page-container">
      <div className="rounded-[2rem] border border-line bg-[linear-gradient(135deg,#F7DDD9,#FFF8EF_55%,#F8EACB)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#3a2622,#191714_55%,#2f271b)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge tone="danger" className="gap-1.5">
              <Heart className="h-3.5 w-3.5 fill-current" /> المفضلة
            </Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">وصفاتك اللي تحبها</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              كل وصفة ضغطت على قلبها محفوظة هنا. رتّبها، ابحث فيها، وابدأ الطبخ بضغطة — كل شي على جهازك.
            </p>
          </div>
          {favoriteRecipes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={pickRandom}
                icon={<Shuffle className="h-4 w-4" />}
              >
                اختار لنا وحدة
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={clearing}
                onClick={() => void handleClear()}
                icon={<Trash2 className="h-4 w-4" />}
                className="text-danger"
              >
                مسح الكل
              </Button>
            </div>
          )}
        </div>

        {favoriteRecipes.length > 0 && (
          <dl className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-line/70 bg-surface/75 px-3.5 py-2.5">
              <dt className="text-[0.7rem] text-muted">في المفضلة</dt>
              <dd className="text-xl font-extrabold">{favoriteRecipes.length}</dd>
            </div>
            <div className="rounded-2xl border border-line/70 bg-surface/75 px-3.5 py-2.5">
              <dt className="text-[0.7rem] text-muted">من العائلة</dt>
              <dd className="text-xl font-extrabold">{stats.family}</dd>
            </div>
            <div className="rounded-2xl border border-line/70 bg-surface/75 px-3.5 py-2.5">
              <dt className="text-[0.7rem] text-muted">متوسط التقييم</dt>
              <dd className="text-xl font-extrabold">
                {stats.average ? `${stats.average.toFixed(1)} / ٥` : '—'}
              </dd>
            </div>
            <div className="rounded-2xl border border-line/70 bg-surface/75 px-3.5 py-2.5">
              <dt className="text-[0.7rem] text-muted">أسرع وصفة</dt>
              <dd className="text-xl font-extrabold">
                {stats.quickest ? formatDurationShort(stats.quickest) : '—'}
              </dd>
            </div>
          </dl>
        )}
      </div>

      {favoriteRecipes.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<Heart className="h-7 w-7" />}
            title="ما فيه وصفات في المفضلة بعد"
            description="افتح أي وصفة واضغط على القلب في أعلى البطاقة. بنخليها هنا عشان ترجع لها بسرعة وقت ما تجوع."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  to="/recipes"
                  className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-5 text-sm font-bold text-[#fff8ef] dark:text-[#221a13]"
                >
                  <UtensilsCrossed className="h-4 w-4" /> تصفّح الوصفات
                </Link>
                <Link
                  to="/cookbook"
                  className="inline-flex h-11 items-center gap-2 rounded-2xl border border-line bg-surface px-5 text-sm font-bold text-ink transition hover:border-caramel"
                >
                  <Sparkles className="h-4 w-4" /> كتاب العائلة
                </Link>
              </div>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                <TextInput
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="ابحث في المفضلة…"
                  className="ps-11"
                  aria-label="البحث في المفضلة"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute end-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-peach/60 dark:hover:bg-elevated"
                    aria-label="مسح البحث"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                aria-label="ترتيب المفضلة"
                className="sm:w-48"
              >
                {SORTS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategory('all')}
                className={cn('chip shrink-0', category === 'all' && '!border-brand !bg-brand !text-[#fff8ef]')}
                data-active={category === 'all'}
              >
                كل الأنواع ({favoriteRecipes.length})
              </button>
              {availableCategories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className="chip shrink-0"
                  data-active={category === item.id}
                >
                  {item.emoji} {item.short} ({item.count})
                </button>
              ))}
            </div>

            {(query || category !== 'all' || sort !== 'recent') && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted">
                  <span className="font-bold text-ink">{results.length}</span> نتيجة من {favoriteRecipes.length}
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 font-bold text-brand"
                >
                  <X className="h-3.5 w-3.5" /> مسح الفلاتر
                </button>
              </div>
            )}
          </div>

          <div className="mt-4">
            {results.length ? (
              <RecipeGrid recipes={results} ratings={ratings} />
            ) : (
              <EmptyState
                icon={<Search className="h-7 w-7" />}
                title="ما فيه نتيجة بهذا البحث"
                description="جرّب كلمة ثانية أو اختار نوع مختلف. وصفاتك المفضلة كلها ما زالت محفوظة."
                action={
                  <Button variant="secondary" onClick={resetFilters}>
                    عرض كل المفضلة
                  </Button>
                }
              />
            )}
          </div>

          {results.length > 0 && (
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-elevated/40 p-4">
              <p className="flex items-center gap-2 text-sm text-muted">
                <ChefHat className="h-4 w-4 text-caramel" />
                ما لقيت قرار؟ خلّنا نختار لك وصفة عشوائية من المفضلة.
              </p>
              <Button size="sm" variant="soft" onClick={pickRandom} icon={<Shuffle className="h-4 w-4" />}>
                فزعة عشوائية
              </Button>
            </div>
          )}
        </>
      )}

      {favoriteRecipes.length > 0 && (
        <p className="mt-5 text-center text-[0.7rem] leading-relaxed text-muted">
          المفضلة محفوظة على جهازك فقط. إذا بدلت المتصفح أو الجهاز، استخدم النسخة الاحتياطية من{' '}
          <Link to="/settings" className="font-bold text-brand">
            الإعدادات
          </Link>
          .
        </p>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
        <Link
          to="/recipes?favorites=1"
          className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 font-bold text-brand"
        >
          <Heart className="h-3.5 w-3.5" /> المفضلة داخل الوصفات
        </Link>
        <Link
          to="/search"
          className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 font-bold text-brand"
        >
          <Search className="h-3.5 w-3.5" /> البحث الشامل
        </Link>
      </div>
    </div>
  );
}

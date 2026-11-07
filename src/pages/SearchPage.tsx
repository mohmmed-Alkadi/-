import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  ChefHat,
  LifeBuoy,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useRecipes } from '@/hooks/useLibrary';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { POPULAR_SEARCHES } from '@/data/recipes';
import { sosGuides } from '@/data/sos';
import { substitutions } from '@/data/substitutions';
import { CATEGORY_MAP, CATEGORIES, TIME_FILTERS } from '@/data/categories';
import { globalSearch } from '@/utils/search';
import { Button } from '@/components/ui/Button';
import { Select, TextInput } from '@/components/ui/Form';
import { EmptyState, ImageWithFallback } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { formatDurationShort } from '@/utils/arabic';
import { cn } from '@/utils/helpers';
import type { SearchResult } from '@/types';

const TYPE_META: Record<
  SearchResult['type'],
  { label: string; icon: typeof BookOpen; tint: string; hrefLabel: string }
> = {
  recipe: {
    label: 'وصفة',
    icon: BookOpen,
    tint: 'bg-[#F6E4D4] text-[#7A4A2B] dark:bg-[#3B2D23] dark:text-[#E8C3A6]',
    hrefLabel: 'افتح الوصفة',
  },
  sos: {
    label: 'فزعة مطبخ',
    icon: LifeBuoy,
    tint: 'bg-[#E5EEDC] text-[#48603A] dark:bg-[#2F3B29] dark:text-[#C4D9B4]',
    hrefLabel: 'افتح الحل',
  },
  substitution: {
    label: 'بديل مكوّن',
    icon: ArrowLeftRight,
    tint: 'bg-[#F8EACB] text-[#7C5C1E] dark:bg-[#3B3221] dark:text-[#E7C98C]',
    hrefLabel: 'شوف البدائل',
  },
};

const TYPE_TABS = [
  { id: 'all', label: 'كل النتائج' },
  { id: 'recipe', label: 'الوصفات' },
  { id: 'sos', label: 'فزعة المطبخ' },
  { id: 'substitution', label: 'البدائل' },
];

export function SearchPage() {
  useDocumentTitle('البحث الشامل');
  const [params, setParams] = useSearchParams();
  const recipes = useRecipes();
  const urlQuery = params.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);
  const debouncedQuery = useDebouncedValue(query, 220);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  const activeType = params.get('type') ?? 'all';
  const category = params.get('category') ?? 'all';
  const maxTime = Number(params.get('time') ?? 0);

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all' || value === '0') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const submitSearch = (value: string) => {
    setQuery(value);
    const next = new URLSearchParams(params);
    if (value.trim()) next.set('q', value.trim());
    else next.delete('q');
    setParams(next, { replace: true });
  };

  const allResults = useMemo(
    () => globalSearch(debouncedQuery, recipes, sosGuides, substitutions, 80),
    [debouncedQuery, recipes],
  );

  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes]);

  const baseResults = useMemo(
    () =>
      allResults.filter((result) => {
        if (result.type !== 'recipe') return true;
        const recipe = recipeMap.get(result.id);
        if (!recipe) return true;
        if (category !== 'all' && recipe.category !== category) return false;
        if (maxTime && recipe.prepMinutes + recipe.cookMinutes > maxTime) return false;
        return true;
      }),
    [allResults, recipeMap, category, maxTime],
  );

  const counts = useMemo(() => {
    const initial = { all: baseResults.length, recipe: 0, sos: 0, substitution: 0 };
    for (const result of baseResults) initial[result.type] += 1;
    return initial;
  }, [baseResults]);

  const results = useMemo(
    () => (activeType === 'all' ? baseResults : baseResults.filter((result) => result.type === activeType)),
    [baseResults, activeType],
  );

  const hasFilters = category !== 'all' || maxTime > 0;
  const ready = debouncedQuery.trim().length >= 2;

  const clearFilters = () => {
    const next = new URLSearchParams(params);
    next.delete('category');
    next.delete('time');
    setParams(next, { replace: true });
  };

  const clearAll = () => {
    setQuery('');
    setParams(new URLSearchParams(), { replace: true });
  };

  return (
    <div className="page-container">
      <div className="rounded-[2rem] border border-line bg-[linear-gradient(135deg,#EEE5CF,#FFF8EF_55%,#F6E4D4)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#34301f,#191714_55%,#33261f)]">
        <Badge tone="warning" className="gap-1.5">
          <Search className="h-3.5 w-3.5" /> البحث الشامل
        </Badge>
        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">دوّر في كل المطبخ</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          وصفات، حلول فزعة المطبخ، وبدائل المكوّنات — كلها في بحث واحد. اكتب اسم طبق، مكوّن، أو مشكلة صارت لك.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            submitSearch(query);
          }}
          className="mt-5 flex gap-2"
          role="search"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <TextInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="مثلاً: كبسة، كيك هبط، بديل البيض…"
              className="ps-11"
              aria-label="البحث الشامل"
              autoFocus={!urlQuery}
            />
            {query && (
              <button
                type="button"
                onClick={() => submitSearch('')}
                className="absolute end-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-peach/60 dark:hover:bg-elevated"
                aria-label="مسح البحث"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button type="submit" icon={<Search className="h-4 w-4" />}>
            دوّر
          </Button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[0.7rem] font-bold text-muted">الأكثر بحثاً:</span>
          {POPULAR_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => submitSearch(term)}
              className="rounded-full border border-line bg-surface/80 px-2.5 py-1 text-[0.7rem] font-semibold text-ink transition hover:border-caramel hover:text-brand"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {!ready ? (
        <div className="mt-7 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
          <div className="surface-card p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold">
              <Sparkles className="h-5 w-5 text-caramel" /> وش تقدر تبحث عنه؟
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-line bg-elevated/40 p-3.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#F6E4D4] text-[#7A4A2B] dark:bg-[#3B2D23] dark:text-[#E8C3A6]">
                  <UtensilsCrossed className="h-4 w-4" />
                </span>
                <p className="mt-2 text-sm font-bold">اسم طبق أو مكوّن</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">«كبسة»، «دجاج»، «شوكولاتة»…</p>
              </div>
              <div className="rounded-2xl border border-line bg-elevated/40 p-3.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E5EEDC] text-[#48603A] dark:bg-[#2F3B29] dark:text-[#C4D9B4]">
                  <LifeBuoy className="h-4 w-4" />
                </span>
                <p className="mt-2 text-sm font-bold">مشكلة في المطبخ</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">«هبط»، «انفصل»، «زاد الملح»…</p>
              </div>
              <div className="rounded-2xl border border-line bg-elevated/40 p-3.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#F8EACB] text-[#7C5C1E] dark:bg-[#3B3221] dark:text-[#E7C98C]">
                  <ArrowLeftRight className="h-4 w-4" />
                </span>
                <p className="mt-2 text-sm font-bold">بديل مكوّن</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">«بدون بيض»، «بدل الزبدة»…</p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              البحث يقبل الأخطاء الشائعة في الهمزات والتاء المربوطة، فتقدر تكتب براحتك.
            </p>
          </div>

          <div className="surface-card p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold">
              <ChefHat className="h-5 w-5 text-caramel" /> اختصارات سريعة
            </h2>
            <div className="mt-3 space-y-2">
              <Link
                to="/recipes"
                className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-elevated/40 px-3.5 py-2.5 text-sm font-semibold transition hover:border-caramel"
              >
                <span className="flex items-center gap-2">
                  <UtensilsCrossed className="h-4 w-4 text-caramel" /> تصفّح كل الوصفات
                </span>
                <ArrowLeft className="h-4 w-4 text-muted" />
              </Link>
              <Link
                to="/kitchen-sos"
                className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-elevated/40 px-3.5 py-2.5 text-sm font-semibold transition hover:border-caramel"
              >
                <span className="flex items-center gap-2">
                  <LifeBuoy className="h-4 w-4 text-caramel" /> فزعة المطبخ
                </span>
                <ArrowLeft className="h-4 w-4 text-muted" />
              </Link>
              <Link
                to="/calculator?tab=substitutions"
                className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-elevated/40 px-3.5 py-2.5 text-sm font-semibold transition hover:border-caramel"
              >
                <span className="flex items-center gap-2">
                  <ArrowLeftRight className="h-4 w-4 text-caramel" /> بدائل المكوّنات
                </span>
                <ArrowLeft className="h-4 w-4 text-muted" />
              </Link>
            </div>
            <p className="mt-4 rounded-xl bg-peach/40 px-3 py-2 text-[0.7rem] leading-relaxed text-muted dark:bg-elevated">
              نصيحة: اضغط <kbd className="rounded border border-line bg-surface px-1 font-sans">Ctrl</kbd> +{' '}
              <kbd className="rounded border border-line bg-surface px-1 font-sans">K</kbd> من أي صفحة لفتح البحث السريع.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-col gap-3">
            <Tabs
              items={TYPE_TABS.map((tab) => ({
                ...tab,
                count: counts[tab.id as keyof typeof counts],
              }))}
              value={activeType}
              onChange={(value) => update('type', value)}
              variant="pills"
              ariaLabel="تصفية نوع النتائج"
            />

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-muted">نوع الوصفة:</span>
              <button
                type="button"
                onClick={() => update('category', null)}
                className={cn('chip min-h-9 px-3 py-1 text-xs', category === 'all' && '!border-brand !bg-brand !text-[#fff8ef]')}
                data-active={category === 'all'}
              >
                الكل
              </button>
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => update('category', item.id)}
                  className="chip min-h-9 px-3 py-1 text-xs"
                  data-active={category === item.id}
                >
                  {item.emoji} {item.short}
                </button>
              ))}
              <Select
                value={String(maxTime)}
                onChange={(event) => update('time', event.target.value)}
                aria-label="الوقت الأقصى للوصفة"
                className="ms-auto h-9 min-h-9 w-40 py-1 text-xs"
              >
                {TIME_FILTERS.map((filter) => (
                  <option key={filter.value} value={filter.value}>
                    {filter.label}
                  </option>
                ))}
              </Select>
              {(hasFilters || activeType !== 'all') && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    clearFilters();
                    update('type', null);
                  }}
                  icon={<X className="h-3.5 w-3.5" />}
                  className="h-9 text-xs"
                >
                  مسح الفلاتر
                </Button>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <p className="text-sm text-muted">
              <span className="font-bold text-ink">{results.length}</span> نتيجة لـ «{debouncedQuery.trim()}»
              {query !== debouncedQuery && <span className="ms-1 text-[0.7rem]">(جاري التحديث…)</span>}
            </p>
            {(query || params.size > 0) && (
              <button type="button" onClick={clearAll} className="text-xs font-bold text-brand">
                بحث جديد
              </button>
            )}
          </div>

          {results.length > 0 ? (
            <ul className="mt-4 grid gap-2.5 lg:grid-cols-2">
              {results.map((result) => {
                const meta = TYPE_META[result.type];
                const recipe = result.type === 'recipe' ? recipeMap.get(result.id) : undefined;
                const Icon = meta.icon;
                return (
                  <li key={`${result.type}-${result.id}`}>
                    <Link
                      to={result.href}
                      className="group flex h-full gap-3 rounded-2xl border border-line bg-surface p-3.5 text-start shadow-soft transition hover:-translate-y-0.5 hover:border-caramel"
                    >
                      <span className={cn('grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-2xl', meta.tint)}>
                        {recipe?.image ? (
                          <ImageWithFallback
                            src={recipe.image}
                            alt={recipe.title}
                            className="h-11 w-11"
                            fallbackLabel=""
                          />
                        ) : (
                          <Icon className="h-5 w-5" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[0.62rem] font-bold uppercase tracking-wide text-muted">
                            {meta.label}
                          </span>
                          {recipe && (
                            <>
                              <span className="text-[0.62rem] text-line">•</span>
                              <span className="text-[0.62rem] font-semibold text-muted">
                                {CATEGORY_MAP[recipe.category]?.emoji} {CATEGORY_MAP[recipe.category]?.short}
                              </span>
                              <span className="text-[0.62rem] text-line">•</span>
                              <span className="text-[0.62rem] font-semibold text-muted">
                                {formatDurationShort(recipe.prepMinutes + recipe.cookMinutes)}
                              </span>
                            </>
                          )}
                        </span>
                        <span className="mt-0.5 line-clamp-1 block font-display text-base font-bold transition group-hover:text-brand">
                          {result.title}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">
                          {result.subtitle}
                        </span>
                        <span className="mt-2 inline-flex items-center gap-1 text-[0.7rem] font-bold text-brand">
                          {meta.hrefLabel} <ArrowLeft className="h-3 w-3" />
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={<Search className="h-7 w-7" />}
                title="ما لقينا نتيجة مطابقة"
                description={
                  hasFilters
                    ? 'جرّب تمسح فلتر النوع أو الوقت، أو ابحث بكلمة أقصر. بعض المشاكل المطبخية مكتوبة بصيغة مختلفة.'
                    : 'جرّب كلمة أقصر أو اسم مكوّن بدل اسم الطبق. تقدر أيضاً تتصفح الوصفات أو فزعة المطبخ مباشرة.'
                }
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    {hasFilters && (
                      <Button variant="secondary" onClick={clearFilters}>
                        مسح فلاتر الوصفات
                      </Button>
                    )}
                    <Link
                      to="/recipes"
                      className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-5 text-sm font-bold text-[#fff8ef] dark:text-[#221a13]"
                    >
                      <UtensilsCrossed className="h-4 w-4" /> تصفّح الوصفات
                    </Link>
                  </div>
                }
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

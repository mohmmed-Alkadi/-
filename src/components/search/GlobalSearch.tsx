import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, CornerDownLeft, LifeBuoy, Search, UtensilsCrossed, X } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { ImageWithFallback } from '@/components/ui/Feedback';
import { useUiStore } from '@/store/uiStore';
import { useRecipes } from '@/hooks/useLibrary';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { globalSearch } from '@/utils/search';
import { sosGuides } from '@/data/sos';
import { substitutions } from '@/data/substitutions';
import { POPULAR_SEARCHES } from '@/data/recipes';
import { cn } from '@/utils/helpers';
import type { SearchResult } from '@/types';

const TYPE_META = {
  recipe: { label: 'وصفة', icon: UtensilsCrossed, tint: 'bg-peach/70 text-brand dark:bg-[#3a332b]' },
  sos: { label: 'حل مطبخي', icon: LifeBuoy, tint: 'bg-[#E5EEDC] text-[#48603A] dark:bg-[#2F3B29] dark:text-[#C4D9B4]' },
  substitution: {
    label: 'بديل مكوّن',
    icon: ArrowLeftRight,
    tint: 'bg-[#F7E7CC] text-[#7A5A24] dark:bg-[#3B3221] dark:text-[#E7C98C]',
  },
} as const;

export function GlobalSearch() {
  const open = useUiStore((state) => state.searchOpen);
  const setOpen = useUiStore((state) => state.setSearchOpen);
  const recipes = useRecipes();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 180);

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const results = useMemo(
    () => globalSearch(debouncedQuery, recipes, sosGuides, substitutions),
    [debouncedQuery, recipes],
  );
  const grouped = useMemo(() => {
    const groups: Record<SearchResult['type'], SearchResult[]> = { recipe: [], sos: [], substitution: [] };
    for (const result of results) groups[result.type].push(result);
    return groups;
  }, [results]);

  const go = (href: string) => {
    setOpen(false);
    navigate(href);
  };

  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      title="ابحث في فزعة أخوك"
      description="وصفات، حلول مشاكل المطبخ، وبدائل المكونات."
      size="lg"
      initialFocusRef={inputRef}
    >
      <div className="relative">
        <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) go(results[0].href);
          }}
          placeholder="مثلاً: كيك هبط، بديل الزبدة، كبسة…"
          className="field-base ps-11 pe-11"
          aria-label="نص البحث"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute end-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-peach/60 dark:hover:bg-elevated"
            aria-label="مسح البحث"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      {query !== debouncedQuery && query.trim().length >= 2 && (
        <p className="mt-2 text-xs text-muted" aria-live="polite">
          يبحث…
        </p>
      )}

      {query.trim().length < 2 ? (
        <div className="mt-5">
          <p className="mb-2 text-xs font-bold text-muted">بحث سريع</p>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_SEARCHES.map((term) => (
              <button key={term} type="button" className="chip min-h-9 px-3 py-1.5 text-xs" onClick={() => setQuery(term)}>
                {term}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/recipes');
              }}
              className="rounded-2xl border border-line bg-elevated/60 p-3 text-start transition hover:border-caramel"
            >
              <UtensilsCrossed className="mb-2 h-5 w-5 text-brand" />
              <p className="text-sm font-bold">كل الوصفات</p>
              <p className="mt-0.5 text-xs text-muted">تصفّح حسب النوع والوقت</p>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/kitchen-sos');
              }}
              className="rounded-2xl border border-line bg-elevated/60 p-3 text-start transition hover:border-caramel"
            >
              <LifeBuoy className="mb-2 h-5 w-5 text-[#48603A]" />
              <p className="text-sm font-bold">فزعة المطبخ</p>
              <p className="mt-0.5 text-xs text-muted">حلول سريعة للمشاكل الشائعة</p>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/calculator?tab=substitutions');
              }}
              className="rounded-2xl border border-line bg-elevated/60 p-3 text-start transition hover:border-caramel"
            >
              <ArrowLeftRight className="mb-2 h-5 w-5 text-[#7A5A24]" />
              <p className="text-sm font-bold">بدائل المكونات</p>
              <p className="mt-0.5 text-xs text-muted">إذا ناقصك شي في المطبخ</p>
            </button>
          </div>
        </div>
      ) : results.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line px-5 py-10 text-center">
          <p className="font-bold">ما لقينا نتائج لـ «{query}»</p>
          <p className="mt-1 text-sm text-muted">جرّب كلمة أقصر، أو ابحث باسم مكوّن مثل «دقيق» أو «دجاج».</p>
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          {(Object.keys(grouped) as Array<SearchResult['type']>).map((type) => {
            const items = grouped[type];
            if (!items.length) return null;
            const meta = TYPE_META[type];
            return (
              <section key={type}>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-muted">
                  <meta.icon className="h-3.5 w-3.5" /> {meta.label} ({items.length})
                </h3>
                <div className="space-y-1">
                  {items.map((result) => (
                    <button
                      key={`${result.type}-${result.id}`}
                      type="button"
                      onClick={() => go(result.href)}
                      className="group flex w-full items-center gap-3 rounded-xl p-2 text-start transition hover:bg-peach/40 dark:hover:bg-elevated"
                    >
                      <span className={cn('grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl', meta.tint)}>
                        {result.type === 'recipe' && result.image ? (
                          <ImageWithFallback
                            src={result.image}
                            alt={result.title}
                            className="h-10 w-10"
                            fallbackLabel=""
                          />
                        ) : (
                          <meta.icon className="h-4 w-4" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{result.title}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted">{result.subtitle}</span>
                      </span>
                      <CornerDownLeft className="h-4 w-4 shrink-0 text-line transition group-hover:text-brand" />
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}

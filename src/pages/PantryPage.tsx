import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChefHat, Plus, Refrigerator, Search, ShoppingBasket, Sparkles, Trash2, X } from 'lucide-react';
import { useRecipes, useShoppingLists } from '@/hooks/useLibrary';
import { useSettingsStore } from '@/store/settingsStore';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { COMMON_PANTRY_ITEMS, categorizeIngredient, suggestPantryItems } from '@/utils/ingredients';
import { matchPantry } from '@/utils/search';
import { addItemsToShoppingList, createShoppingList } from '@/services/repository';
import { toastError, toastSuccess, toastWarning } from '@/store/feedbackStore';
import { Button } from '@/components/ui/Button';
import { TextInput } from '@/components/ui/Form';
import { EmptyState, ImageWithFallback } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';
import { ProgressRing } from '@/components/ui/Stepper';
import { formatAmountWithUnit } from '@/utils/arabic';
import { uid } from '@/utils/helpers';
import type { PantryMatch } from '@/types';

export function PantryPage() {
  useDocumentTitle('مطبخي');
  const recipes = useRecipes();
  const pantry = useSettingsStore((state) => state.pantry);
  const addPantryItem = useSettingsStore((state) => state.addPantryItem);
  const removePantryItem = useSettingsStore((state) => state.removePantryItem);
  const setPantry = useSettingsStore((state) => state.setPantry);
  const shoppingLists = useShoppingLists();

  const [input, setInput] = useState('');
  const [readyOnly, setReadyOnly] = useState(false);
  const [filter, setFilter] = useState('');
  const [addingId, setAddingId] = useState<string | null>(null);

  const suggestions = useMemo(() => suggestPantryItems(input).filter((item) => !pantry.includes(item)), [input, pantry]);
  const matches = useMemo(() => {
    if (!pantry.length) return [];
    let result = matchPantry(recipes, pantry);
    if (readyOnly) result = result.filter((match) => match.coverage >= 1);
    if (filter.trim()) {
      const q = filter.trim();
      result = result.filter((match) => match.recipe.title.includes(q) || match.recipe.ingredients.some((ing) => ing.name.includes(q)));
    }
    return result;
  }, [recipes, pantry, readyOnly, filter]);

  const addItems = (raw: string) => {
    const items = raw
      .split(/[،,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (!items.length) return;
    items.forEach((item) => addPantryItem(item));
    setInput('');
  };

  const fillBasics = () => {
    COMMON_PANTRY_ITEMS.slice(0, 12).forEach((item) => addPantryItem(item));
    toastSuccess('أضفنا أساسيات المطبخ', 'عدّل القائمة بحرية — كل شي ينحفظ على جهازك.');
  };

  const addMissingToShopping = async (match: PantryMatch) => {
    if (!match.missing.length) return;
    setAddingId(match.recipe.id);
    try {
      const listName = 'نواقص مطبخي';
      let list = shoppingLists?.find((entry) => entry.name === listName);
      if (!list) {
        const id = await createShoppingList(listName);
        list = { id, name: listName, items: [], createdAt: '', updatedAt: '' };
      }
      const items = match.missing.map((name) => {
        const ingredient = match.recipe.ingredients.find((entry) => entry.name === name);
        return {
          id: uid('shop'),
          name,
          amount: ingredient?.amount,
          unit: ingredient?.unit,
          category: categorizeIngredient(name),
          checked: false,
          sourceRecipeId: match.recipe.id,
        };
      });
      await addItemsToShoppingList(list.id, items);
      toastSuccess('أضفنا الناقص للسلة', `${items.length} عنصر في قائمة «${listName}».`);
    } catch {
      toastError('تعذّرت إضافة الناقص');
    } finally {
      setAddingId(null);
    }
  };

  const readyCount = useMemo(() => (pantry.length ? matchPantry(recipes, pantry).filter((match) => match.coverage >= 1).length : 0), [recipes, pantry]);

  return (
    <div className="page-container">
      <div className="rounded-[2rem] border border-line bg-[linear-gradient(135deg,#F6E4D4,#FFF8EF_55%,#E3EBD8)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#33261d,#191714_55%,#23271f)]">
        <Badge tone="brand" className="gap-1.5">
          <Refrigerator className="h-3.5 w-3.5" /> مطبخي
        </Badge>
        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">وش عندك في البيت؟</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          اكتب المكونات المتوفرة عندك، وبنقترح وصفات تقدر تطبخها من كتاب العائلة. نعطيك دائماً قائمة الناقص —
          بدون ما نخفي أي مكوّن أساسي.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            addItems(input);
          }}
          className="mt-5"
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
              <TextInput
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="مثلاً: بيض، دقيق، حليب… (تقدر تضيف أكثر من واحد بفاصلة)"
                className="ps-11"
                aria-label="أضف مكوّن لمطبخك"
              />
            </div>
            <Button type="submit" icon={<Plus className="h-4 w-4" />} disabled={!input.trim()}>
              أضف
            </Button>
          </div>
          {input.trim() && suggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((item) => (
                <button key={item} type="button" className="chip min-h-8 px-2.5 py-1 text-xs" onClick={() => addItems(item)}>
                  + {item}
                </button>
              ))}
            </div>
          )}
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={fillBasics} icon={<Sparkles className="h-4 w-4" />}>
            أضف أساسيات المطبخ
          </Button>
          {pantry.length > 0 && (
            <>
              <span className="text-xs text-muted">{pantry.length} مكوّن في مطبخك</span>
              <button
                type="button"
                onClick={() => {
                  setPantry([]);
                  toastWarning('مسحنا قائمة مطبخك', 'تقدر تضيفها من جديد في أي وقت.');
                }}
                className="ms-auto inline-flex items-center gap-1 text-xs font-bold text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" /> مسح الكل
              </button>
            </>
          )}
        </div>
      </div>

      {pantry.length > 0 && (
        <div className="mt-4 surface-card p-4">
          <h2 className="text-sm font-bold">مكوناتك</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {pantry.map((item) => (
              <span key={item} className="inline-flex items-center gap-1 rounded-full border border-line bg-elevated/60 py-1 pe-1 ps-3 text-sm">
                {item}
                <button
                  type="button"
                  onClick={() => removePantryItem(item)}
                  className="grid h-5 w-5 place-items-center rounded-full text-muted transition hover:bg-[#F5DBD6] hover:text-danger dark:hover:bg-[#3D2825]"
                  aria-label={`إزالة ${item}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {pantry.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<Refrigerator className="h-7 w-7" />}
            title="ابدأ بإضافة مكوّن واحد"
            description="حتى لو عندك بيض ودقيق وبصل فقط، بنوريك وصفات ممكن تسويها. كل ما زادت المكونات، زادت الاقتراحات."
            action={
              <Button variant="secondary" onClick={fillBasics} icon={<Sparkles className="h-4 w-4" />}>
                أضف أساسيات المطبخ
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold">وش نقدر نطبخ؟</h2>
              <p className="mt-1 text-sm text-muted">
                {readyCount > 0 ? `${readyCount} وصفة كل مكوناتها الأساسية عندك.` : 'ما فيه وصفة مكتملة بعد — شوف الناقص وكمّله.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <TextInput
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder="فلتر الاقتراحات…"
                className="h-10 min-h-10 w-40 py-1 text-sm"
                aria-label="فلترة الاقتراحات"
              />
              <button type="button" onClick={() => setReadyOnly((value) => !value)} className="chip min-h-10" data-active={readyOnly}>
                <ChefHat className="h-4 w-4" /> جاهزة للطبخ
              </button>
            </div>
          </div>

          {matches.length ? (
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {matches.map((match) => (
                <article key={match.recipe.id} className="surface-card overflow-hidden">
                  <div className="flex gap-3 p-3">
                    <ImageWithFallback src={match.recipe.image} alt={match.recipe.title} className="h-24 w-24 shrink-0 rounded-2xl" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/recipes/${match.recipe.id}`} className="line-clamp-1 font-display text-base font-bold hover:text-brand">
                          {match.recipe.title}
                        </Link>
                        <ProgressRing value={match.coverage * 100} size={50} stroke={5}>
                          <span className="text-[0.65rem] font-extrabold">{Math.round(match.coverage * 100)}٪</span>
                        </ProgressRing>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">{match.reason}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {match.matched.slice(0, 4).map((name) => (
                          <Badge key={name} tone="sage" className="text-[0.62rem]">
                            ✓ {name}
                          </Badge>
                        ))}
                        {match.matched.length > 4 && <Badge className="text-[0.62rem]">+{match.matched.length - 4}</Badge>}
                      </div>
                    </div>
                  </div>

                  {match.missing.length > 0 && (
                    <div className="border-t border-line/70 bg-elevated/40 px-3 py-2.5">
                      <p className="text-[0.7rem] font-bold text-[#8b5a16] dark:text-[#e7c98c]">ناقصك أساسي:</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {match.missing.map((name) => {
                          const ingredient = match.recipe.ingredients.find((entry) => entry.name === name);
                          return (
                            <span key={name} className="rounded-full bg-surface px-2 py-0.5 text-[0.65rem] text-muted">
                              {name}
                              {ingredient?.amount !== undefined ? ` (${formatAmountWithUnit(ingredient.amount, ingredient.unit)})` : ''}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 border-t border-line/70 p-3">
                    <Link
                      to={`/recipes/${match.recipe.id}`}
                      className="inline-flex h-9 items-center gap-1 rounded-xl bg-brand px-3 text-xs font-bold text-[#fff8ef] dark:text-[#221a13]"
                    >
                      شوف الوصفة <ArrowLeft className="h-3.5 w-3.5" />
                    </Link>
                    {match.missing.length > 0 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={addingId === match.recipe.id}
                        onClick={() => void addMissingToShopping(match)}
                        icon={<ShoppingBasket className="h-3.5 w-3.5" />}
                        className="text-xs"
                      >
                        أضف الناقص للسلة
                      </Button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={<ChefHat className="h-7 w-7" />}
                title={readyOnly ? 'ما فيه وصفة مكتملة بعد' : 'ما فيه اقتراحات مطابقة'}
                description={
                  readyOnly
                    ? 'أضف المكونات الناقصة أو أطفئ فلتر «جاهزة للطبخ» وشوف أقرب الوصفات.'
                    : 'أضف المزيد من المكونات الأساسية، أو جرّب تمسح فلتر البحث.'
                }
                action={
                  readyOnly || filter.trim() ? (
                    <Button variant="secondary" onClick={() => { setReadyOnly(false); setFilter(''); }}>
                      عرض كل الاقتراحات
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={fillBasics}>
                      أضف أساسيات المطبخ
                    </Button>
                  )
                }
              />
            </div>
          )}

          {matches.length > 0 && (
            <p className="mt-4 text-center text-[0.7rem] text-muted">
              المطابقة تعتمد على أسماء المكونات وتقبل المرادفات الشائعة، لكنها تقريبية — راجع الوصفة قبل الطبخ.
            </p>
          )}
        </>
      )}

      <div className="mt-6 text-center text-xs text-muted">
        <Link to="/shopping" className="font-bold text-brand">
          انتقل لقائمة التسوق <ArrowLeft className="inline h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

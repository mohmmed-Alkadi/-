import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Plus,
  ShoppingBasket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { MealDay, MealPlan, MealSlot } from '@/types';
import { useMealPlans, useRecipes } from '@/hooks/useLibrary';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { deleteMealPlan, saveMealPlan } from '@/services/repository';
import { createShoppingList } from '@/services/repository';
import { confirmDialog, toastError, toastSuccess, toastWarning } from '@/store/feedbackStore';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Select } from '@/components/ui/Form';
import { Stepper } from '@/components/ui/Stepper';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, ImageWithFallback } from '@/components/ui/Feedback';
import { mergeShoppingItems } from '@/utils/ingredients';
import { scaleIngredients } from '@/utils/scaling';
import { addDays, cn, nowIso, parseDateKey, startOfWeek, toDateKey, uid } from '@/utils/helpers';
import { formatDateShort, formatDurationShort } from '@/utils/arabic';

const SLOTS: { id: MealSlot; label: string; emoji: string; tint: string }[] = [
  { id: 'breakfast', label: 'فطور', emoji: '🍳', tint: 'bg-[#F8EACB] text-[#7C5C1E] dark:bg-[#3B3221] dark:text-[#E7C98C]' },
  { id: 'lunch', label: 'غداء', emoji: '🍛', tint: 'bg-[#F6E4D4] text-[#7A4A2B] dark:bg-[#3B2D23] dark:text-[#E8C3A6]' },
  { id: 'dinner', label: 'عشاء', emoji: '🥗', tint: 'bg-[#E3EBD8] text-[#52643F] dark:bg-[#2C3526] dark:text-[#BDD0AC]' },
];

const EMPTY_DAY = (): MealDay => ({ breakfast: [], lunch: [], dinner: [] });

export function PlannerPage() {
  useDocumentTitle('خطة الأسبوع');
  const recipes = useRecipes();
  const plans = useMealPlans();

  const [weekStart, setWeekStart] = useState(() => toDateKey(startOfWeek(new Date())));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [dayKey, setDayKey] = useState(weekStart);
  const [slot, setSlot] = useState<MealSlot>('lunch');
  const [recipeId, setRecipeId] = useState('');
  const [servings, setServings] = useState(4);

  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes]);

  const plan = useMemo(
    () => (plans ?? []).find((entry) => entry.weekStart === weekStart),
    [plans, weekStart],
  );

  const weekDays = useMemo(() => {
    const first = parseDateKey(weekStart);
    return Array.from({ length: 7 }).map((_, index) => {
      const date = addDays(first, index);
      return {
        key: toDateKey(date),
        date,
        weekday: new Intl.DateTimeFormat('ar', { weekday: 'long' }).format(date),
        dayNumber: new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short' }).format(date),
        isToday: toDateKey(new Date()) === toDateKey(date),
      };
    });
  }, [weekStart]);

  const summary = useMemo(() => {
    if (!plan) return { meals: 0, recipes: 0, minutes: 0 };
    const ids: string[] = [];
    let minutes = 0;
    for (const day of Object.values(plan.days)) {
      for (const entries of Object.values(day)) {
        for (const meal of entries) {
          ids.push(meal.recipeId);
          const recipe = recipeMap.get(meal.recipeId);
          if (recipe) minutes += recipe.prepMinutes + recipe.cookMinutes;
        }
      }
    }
    return { meals: ids.length, recipes: new Set(ids).size, minutes };
  }, [plan, recipeMap]);

  const monthLabel = useMemo(() => {
    const first = parseDateKey(weekStart);
    const last = addDays(first, 6);
    const formatter = new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long' });
    return `${formatter.format(first)} — ${formatter.format(last)}`;
  }, [weekStart]);

  const shiftWeek = (delta: number) => {
    const next = addDays(parseDateKey(weekStart), delta * 7);
    setWeekStart(toDateKey(startOfWeek(next)));
  };

  const toThisWeek = () => setWeekStart(toDateKey(startOfWeek(new Date())));

  const openAdd = (day = weekDays[0]?.key ?? toDateKey(new Date()), nextSlot: MealSlot = 'lunch') => {
    setDayKey(day);
    setSlot(nextSlot);
    setRecipeId(recipes[0]?.id ?? '');
    setServings(recipeMap.get(recipes[0]?.id ?? '')?.servings ?? 4);
    setDialogOpen(true);
  };

  const saveMeal = async () => {
    if (!recipeId) {
      toastError('اختر وصفة أولاً');
      return;
    }
    setSaving(true);
    try {
      const base: MealPlan =
        plan ?? {
          id: `plan_${weekStart}`,
          title: 'خطة الأسبوع',
          weekStart,
          days: {},
          createdAt: nowIso(),
          updatedAt: nowIso(),
        };
      const day = base.days[dayKey] ?? EMPTY_DAY();
      const nextDay: MealDay = {
        ...day,
        [slot]: [...day[slot], { id: uid('meal'), recipeId, servings }],
      };
      await saveMealPlan({ ...base, days: { ...base.days, [dayKey]: nextDay } });
      toastSuccess('انضافت الوجبة للخطة', `${weekDays.find((entry) => entry.key === dayKey)?.weekday ?? dayKey} · ${SLOTS.find((entry) => entry.id === slot)?.label}`);
      setDialogOpen(false);
    } catch {
      toastError('تعذّرت إضافة الوجبة');
    } finally {
      setSaving(false);
    }
  };

  const removeMeal = async (mealId: string, key: string, mealSlot: MealSlot) => {
    if (!plan) return;
    const day = plan.days[key];
    if (!day) return;
    try {
      await saveMealPlan({
        ...plan,
        days: {
          ...plan.days,
          [key]: { ...day, [mealSlot]: day[mealSlot].filter((meal) => meal.id !== mealId) },
        },
      });
    } catch {
      toastError('تعذّر حذف الوجبة');
    }
  };

  const clearWeek = async () => {
    if (!plan) return;
    const ok = await confirmDialog({
      title: 'مسح خطة الأسبوع؟',
      description: 'بنحذف كل الوجبات المضافة لهذا الأسبوع. ما يأثر على وصفاتك أو قوائمك.',
      confirmLabel: 'امسح الخطة',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteMealPlan(plan.id);
      toastSuccess('مسحنا خطة الأسبوع');
    } catch {
      toastError('تعذّر مسح الخطة');
    }
  };

  const generateShopping = async () => {
    if (!plan || !summary.meals) {
      toastWarning('ما فيه وجبات', 'أضف وجبات للخطة أولاً عشان نجهّز قائمة التسوق.');
      return;
    }
    setGenerating(true);
    try {
      const inputs = [];
      for (const day of Object.values(plan.days)) {
        for (const entries of Object.values(day)) {
          for (const meal of entries) {
            const recipe = recipeMap.get(meal.recipeId);
            if (!recipe) continue;
            const scaled = scaleIngredients(
              recipe.ingredients,
              recipe.servings,
              meal.servings ?? recipe.servings,
            );
            for (const ingredient of scaled) {
              inputs.push({
                name: ingredient.name,
                amount: ingredient.amount,
                unit: ingredient.unit,
                note: ingredient.note,
                sourceRecipeId: recipe.id,
              });
            }
          }
        }
      }
      const merged = mergeShoppingItems(inputs);
      const items = merged.map((item) => ({
        id: uid('shop'),
        name: item.name,
        amount: item.amount,
        unit: item.unit,
        category: item.category ?? 'other',
        checked: false,
        note: item.note,
        sourceRecipeId: item.sourceRecipeId,
      }));
      const name = `سوق أسبوع ${formatDateShort(parseDateKey(weekStart).toISOString())}`;
      const id = await createShoppingList(name, items);
      toastSuccess('جهّزنا قائمة التسوق', `${items.length} عنصر في «${name}». تقدر تعدّلها من صفحة التسوق.`);
      return id;
    } catch {
      toastError('تعذّر تجهيز قائمة التسوق');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="page-container">
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-[linear-gradient(135deg,#F8EACB,#FFF8EF_55%,#DCEDE4)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#332b1f,#191714_55%,#243630)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge tone="warning" className="gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" /> خطة الأسبوع
            </Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">رتّب أكل الأسبوع قبل ما تجوع</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              وزّع وصفات العائلة على الفطور والغداء والعشاء، وبضغطة واحدة نجمع لك مقادير الأسبوع في قائمة تسوق.
            </p>
          </div>
          <Button onClick={() => openAdd(weekDays[0]?.key, 'lunch')} icon={<Plus className="h-4 w-4" />} className="shrink-0">
            أضف وجبة
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface/75 p-2 backdrop-blur">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftWeek(-1)}
              className="grid h-9 w-9 place-items-center rounded-xl text-ink transition hover:bg-peach/60 dark:hover:bg-elevated"
              aria-label="الأسبوع السابق"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="px-2 text-sm font-bold">{monthLabel}</span>
            <button
              type="button"
              onClick={() => shiftWeek(1)}
              className="grid h-9 w-9 place-items-center rounded-xl text-ink transition hover:bg-peach/60 dark:hover:bg-elevated"
              aria-label="الأسبوع التالي"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <ChefHat className="h-3.5 w-3.5" /> {summary.meals} وجبة
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3.5 w-3.5" /> {formatDurationShort(summary.minutes)}
            </span>
            <button type="button" onClick={toThisWeek} className="font-bold text-brand">
              هذا الأسبوع
            </button>
          </div>
        </div>
      </section>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => void generateShopping()}
          loading={generating}
          disabled={!summary.meals}
          icon={<ShoppingBasket className="h-4 w-4" />}
        >
          جهّز قائمة تسوق للأسبوع
        </Button>
        <Button
          variant="ghost"
          onClick={() => void clearWeek()}
          disabled={!plan || !summary.meals}
          icon={<Trash2 className="h-4 w-4" />}
        >
          مسح الخطة
        </Button>
        {plan && summary.meals > 0 && (
          <span className="inline-flex items-center gap-1 self-center text-xs text-muted">
            <Users className="h-3.5 w-3.5" /> {summary.recipes} وصفة مختلفة
          </span>
        )}
      </div>

      {!summary.meals && (
        <div className="mt-5">
          <EmptyState
            icon={<CalendarDays className="h-7 w-7" />}
            title="خطة الأسبوع فاضية"
            description="ابدأ بإضافة وجبة واحدة. تقدر تختار أي وصفة من كتاب العائلة وتحدد عدد الأفراد."
            action={
              <Button onClick={() => openAdd(weekDays[0]?.key, 'lunch')} icon={<Plus className="h-4 w-4" />}>
                أضف أول وجبة
              </Button>
            }
          />
        </div>
      )}

      <div className={cn('mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4', !summary.meals && 'opacity-95')}>
        {weekDays.map((day) => {
          const dayPlan = plan?.days[day.key] ?? EMPTY_DAY();
          const dayMeals = dayPlan.breakfast.length + dayPlan.lunch.length + dayPlan.dinner.length;
          return (
            <section
              key={day.key}
              className={cn(
                'surface-card overflow-hidden',
                day.isToday && 'border-brand/60 ring-2 ring-brand/20',
              )}
            >
              <header className="flex items-center justify-between border-b border-line/70 bg-elevated/40 px-3.5 py-2.5">
                <div>
                  <h2 className="text-sm font-bold">{day.weekday}</h2>
                  <p className="text-[0.7rem] text-muted">{day.dayNumber}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {day.isToday && <Badge tone="brand">اليوم</Badge>}
                  <button
                    type="button"
                    onClick={() => openAdd(day.key, 'lunch')}
                    className="grid h-8 w-8 place-items-center rounded-xl text-brand transition hover:bg-peach/60 dark:hover:bg-elevated"
                    aria-label={`أضف وجبة ليوم ${day.weekday}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </header>

              <div className="space-y-3 p-3">
                {SLOTS.map((mealSlot) => {
                  const meals = dayPlan[mealSlot.id];
                  return (
                    <div key={mealSlot.id}>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] font-bold', mealSlot.tint)}>
                          <span aria-hidden>{mealSlot.emoji}</span> {mealSlot.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => openAdd(day.key, mealSlot.id)}
                          className="grid h-6 w-6 place-items-center rounded-lg text-muted transition hover:bg-peach/50 hover:text-brand dark:hover:bg-elevated"
                          aria-label={`أضف ${mealSlot.label} ليوم ${day.weekday}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {meals.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-line/80 px-2 py-1.5 text-center text-[0.68rem] text-muted">
                          فاضي
                        </p>
                      ) : (
                        <ul className="space-y-1">
                          {meals.map((meal) => {
                            const recipe = recipeMap.get(meal.recipeId);
                            return (
                              <li key={meal.id} className="flex items-center gap-1.5 rounded-xl border border-line/70 bg-surface p-1.5">
                                {recipe ? (
                                  <ImageWithFallback
                                    src={recipe.image}
                                    alt={recipe.title}
                                    className="h-8 w-8 shrink-0 rounded-lg"
                                  />
                                ) : (
                                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-elevated text-muted">
                                    <ChefHat className="h-4 w-4" />
                                  </span>
                                )}
                                <div className="min-w-0 flex-1">
                                  {recipe ? (
                                    <Link to={`/recipes/${recipe.id}`} className="block truncate text-[0.75rem] font-bold hover:text-brand">
                                      {recipe.title}
                                    </Link>
                                  ) : (
                                    <span className="block truncate text-[0.75rem] font-bold text-muted">وصفة محذوفة</span>
                                  )}
                                  <span className="text-[0.65rem] text-muted">
                                    {meal.servings ?? recipe?.servings ?? 0} أفراد
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void removeMeal(meal.id, day.key, mealSlot.id)}
                                  className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-muted transition hover:bg-[#F5DBD6] hover:text-danger dark:hover:bg-[#3D2825]"
                                  aria-label={recipe ? `حذف ${recipe.title}` : 'حذف الوجبة'}
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>

              {dayMeals > 0 && (
                <footer className="flex items-center justify-between border-t border-line/70 px-3.5 py-2 text-[0.68rem] text-muted">
                  <span>{dayMeals} وجبة</span>
                  <button type="button" onClick={() => openAdd(day.key, 'dinner')} className="font-bold text-brand">
                    أضف عشاء
                  </button>
                </footer>
              )}
            </section>
          );
        })}
      </div>

      <div className="mt-6 rounded-2xl border border-line/70 bg-elevated/40 p-4 text-sm leading-relaxed text-muted">
        <p className="font-bold text-ink">كيف تشتغل خطة الأسبوع؟</p>
        <p className="mt-1">
          كل وجبة تنحفظ على جهازك داخل خطة الأسبوع. زر «جهّز قائمة تسوق» يجمع مقادير كل الوجبات، يحسبها حسب عدد
          الأفراد، ويدمج المتكرر منها. الأسبوع يبدأ من السبت.
        </p>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="أضف وجبة للخطة"
        description="اختر اليوم والوجبة والوصفة، وحدد عدد الأفراد."
        footer={
          <div className="flex gap-2">
            <Button onClick={() => void saveMeal()} loading={saving} icon={<Plus className="h-4 w-4" />}>
              أضف للخطة
            </Button>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              إلغاء
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="اليوم" htmlFor="plan-day">
            <Select id="plan-day" value={dayKey} onChange={(event) => setDayKey(event.target.value)}>
              {weekDays.map((day) => (
                <option key={day.key} value={day.key}>
                  {day.weekday} — {day.dayNumber}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="الوجبة">
            <div className="grid grid-cols-3 gap-2">
              {SLOTS.map((mealSlot) => (
                <button
                  key={mealSlot.id}
                  type="button"
                  onClick={() => setSlot(mealSlot.id)}
                  className={cn(
                    'rounded-2xl border px-3 py-2.5 text-sm font-bold transition',
                    slot === mealSlot.id
                      ? 'border-brand bg-brand text-[#fff8ef] dark:text-[#221a13]'
                      : 'border-line bg-surface text-ink hover:border-caramel',
                  )}
                >
                  {mealSlot.emoji} {mealSlot.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="الوصفة" htmlFor="plan-recipe">
            <Select
              id="plan-recipe"
              value={recipeId}
              onChange={(event) => {
                const id = event.target.value;
                setRecipeId(id);
                const recipe = recipeMap.get(id);
                if (recipe) setServings(recipe.servings);
              }}
            >
              <option value="">اختر وصفة…</option>
              {recipes.map((recipe) => (
                <option key={recipe.id} value={recipe.id}>
                  {recipe.title}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="عدد الأفراد">
            <div className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-2">
              <span className="text-sm text-muted">المقادير تنحسب حسب هذا العدد</span>
              <Stepper value={servings} onChange={setServings} min={1} max={24} suffix="أفراد" compact />
            </div>
          </Field>
        </div>
      </Dialog>

      <div className="mt-5 text-center text-xs text-muted">
        <Link to="/recipes" className="inline-flex items-center gap-1 font-bold text-brand">
          تصفّح الوصفات <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

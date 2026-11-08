import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  FileText,
  Flame,
  Home,
  NotebookPen,
  Pencil,
  Play,
  Printer,
  Share2,
  ShoppingBasket,
  Timer,
  Trash2,
  Users,
  Utensils,
} from 'lucide-react';
import type { Ingredient, MealSlot, ShoppingItem } from '@/types';
import { useProgress, useRecipe, useRecipeNote, useRecipeRatings, useRecipes, useShoppingLists } from '@/hooks/useLibrary';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { useTimers } from '@/features/timer/TimerProvider';
import { CATEGORY_MAP, DIFFICULTY_LABELS, DIFFICULTY_STYLES } from '@/data/categories';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Select, TextArea, TextInput } from '@/components/ui/Form';
import { ImageWithFallback, EmptyState } from '@/components/ui/Feedback';
import { RecipeVideo } from '@/components/recipe/RecipeVideo';
import { DictationButton } from '@/components/voice/DictationButton';
import { ProgressBar, Stepper } from '@/components/ui/Stepper';
import { StarRating } from '@/components/ui/StarRating';
import { FavoriteButton } from '@/features/favorites/FavoriteButton';
import { RecipeGrid } from '@/features/recipes/RecipeCard';
import { db } from '@/database/db';
import {
  addItemsToShoppingList,
  createShoppingList,
  deleteRecipe,
  duplicateRecipe,
  saveMealPlan,
  saveRecipeNote,
} from '@/services/repository';
import { useSettingsStore } from '@/store/settingsStore';
import { confirmDialog, toastError, toastSuccess } from '@/store/feedbackStore';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { shareRecipeOnWhatsApp } from '@/services/share';
import { formatAmountWithUnit, formatMinutes } from '@/utils/arabic';
import { formatDateAr, formatDateShort } from '@/utils/arabic';
import { mergeShoppingItems } from '@/utils/ingredients';
import { scaleIngredients } from '@/utils/scaling';
import { copyText, nowIso, startOfWeek, toDateKey, uid } from '@/utils/helpers';
import { cn } from '@/utils/helpers';

const MEAL_SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'breakfast', label: 'فطور' },
  { id: 'lunch', label: 'غداء' },
  { id: 'dinner', label: 'عشاء' },
];

function groupIngredients(ingredients: Ingredient[]): Array<{ title: string; items: Ingredient[] }> {
  const groups: Array<{ title: string; items: Ingredient[] }> = [];
  for (const ingredient of ingredients) {
    const title = ingredient.group ?? 'المقادير';
    const existing = groups.find((group) => group.title === title);
    if (existing) existing.items.push(ingredient);
    else groups.push({ title, items: [ingredient] });
  }
  return groups;
}

export function RecipeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { recipe, loading } = useRecipe(id);
  const recipes = useRecipes();
  const ratings = useRecipeRatings();
  const shoppingLists = useShoppingLists();
  const note = useRecipeNote(id);
  const progress = useProgress(id);
  const { createTimer } = useTimers();
  const defaultServings = useSettingsStore((state) => state.defaultServings);
  const recordRecipeView = useSettingsStore((state) => state.recordRecipeView);

  const [servings, setServings] = useState(recipe?.servings ?? defaultServings);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [shoppingOpen, setShoppingOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [listChoice, setListChoice] = useState('');
  const [newListName, setNewListName] = useState('قائمة السوق');
  const [planDay, setPlanDay] = useState(toDateKey(new Date()));
  const [planSlot, setPlanSlot] = useState<MealSlot>('dinner');
  const [savingPlan, setSavingPlan] = useState(false);

  useEffect(() => {
    if (recipe) {
      setServings(recipe.servings);
      recordRecipeView(recipe.id);
    }
  }, [recipe, recordRecipeView]);

  useEffect(() => {
    if (note) setNoteText(note.text);
  }, [note]);

  useEffect(() => {
    if (shoppingLists?.length && !listChoice) setListChoice(shoppingLists[0].id);
  }, [shoppingLists, listChoice]);

  useDocumentTitle(recipe?.title ?? 'وصفة');

  const scaledIngredients = useMemo(() => {
    if (!recipe) return [];
    return scaleIngredients(recipe.ingredients, recipe.servings, servings);
  }, [recipe, servings]);

  const rating = id ? ratings.get(id) : undefined;
  const related = useMemo(
    () =>
      recipe
        ? recipes
            .filter((entry) => entry.id !== recipe.id && entry.category === recipe.category)
            .slice(0, 4)
        : [],
    [recipes, recipe],
  );

  const weekDays = useMemo(() => {
    const start = startOfWeek(new Date());
    return Array.from({ length: 7 }).map((_, index) => {
      const date = new Date(start);
      date.setDate(date.getDate() + index);
      return { key: toDateKey(date), label: new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric' }).format(date) };
    });
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="skeleton h-72 w-full rounded-3xl" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            <div className="skeleton h-8 w-2/3" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-5/6" />
          </div>
          <div className="skeleton h-56 w-full" />
        </div>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="page-container">
        <EmptyState
          icon={<Utensils className="h-7 w-7" />}
          title="ما لقينا هذه الوصفة"
          description="يمكن انحذفت أو الرابط قديم. تصفّح الوصفات واختر اللي يعجبك."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/recipes"
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-5 text-sm font-bold text-[#fff8ef] dark:text-[#221a13]"
              >
                كل الوصفات
              </Link>
              <Link
                to="/"
                className="inline-flex h-11 items-center gap-2 rounded-2xl border border-line bg-surface px-5 text-sm font-bold text-ink transition hover:border-caramel"
              >
                <Home className="h-4 w-4" /> الرئيسية
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const category = CATEGORY_MAP[recipe.category];
  const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;

  const saveNote = async () => {
    setNoteSaving(true);
    try {
      await saveRecipeNote(recipe.id, noteText);
      toastSuccess('تم حفظ ملاحظتك', 'ملاحظات العائلة تبقى على هذا الجهاز.');
    } catch {
      toastError('ما قدرنا نحفظ الملاحظة');
    } finally {
      setNoteSaving(false);
    }
  };

  const handleEdit = async () => {
    if (!recipe.isSample) {
      navigate(`/recipes/${recipe.id}/edit`);
      return;
    }
    const choice = await confirmDialog({
      title: 'تعديل وصفة أساسية',
      description:
        'الوصفات الأساسية محفوظة بشكل ثابت. بنسوي نسخة عائلية قابلة للتعديل، ونفتحها لك مباشرة.',
      confirmLabel: 'أنشئ نسخة وعدّلها',
    });
    if (!choice) return;
    try {
      const copyId = await duplicateRecipe(recipe, 'نسخة معدّلة من العائلة');
      toastSuccess('أنشأنا نسخة عائلية', 'عدّل عليها بحرية، الأصل ما بيتغير.');
      navigate(`/recipes/${copyId}/edit`);
    } catch {
      toastError('تعذّر إنشاء النسخة');
    }
  };

  const handleDuplicate = async () => {
    try {
      const copyId = await duplicateRecipe(recipe, 'من كتاب العائلة');
      toastSuccess('تم نسخ الوصفة');
      navigate(`/recipes/${copyId}/edit`);
    } catch {
      toastError('تعذّر نسخ الوصفة');
    }
  };

  const handleDelete = async () => {
    if (recipe.isSample) return;
    const ok = await confirmDialog({
      title: 'حذف الوصفة؟',
      description: `بنحذف «${recipe.title}» وملاحظاتها من جهازك. ما ينفع التراجع.`,
      confirmLabel: 'احذف الوصفة',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteRecipe(recipe.id);
      toastSuccess('انحذفت الوصفة');
      navigate('/recipes');
    } catch {
      toastError('تعذّر حذف الوصفة');
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: recipe.title, text: recipe.description, url });
      } else {
        await copyText(url);
        toastSuccess('تم نسخ رابط الوصفة');
      }
    } catch {
      try {
        await copyText(url);
        toastSuccess('تم نسخ رابط الوصفة');
      } catch {
        toastError('ما قدرنا ننسخ الرابط');
      }
    }
  };

  const handleWhatsAppShare = async () => {
    const result = await shareRecipeOnWhatsApp(recipe);
    if (result === 'opened') {
      toastSuccess('فتحنا واتساب', 'اختاري المحادثة وأرسلي الوصفة، وصحة وهنا مقدماً.');
    } else if (result === 'copied') {
      toastSuccess('نسخنا نص المشاركة', 'افتحي واتساب والصقيه في أي محادثة.');
    } else {
      toastError('ما قدرنا نفتح واتساب', 'جرّبي زر المشاركة أو انسخي الرابط يدوياً.');
    }
  };

  const buildShoppingItems = (): ShoppingItem[] =>
    mergeShoppingItems(
      scaledIngredients.map((ingredient) => ({
        name: ingredient.name,
        amount: ingredient.amount,
        unit: ingredient.unit,
        note: ingredient.note,
        sourceRecipeId: recipe.id,
      })),
    ).map((item) => ({
      id: uid('shop'),
      name: item.name,
      amount: item.amount,
      unit: item.unit,
      category: item.category ?? 'other',
      checked: false,
      note: item.note,
      sourceRecipeId: item.sourceRecipeId,
    }));

  const addToShopping = async () => {
    try {
      if (listChoice === 'new') {
        await createShoppingList(newListName.trim() || 'قائمة السوق', buildShoppingItems());
      } else if (listChoice) {
        await addItemsToShoppingList(listChoice, buildShoppingItems());
      } else {
        await createShoppingList(newListName.trim() || 'قائمة السوق', buildShoppingItems());
      }
      toastSuccess('انضافت المقادير لقائمة التسوق', `${scaledIngredients.length} مكوّن تقريباً.`);
      setShoppingOpen(false);
    } catch {
      toastError('تعذّرت إضافة المقادير');
    }
  };

  const addToPlan = async () => {
    setSavingPlan(true);
    try {
      const weekStart = toDateKey(startOfWeek(new Date(planDay)));
      const planId = `plan_${weekStart}`;
      const existing = await db.mealPlans.get(planId);
      const days = existing?.days ?? {};
      const day = days[planDay] ?? { breakfast: [], lunch: [], dinner: [] };
      const nextDay = {
        ...day,
        [planSlot]: [...day[planSlot], { id: uid('meal'), recipeId: recipe.id, servings }],
      };
      const nextPlan = {
        id: planId,
        title: existing?.title ?? 'خطة الأسبوع',
        weekStart,
        days: { ...days, [planDay]: nextDay },
        createdAt: existing?.createdAt ?? nowIso(),
        updatedAt: nowIso(),
      };
      await saveMealPlan(nextPlan);
      toastSuccess('انضافت للخطة', `${planDay} · ${MEAL_SLOTS.find((slot) => slot.id === planSlot)?.label}`);
      setPlanOpen(false);
    } catch {
      toastError('تعذّرت إضافة الوصفة للخطة');
    } finally {
      setSavingPlan(false);
    }
  };

  const toggleIngredient = (ingredientId: string) => {
    setChecked((previous) => {
      const next = new Set(previous);
      if (next.has(ingredientId)) next.delete(ingredientId);
      else next.add(ingredientId);
      return next;
    });
  };

  const groups = groupIngredients(scaledIngredients);
  const progressPercent = progress ? ((progress.stepIndex + 1) / recipe.steps.length) * 100 : 0;

  return (
    <div className="page-container">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-semibold text-muted transition hover:text-ink"
        >
          <ArrowRight className="h-4 w-4" /> رجوع
        </button>
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleWhatsAppShare}
            icon={<WhatsAppIcon className="h-4 w-4" />}
            className="!border-[#B9DCCB] !bg-[#E8F5EC] !text-[#176B45] hover:!border-[#8FC9AD] hover:!bg-[#DDF0E4] dark:!border-[#2F5A45] dark:!bg-[#1F352A] dark:!text-[#A9E0C2]"
          >
            واتساب
          </Button>
          <Button size="sm" variant="secondary" onClick={handleShare} icon={<Share2 className="h-4 w-4" />}>
            مشاركة
          </Button>
          <Button size="sm" variant="secondary" onClick={() => window.print()} icon={<Printer className="h-4 w-4" />}>
            طباعة
          </Button>
          <Button size="sm" variant="secondary" onClick={handleEdit} icon={<Pencil className="h-4 w-4" />}>
            {recipe.isSample ? 'عدّل كنسخة' : 'تعديل'}
          </Button>
          {!recipe.isSample && (
            <Button size="sm" variant="ghost" onClick={handleDelete} icon={<Trash2 className="h-4 w-4" />} className="text-danger">
              حذف
            </Button>
          )}
        </div>
      </div>

      <article>
        <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
          <div className="relative overflow-hidden rounded-[2rem] border border-line shadow-soft">
            <ImageWithFallback
              src={recipe.image}
              alt={recipe.title}
              className="aspect-[16/10] w-full"
              imgClassName="transition duration-700 hover:scale-[1.03]"
              eager
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#241a12]/65 via-[#241a12]/5 to-transparent" />
            <div className="absolute start-4 top-4 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-[#fff8ef]/92 px-3 py-1.5 text-xs font-bold text-[#5b3a26] backdrop-blur">
                {category.emoji} {category.label}
              </span>
              {!recipe.isSample && (
                <span className="rounded-full bg-[#70452e]/90 px-3 py-1.5 text-xs font-bold text-[#fff8ef] backdrop-blur">
                  وصفة العائلة
                </span>
              )}
            </div>
            <div className="absolute bottom-4 start-4 end-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white/90">
                <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-sm">
                  <Clock3 className="h-3.5 w-3.5" /> {formatMinutes(totalMinutes)}
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-sm">
                  <Users className="h-3.5 w-3.5" /> {servings} أفراد
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-sm">
                  <Flame className="h-3.5 w-3.5" /> {DIFFICULTY_LABELS[recipe.difficulty]}
                </span>
              </div>
            </div>
            <div className="absolute end-4 top-4">
              <FavoriteButton recipeId={recipe.id} />
            </div>
          </div>

          <div className="surface-card flex flex-col p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">{recipe.title}</h1>
              <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-bold', DIFFICULTY_STYLES[recipe.difficulty])}>
                {DIFFICULTY_LABELS[recipe.difficulty]}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{recipe.description}</p>
            {rating && rating.count > 0 && (
              <div className="mt-3 flex items-center gap-2 text-sm text-muted">
                <StarRating value={rating.average} readOnly size="sm" />
                <span className="font-semibold">{rating.average.toFixed(1)}</span>
                <span className="text-xs">({rating.count} تجربة)</span>
              </div>
            )}
            {recipe.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {recipe.tags.slice(0, 8).map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5 text-sm">
              <div className="rounded-2xl bg-elevated/70 p-3">
                <p className="text-[0.7rem] text-muted">التحضير</p>
                <p className="mt-0.5 font-bold">{formatMinutes(recipe.prepMinutes)}</p>
              </div>
              <div className="rounded-2xl bg-elevated/70 p-3">
                <p className="text-[0.7rem] text-muted">الطبخ</p>
                <p className="mt-0.5 font-bold">{formatMinutes(recipe.cookMinutes)}</p>
              </div>
            </div>

            {progress && (
              <div className="mt-4 rounded-2xl border border-line bg-elevated/50 p-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-muted">تقدمك في الطبخ</span>
                  <span>{Math.round(progressPercent)}٪</span>
                </div>
                <ProgressBar value={progressPercent} className="mt-2" label="نسبة إنجاز الوصفة" />
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <Link
                to={`/cook/${recipe.id}`}
                className="inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-base font-bold text-[#fff8ef] transition hover:bg-brand-strong dark:text-[#221a13]"
              >
                <Play className="h-5 w-5 fill-current" /> ابدأ الطبخ خطوة بخطوة
              </Link>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setShoppingOpen(true)} icon={<ShoppingBasket className="h-4 w-4" />}>
                  أضف للسلة
                </Button>
                <Button variant="secondary" onClick={() => setPlanOpen(true)} icon={<CalendarDays className="h-4 w-4" />}>
                  أضف للخطة
                </Button>
              </div>
              <Button variant="ghost" onClick={handleDuplicate} icon={<Copy className="h-4 w-4" />}>
                انسخ الوصفة
              </Button>
            </div>

            {recipe.source && (
              <p className="mt-4 border-t border-line pt-3 text-[0.72rem] leading-relaxed text-muted">
                المصدر: <span className="font-semibold text-ink">{recipe.source.name}</span>
                {recipe.source.note ? ` — ${recipe.source.note}` : ''}
              </p>
            )}
          </div>
        </div>

        <div className="mt-7 grid gap-6 lg:grid-cols-[360px_1fr]">
          {/* Ingredients */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="surface-card p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold">المقادير</h2>
                <Stepper value={servings} onChange={setServings} min={1} max={24} suffix="أفراد" compact />
              </div>
              <p className="mt-1 text-xs text-muted">
                المقادير محسوبة لـ {servings} أفراد {servings !== recipe.servings && `(الأصل ${recipe.servings})`}.
              </p>
              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setChecked((previous) =>
                      previous.size === scaledIngredients.length
                        ? new Set()
                        : new Set(scaledIngredients.map((ingredient) => ingredient.id)),
                    )
                  }
                  className="text-xs font-bold text-brand"
                >
                  {checked.size === scaledIngredients.length ? 'إلغاء تحديد الكل' : 'تحديد الكل'}
                </button>
                <span className="text-[0.7rem] text-muted">{checked.size} / {scaledIngredients.length}</span>
              </div>

              <div className="mt-2 space-y-4">
                {groups.map((group) => (
                  <div key={group.title}>
                    <h3 className="mb-1.5 text-[0.7rem] font-bold uppercase tracking-wide text-caramel">{group.title}</h3>
                    <ul className="space-y-0.5">
                      {group.items.map((ingredient) => {
                        const isChecked = checked.has(ingredient.id);
                        return (
                          <li key={ingredient.id}>
                            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl px-1.5 py-2 transition hover:bg-peach/30 dark:hover:bg-elevated/60">
                              <span
                                className={cn(
                                  'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition',
                                  isChecked ? 'border-brand bg-brand text-[#fff8ef] dark:text-[#221a13]' : 'border-line bg-surface',
                                )}
                              >
                                {isChecked && <Check className="h-3.5 w-3.5" />}
                              </span>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleIngredient(ingredient.id)}
                                className="sr-only"
                              />
                              <span className={cn('flex-1 text-sm leading-relaxed', isChecked && 'text-muted line-through')}>
                                <span className="font-semibold">{formatAmountWithUnit(ingredient.amount, ingredient.unit)}</span>{' '}
                                {ingredient.name}
                                {ingredient.optional && <span className="ms-1 text-[0.68rem] text-muted">(اختياري)</span>}
                                {ingredient.note && <span className="block text-[0.7rem] text-muted">{ingredient.note}</span>}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {recipe.equipment.length > 0 && (
              <div className="surface-card mt-4 p-5">
                <h2 className="font-display text-lg font-bold">الأدوات</h2>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {recipe.equipment.map((item) => (
                    <li key={item}>
                      <Badge tone="neutral">{item}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>

          {/* Steps */}
          <div className="min-w-0">
            <div className="surface-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold">خطوات الطبخ</h2>
                <span className="text-xs text-muted">{recipe.steps.length} خطوة</span>
              </div>
              <ol className="mt-4 space-y-3">
                {recipe.steps.map((step, index) => (
                  <li key={step.id} className="flex gap-3 rounded-2xl border border-line/70 bg-elevated/30 p-3.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-peach text-sm font-extrabold text-brand dark:bg-elevated dark:text-brand">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-relaxed">{step.text}</p>
                      {step.tip && (
                        <p className="mt-2 rounded-xl bg-[#F8EACB]/70 px-2.5 py-1.5 text-[0.72rem] leading-relaxed text-[#7C5C1E] dark:bg-[#3B3221] dark:text-[#E7C98C]">
                          💡 {step.tip}
                        </p>
                      )}
                      {step.timerMinutes ? (
                        <button
                          type="button"
                          onClick={() =>
                            createTimer({
                              name: `${recipe.title} — خطوة ${index + 1}`,
                              durationSeconds: (step.timerMinutes ?? 0) * 60,
                              recipeId: recipe.id,
                              stepId: step.id,
                            })
                          }
                          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-peach/70 px-2.5 py-1 text-[0.72rem] font-bold text-brand transition hover:bg-peach dark:bg-elevated dark:text-brand"
                        >
                          <Timer className="h-3.5 w-3.5" /> مؤقت {step.timerMinutes} دقيقة
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {recipe.tips.length > 0 && (
              <div className="surface-card mt-4 p-5">
                <h2 className="font-display text-lg font-bold">نصائح مهمة</h2>
                <ul className="mt-2 space-y-2">
                  {recipe.tips.map((tip, index) => (
                    <li key={tip} className="flex gap-2 text-sm leading-relaxed text-muted">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#E5EEDC] text-[0.65rem] font-bold text-[#48603A] dark:bg-[#2F3B29] dark:text-[#C4D9B4]">
                        {index + 1}
                      </span>
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <RecipeVideo video={recipe.video} title={recipe.title} className="mt-4" />

            {(recipe.occasions.length > 0 || recipe.dietary.length > 0) && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {recipe.occasions.length > 0 && (
                  <div className="surface-card p-4">
                    <h3 className="text-sm font-bold">مناسب لـ</h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {recipe.occasions.map((item) => (
                        <Badge key={item} tone="warning">{item}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {recipe.dietary.length > 0 && (
                  <div className="surface-card p-4">
                    <h3 className="text-sm font-bold">ملاحظات غذائية</h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {recipe.dietary.map((item) => (
                        <Badge key={item} tone="sage">{item}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Personal note */}
            <div className="surface-card mt-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                    <NotebookPen className="h-5 w-5 text-caramel" /> ملاحظتك الخاصة
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    اكتب تعديلاتك على الوصفة — تبقى محفوظة على جهازك ولا تظهر لأحد.
                  </p>
                </div>
                {note?.updatedAt && <span className="text-[0.68rem] text-muted">آخر تحديث {formatDateShort(note.updatedAt)}</span>}
              </div>
              <TextArea
                ref={noteRef}
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
                placeholder="مثلاً: زدت السكر ملعقة، وخبزتها ٣٥ دقيقة بدل ٣٠…"
                rows={3}
                className="mt-3"
              />
              <DictationButton value={noteText} onChange={setNoteText} targetRef={noteRef} compact className="mt-2" />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button size="sm" onClick={saveNote} loading={noteSaving} disabled={noteText === (note?.text ?? '')}>
                  احفظ الملاحظة
                </Button>
                <Link
                  to={`/journal?recipe=${recipe.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-brand transition hover:bg-peach/50 dark:hover:bg-elevated"
                >
                  <FileText className="h-4 w-4" /> سجّل تجربة كاملة
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="no-print mt-10">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-display text-2xl font-bold">وصفات قريبة</h2>
            <Link to={`/recipes?category=${recipe.category}`} className="text-sm font-bold text-brand">
              المزيد
            </Link>
          </div>
          <RecipeGrid recipes={related} ratings={ratings} />
        </section>
      )}

      <div className="no-print mt-6 flex flex-wrap justify-center gap-2">
        <Button variant="secondary" onClick={handleEdit} icon={<Pencil className="h-4 w-4" />}>
          {recipe.isSample ? 'عدّل كنسخة عائلية' : 'تعديل الوصفة'}
        </Button>
        <Button variant="ghost" onClick={handleDuplicate} icon={<Copy className="h-4 w-4" />}>
          انسخ
        </Button>
      </div>

      {/* Shopping dialog */}
      <Dialog
        open={shoppingOpen}
        onClose={() => setShoppingOpen(false)}
        title="أضف المقادير لقائمة التسوق"
        description={`بنضيف ${scaledIngredients.length} مكوّن محسوبة لـ ${servings} أفراد.`}
        footer={
          <div className="flex gap-2">
            <Button onClick={addToShopping} icon={<ShoppingBasket className="h-4 w-4" />}>
              أضف للقائمة
            </Button>
            <Button variant="secondary" onClick={() => setShoppingOpen(false)}>
              إلغاء
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="اختر القائمة">
            <Select value={listChoice} onChange={(event) => setListChoice(event.target.value)}>
              {(shoppingLists ?? []).map((list) => (
                <option key={list.id} value={list.id}>
                  {list.name} ({list.items.length} عنصر)
                </option>
              ))}
              <option value="new">+ قائمة جديدة</option>
            </Select>
          </Field>
          {(listChoice === 'new' || !shoppingLists?.length) && (
            <Field label="اسم القائمة الجديدة">
              <TextInput value={newListName} onChange={(event) => setNewListName(event.target.value)} placeholder="قائمة السوق" />
            </Field>
          )}
          <p className="rounded-xl bg-elevated/70 p-3 text-xs leading-relaxed text-muted">
            المقادير المتشابهة تنضم لبعض إذا كانت وحداتها متوافقة. تقدر تعدّل القائمة بعدين من صفحة التسوق.
          </p>
        </div>
      </Dialog>

      {/* Meal plan dialog */}
      <Dialog
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title="أضف الوصفة لخطة الأسبوع"
        description="اختر اليوم والوجبة، ونضيفها مباشرة لخطتك."
        footer={
          <div className="flex gap-2">
            <Button onClick={addToPlan} loading={savingPlan} icon={<CalendarDays className="h-4 w-4" />}>
              أضف للخطة
            </Button>
            <Button variant="secondary" onClick={() => setPlanOpen(false)}>
              إلغاء
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="اليوم">
            <Select value={planDay} onChange={(event) => setPlanDay(event.target.value)}>
              {weekDays.map((day) => (
                <option key={day.key} value={day.key}>
                  {day.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="الوجبة">
            <div className="grid grid-cols-3 gap-2">
              {MEAL_SLOTS.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setPlanSlot(slot.id)}
                  className={cn(
                    'rounded-2xl border px-3 py-2.5 text-sm font-bold transition',
                    planSlot === slot.id ? 'border-brand bg-brand text-[#fff8ef] dark:text-[#221a13]' : 'border-line bg-surface text-ink hover:border-caramel',
                  )}
                >
                  {slot.label}
                </button>
              ))}
            </div>
          </Field>
          <p className="text-xs text-muted">الأسبوع يبدأ من السبت. تقدر تغيّر الخطة في أي وقت.</p>
        </div>
      </Dialog>

      <div className="print-only mt-6 text-center text-xs">
        فزعة أخوك — {formatDateAr(new Date().toISOString())}
      </div>
    </div>
  );
}

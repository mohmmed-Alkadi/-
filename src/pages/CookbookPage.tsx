import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  FileText,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import type { CookbookCollection, Recipe } from '@/types';
import { useCollections, useRecipeRatings, useRecipes } from '@/hooks/useLibrary';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { deleteCollection, saveCollection } from '@/services/repository';
import { confirmDialog, toastError, toastSuccess } from '@/store/feedbackStore';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Select, TextArea, TextInput } from '@/components/ui/Form';
import { EmptyState, ImageWithFallback } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { BrandMark } from '@/components/ui/Brand';
import { CATEGORY_MAP, DIFFICULTY_LABELS } from '@/data/categories';
import { formatDateAr, formatDurationShort } from '@/utils/arabic';
import { cn, nowIso, uid } from '@/utils/helpers';

interface CollectionDraft {
  title: string;
  description: string;
  cover: string;
}

const EMPTY_DRAFT: CollectionDraft = { title: '', description: '', cover: '' };

function chaptersFor(
  collections: CookbookCollection[],
  recipeMap: Map<string, Recipe>,
): Array<{ title: string; description: string; cover?: string; recipes: Recipe[] }> {
  return collections
    .map((collection) => ({
      title: collection.title,
      description: collection.description,
      cover: collection.cover,
      recipes: collection.recipeIds
        .map((id) => recipeMap.get(id))
        .filter((recipe): recipe is Recipe => Boolean(recipe)),
    }))
    .filter((chapter) => chapter.recipes.length > 0);
}

function CookbookPrint({
  chapters,
  single,
}: {
  chapters: Array<{ title: string; description: string; cover?: string; recipes: Recipe[] }>;
  single: boolean;
}) {
  const totalRecipes = chapters.reduce((total, chapter) => total + chapter.recipes.length, 0);
  const bookTitle = single ? chapters[0]?.title ?? 'كتاب العائلة' : 'كتاب العائلة';
  const generated = formatDateAr(new Date().toISOString());

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 text-ink print:max-w-none print:px-0 print:py-0">
      <div className="print-page flex min-h-[60vh] flex-col items-center justify-center rounded-[2rem] border border-line bg-surface p-10 text-center print:min-h-[24cm] print:rounded-none print:border-0 print:bg-white">
        <BrandMark className="h-20 w-20" />
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.28em] text-caramel">فزعة أخوك</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold sm:text-5xl">{bookTitle}</h1>
        {single && chapters[0]?.description ? (
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">{chapters[0].description}</p>
        ) : (
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
            وصفات العائلة محفوظة بحب — من مطبخنا إلى مطبخكم.
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-muted">
          <span>{totalRecipes} وصفة</span>
          <span>{chapters.length} فصل</span>
          <span>{generated}</span>
        </div>
        {single && chapters[0]?.cover && (
          <ImageWithFallback
            src={chapters[0].cover}
            alt={bookTitle}
            className="mt-8 aspect-[16/9] w-full max-w-md rounded-3xl"
          />
        )}
      </div>

      <div className="print-page mt-8 rounded-[2rem] border border-line bg-surface p-8 print:mt-0 print:rounded-none print:border-0 print:bg-white">
        <h2 className="font-display text-2xl font-bold">الفهرس</h2>
        <ol className="mt-4 space-y-4">
          {chapters.map((chapter, chapterIndex) => (
            <li key={`${chapter.title}-${chapterIndex}`}>
              <p className="text-sm font-bold">
                {chapterIndex + 1}. {chapter.title}
              </p>
              <ul className="mt-1 space-y-0.5 ps-4 text-sm text-muted">
                {chapter.recipes.map((recipe, recipeIndex) => (
                  <li key={recipe.id}>
                    {chapterIndex + 1}.{recipeIndex + 1} — {recipe.title}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>

      {chapters.map((chapter, chapterIndex) => (
        <div key={`${chapter.title}-${chapterIndex}`} className="print-page mt-8 print:mt-0">
          <div className="rounded-[2rem] border border-line bg-elevated/40 p-6 print:rounded-none print:border-0 print:bg-white">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-caramel">الفصل {chapterIndex + 1}</p>
            <h2 className="mt-1 font-display text-3xl font-extrabold">{chapter.title}</h2>
            {chapter.description && <p className="mt-2 text-sm leading-relaxed text-muted">{chapter.description}</p>}
          </div>

          {chapter.recipes.map((recipe, recipeIndex) => (
            <article
              key={recipe.id}
              className="print-page mt-6 rounded-[2rem] border border-line bg-surface p-6 print:mt-0 print:rounded-none print:border-0 print:bg-white"
            >
              <header className="border-b border-line pb-3 print:border-black/30">
                <p className="text-[0.7rem] font-bold text-caramel">
                  {chapterIndex + 1}.{recipeIndex + 1} — {CATEGORY_MAP[recipe.category]?.label}
                </p>
                <h3 className="mt-1 font-display text-2xl font-extrabold">{recipe.title}</h3>
                <p className="mt-1 text-xs text-muted">
                  {formatDurationShort(recipe.prepMinutes + recipe.cookMinutes)} · {recipe.servings} أفراد ·{' '}
                  {DIFFICULTY_LABELS[recipe.difficulty]}
                </p>
              </header>

              {recipe.description && <p className="mt-3 text-sm leading-relaxed">{recipe.description}</p>}

              <div className="mt-4 grid gap-5 sm:grid-cols-[1fr_1.5fr] print:grid-cols-[1fr_1.5fr]">
                <section className="print-avoid-break">
                  <h4 className="text-sm font-bold">المقادير</h4>
                  <ul className="mt-2 space-y-1 text-[0.8rem] leading-relaxed">
                    {recipe.ingredients.map((ingredient) => (
                      <li key={ingredient.id} className="flex gap-1.5">
                        <span aria-hidden>•</span>
                        <span>
                          {ingredient.amount !== undefined && (
                            <span className="font-semibold">
                              {ingredient.amount} {ingredient.unit ?? ''}{' '}
                            </span>
                          )}
                          {ingredient.name}
                          {ingredient.optional && ' (اختياري)'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h4 className="text-sm font-bold">الخطوات</h4>
                  <ol className="mt-2 space-y-2 text-[0.8rem] leading-relaxed">
                    {recipe.steps.map((step, index) => (
                      <li key={step.id} className="flex gap-2">
                        <span className="font-bold text-caramel">{index + 1}.</span>
                        <span>{step.text}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>

              {recipe.tips.length > 0 && (
                <section className="print-avoid-break mt-4 rounded-xl border border-line/70 bg-elevated/40 p-3 print:bg-white">
                  <h4 className="text-xs font-bold">نصائح</h4>
                  <ul className="mt-1 space-y-0.5 text-[0.75rem] leading-relaxed">
                    {recipe.tips.map((tip) => (
                      <li key={tip}>• {tip}</li>
                    ))}
                  </ul>
                </section>
              )}
            </article>
          ))}
        </div>
      ))}

      <footer className="print-page mt-8 flex min-h-[16cm] flex-col items-center justify-center text-center print:mt-0">
        <BrandMark className="h-14 w-14" />
        <p className="mt-4 font-display text-xl font-bold">فزعة أخوك</p>
        <p className="mt-1 text-sm text-muted">لا تشيلي همّ المطبخ.. فزعة أخوك معك خطوة بخطوة.</p>
        <p className="mt-6 text-[0.7rem] text-muted">طُبع من كتاب العائلة على جهازكم — {generated}</p>
      </footer>
    </div>
  );
}

export function CookbookPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const collections = useCollections();
  const recipes = useRecipes();
  const ratings = useRecipeRatings();
  const isPrint = searchParams.get('print') === '1';
  const selectedId = searchParams.get('collection');
  const selected = (collections ?? []).find((collection) => collection.id === selectedId) ?? null;
  useDocumentTitle(isPrint ? 'معاينة الطباعة' : 'كتاب العائلة');

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CollectionDraft>(EMPTY_DRAFT);
  const [editBusy, setEditBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [recipeQuery, setRecipeQuery] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes]);
  const covers = useMemo(
    () => Array.from(new Set(recipes.map((recipe) => recipe.image).filter(Boolean))),
    [recipes],
  );

  const selectedRecipes = useMemo(
    () =>
      (selected?.recipeIds ?? [])
        .map((id) => recipeMap.get(id))
        .filter((recipe): recipe is Recipe => Boolean(recipe)),
    [selected, recipeMap],
  );

  const availableRecipes = useMemo(() => {
    const existing = new Set(selected?.recipeIds ?? []);
    const query = recipeQuery.trim();
    return recipes
      .filter((recipe) => !existing.has(recipe.id))
      .filter((recipe) => !query || recipe.title.includes(query) || recipe.ingredients.some((i) => i.name.includes(query)));
  }, [recipes, selected, recipeQuery]);

  const setSelected = (id: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('collection', id);
    else next.delete('collection');
    setSearchParams(next);
  };

  const openCreate = () => {
    setEditId(null);
    setDraft(EMPTY_DRAFT);
    setEditOpen(true);
  };

  const openEdit = (collection: CookbookCollection, event: React.MouseEvent) => {
    event.stopPropagation();
    setEditId(collection.id);
    setDraft({
      title: collection.title,
      description: collection.description,
      cover: collection.cover ?? '',
    });
    setEditOpen(true);
  };

  const saveDraft = async () => {
    if (!draft.title.trim()) {
      toastError('اكتبي اسم الفصل');
      return;
    }
    setEditBusy(true);
    try {
      const timestamp = nowIso();
      if (editId) {
        const existing = (collections ?? []).find((collection) => collection.id === editId);
        if (!existing) return;
        await saveCollection({
          ...existing,
          title: draft.title.trim(),
          description: draft.description.trim(),
          cover: draft.cover || undefined,
        });
        toastSuccess('تمام، حفظنا تعديل الفصل');
      } else {
        const id = uid('col');
        await saveCollection({
          id,
          title: draft.title.trim(),
          description: draft.description.trim(),
          cover: draft.cover || undefined,
          recipeIds: [],
          createdAt: timestamp,
          updatedAt: timestamp,
        });
        toastSuccess('تمام يا أحلى أخت، صار عندك فصل جديد', 'ابدئي بإضافة الوصفات اللي تحبينها.');
        setSelected(id);
      }
      setEditOpen(false);
    } catch {
      toastError('تعذّر حفظ الفصل');
    } finally {
      setEditBusy(false);
    }
  };

  const removeCollection = async (collection: CookbookCollection) => {
    const ok = await confirmDialog({
      title: 'حذف الفصل؟',
      description: `بنحذف «${collection.title}» من كتاب العائلة. الوصفات نفسها ما تنحذف.`,
      confirmLabel: 'احذف الفصل',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteCollection(collection.id);
      if (selected?.id === collection.id) setSelected(null);
      toastSuccess('انحذف الفصل');
    } catch {
      toastError('تعذّر حذف الفصل');
    }
  };

  const openAddRecipes = () => {
    setRecipeQuery('');
    setPicked(new Set());
    setAddOpen(true);
  };

  const togglePick = (id: string) => {
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addPicked = async () => {
    if (!selected || !picked.size) return;
    setBusy(true);
    try {
      await saveCollection({ ...selected, recipeIds: [...selected.recipeIds, ...picked] });
      toastSuccess('أضفنا الوصفات للفصل', `${picked.size} وصفة.`);
      setAddOpen(false);
      setPicked(new Set());
    } catch {
      toastError('تعذّرت إضافة الوصفات');
    } finally {
      setBusy(false);
    }
  };

  const moveRecipe = async (index: number, direction: -1 | 1) => {
    if (!selected) return;
    const ids = [...selected.recipeIds];
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await saveCollection({ ...selected, recipeIds: ids });
    } catch {
      toastError('تعذّر ترتيب الوصفات');
    }
  };

  const removeRecipe = async (recipe: Recipe) => {
    if (!selected) return;
    try {
      await saveCollection({
        ...selected,
        recipeIds: selected.recipeIds.filter((id) => id !== recipe.id),
      });
      toastSuccess('انحذفت من الفصل', recipe.title);
    } catch {
      toastError('تعذّر حذف الوصفة');
    }
  };

  const chapters = useMemo(() => {
    const list = selected ? [selected] : collections ?? [];
    return chaptersFor(list, recipeMap);
  }, [selected, collections, recipeMap]);

  if (isPrint) {
    return (
      <div className="bg-cream">
        <div className="no-print sticky top-0 z-10 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-display text-lg font-bold">معاينة كتاب العائلة</p>
              <p className="text-xs text-muted">اختر «حفظ كـ PDF» من نافذة الطباعة، أو أرسله للطابعة.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => window.print()} icon={<Printer className="h-4 w-4" />}>
                اطبع / احفظ PDF
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete('print');
                  setSearchParams(next);
                }}
                icon={<ArrowRight className="h-4 w-4" />}
              >
                رجوع للكتاب
              </Button>
            </div>
          </div>
        </div>
        {chapters.length === 0 ? (
          <div className="mx-auto max-w-3xl px-4 py-12 text-center">
            <EmptyState
              icon={<BookOpen className="h-7 w-7" />}
              title="ما فيه وصفات للطباعة"
              description="أضف وصفات لفصل من كتاب العائلة أولاً."
              action={<Button onClick={() => setSelected(null)}>رجوع</Button>}
            />
          </div>
        ) : (
          <CookbookPrint chapters={chapters} single={Boolean(selected)} />
        )}
      </div>
    );
  }

  return (
    <div className="page-container">
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-[linear-gradient(135deg,#EFE3CF,#FFF8EF_55%,#F6E4D4)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#332b1f,#191714_55%,#33261d)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge tone="brand" className="gap-1.5">
              <BookOpen className="h-3.5 w-3.5" /> كتاب العائلة
            </Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">اجمع وصفاتكم في كتاب يبقى</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              رتّب الوصفات في فصول، أضف غلافاً ووصفاً، واطبع الكتاب أو احفظه PDF. مناسب للعزائم والهدايا وللأجيال الجاية.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
              فصل جديد
            </Button>
            {(collections ?? []).length > 0 && (
              <Link
                to={`/cookbook?print=1${selected ? `&collection=${selected.id}` : ''}`}
                className="inline-flex h-11 items-center gap-2 rounded-2xl border border-line bg-surface px-5 text-sm font-semibold transition hover:border-caramel"
              >
                <Printer className="h-4 w-4" /> معاينة الطباعة
              </Link>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-surface/70 p-3 backdrop-blur">
            <p className="text-[0.7rem] text-muted">فصول الكتاب</p>
            <p className="mt-0.5 text-xl font-extrabold">{(collections ?? []).length}</p>
          </div>
          <div className="rounded-2xl bg-surface/70 p-3 backdrop-blur">
            <p className="text-[0.7rem] text-muted">وصفات مجمّعة</p>
            <p className="mt-0.5 text-xl font-extrabold">
              {(collections ?? []).reduce((total, collection) => total + collection.recipeIds.length, 0)}
            </p>
          </div>
          <div className="rounded-2xl bg-surface/70 p-3 backdrop-blur">
            <p className="text-[0.7rem] text-muted">وصفات العائلة</p>
            <p className="mt-0.5 text-xl font-extrabold">{recipes.filter((recipe) => !recipe.isSample).length}</p>
          </div>
        </div>
      </section>

      {(collections ?? []).length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<BookOpen className="h-7 w-7" />}
            title="كتاب العائلة فاضي"
            description="أنشئ أول فصل، مثلاً «أكلات أمي» أو «حلويات العيد»، وبعدها أضف الوصفات اللي تحبها. تقدر تطبعه أو تحفظه PDF."
            action={
              <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
                أنشئ أول فصل
              </Button>
            }
          />
        </div>
      ) : selected ? (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mb-4 inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-semibold text-muted transition hover:text-ink"
          >
            <ArrowRight className="h-4 w-4" /> كل الفصول
          </button>

          <div className="surface-card overflow-hidden">
            <div className="relative h-44 bg-elevated sm:h-56">
              <ImageWithFallback
                src={selected.cover ?? selectedRecipes[0]?.image}
                alt={selected.title}
                className="h-full w-full"
                imgClassName="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#241a12]/80 via-[#241a12]/20 to-transparent" />
              <div className="absolute bottom-4 start-4 end-4">
                <p className="text-xs font-bold text-[#F5D7C5]">فصل من كتاب العائلة</p>
                <h2 className="mt-1 font-display text-3xl font-extrabold text-white">{selected.title}</h2>
                {selected.description && <p className="mt-1 max-w-2xl text-sm text-white/80">{selected.description}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 p-3 sm:p-4">
              <Button onClick={openAddRecipes} icon={<Plus className="h-4 w-4" />}>
                أضف وصفات
              </Button>
              <Link
                to={`/cookbook?print=1&collection=${selected.id}`}
                className="inline-flex h-11 items-center gap-2 rounded-2xl border border-line bg-surface px-4 text-sm font-semibold transition hover:border-caramel"
              >
                <Printer className="h-4 w-4" /> طباعة / PDF
              </Link>
              <Button
                variant="secondary"
                onClick={(event) => openEdit(selected, event)}
                icon={<Pencil className="h-4 w-4" />}
              >
                تعديل الفصل
              </Button>
              <Button
                variant="ghost"
                onClick={() => void removeCollection(selected)}
                icon={<Trash2 className="h-4 w-4" />}
              >
                حذف الفصل
              </Button>
              <span className="ms-auto text-xs text-muted">{selectedRecipes.length} وصفة</span>
            </div>
          </div>

          {selectedRecipes.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={<FileText className="h-7 w-7" />}
                title="الفصل فاضي"
                description="أضف وصفات من كتاب العائلة، ورتّبها بالأسهم. تقدر تطبع الفصل بعد ما تجهّزه."
                action={
                  <Button onClick={openAddRecipes} icon={<Plus className="h-4 w-4" />}>
                    أضف وصفات
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {selectedRecipes.map((recipe, index) => (
                <article key={recipe.id} className="surface-card flex items-center gap-3 p-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-elevated text-xs font-extrabold text-muted">
                    {index + 1}
                  </span>
                  <ImageWithFallback src={recipe.image} alt={recipe.title} className="h-16 w-20 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/recipes/${recipe.id}`} className="line-clamp-1 font-bold hover:text-brand">
                      {recipe.title}
                    </Link>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.7rem] text-muted">
                      <span>{CATEGORY_MAP[recipe.category]?.label}</span>
                      <span>·</span>
                      <span>{formatDurationShort(recipe.prepMinutes + recipe.cookMinutes)}</span>
                      {ratings.get(recipe.id)?.count ? (
                        <>
                          <span>·</span>
                          <span>
                            ★ {ratings.get(recipe.id)?.average.toFixed(1)} ({ratings.get(recipe.id)?.count})
                          </span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => void moveRecipe(index, -1)}
                      disabled={index === 0}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-peach/50 hover:text-ink disabled:opacity-30 dark:hover:bg-elevated"
                      aria-label={`تقديم ${recipe.title}`}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveRecipe(index, 1)}
                      disabled={index === selectedRecipes.length - 1}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-peach/50 hover:text-ink disabled:opacity-30 dark:hover:bg-elevated"
                      aria-label={`تأخير ${recipe.title}`}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeRecipe(recipe)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-[#F5DBD6] hover:text-danger dark:hover:bg-[#3D2825]"
                      aria-label={`إزالة ${recipe.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <SectionHeading
            className="mt-8"
            eyebrow="فصول الكتاب"
            title="اختر فصل وابدأ الترتيب"
            description="كل فصل يجمع وصفات بموضوع واحد، وله غلاف ووصف اختياري."
            action={
              <Link
                to="/cookbook?print=1"
                className="hidden items-center gap-1 text-sm font-bold text-brand sm:flex"
              >
                طباعة الكتاب كامل <ArrowLeft className="h-4 w-4" />
              </Link>
            }
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(collections ?? []).map((collection) => {
              const cover = collection.cover ?? recipeMap.get(collection.recipeIds[0] ?? '')?.image;
              const count = collection.recipeIds.filter((id) => recipeMap.has(id)).length;
              return (
                <article key={collection.id} className="surface-card hover-lift group overflow-hidden">
                  <button type="button" onClick={() => setSelected(collection.id)} className="block w-full text-start">
                    <ImageWithFallback
                      src={cover}
                      alt={collection.title}
                      className="aspect-[16/10] w-full"
                      imgClassName="transition duration-700 group-hover:scale-105"
                      fallbackLabel={collection.title}
                    />
                    <div className="p-4">
                      <h3 className="font-display text-lg font-bold transition group-hover:text-brand">{collection.title}</h3>
                      <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-muted">
                        {collection.description || 'فصل من كتاب العائلة — أضف وصفاتك المفضلة.'}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-caramel">{count} وصفة</p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 border-t border-line/70 px-3 py-2">
                    <Button size="sm" variant="ghost" onClick={(event) => openEdit(collection, event)} icon={<Pencil className="h-3.5 w-3.5" />}>
                      تعديل
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void removeCollection(collection)}
                      icon={<Trash2 className="h-3.5 w-3.5" />}
                    >
                      حذف
                    </Button>
                    <Link
                      to={`/cookbook?print=1&collection=${collection.id}`}
                      className="ms-auto inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-brand transition hover:bg-peach/50 dark:hover:bg-elevated"
                    >
                      <Printer className="h-3.5 w-3.5" /> طباعة
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <div className="mt-8 rounded-2xl border border-line/70 bg-elevated/40 p-4 text-sm leading-relaxed text-muted">
        <p className="font-bold text-ink">الطباعة و PDF</p>
        <p className="mt-1">
          اضغط «طباعة / PDF»، وفي نافذة الطباعة اختر «حفظ كـ PDF». التنسيق محسّن لمقاس A4، مع غلاف وفهرس وصفحات
          مستقلة لكل وصفة. صور الوصفات الأساسية للتوضيح فقط.
        </p>
      </div>

      {/* Hidden print layout used by direct window.print from this page. */}
      {chapters.length > 0 && (
        <div className="print-only">
          <CookbookPrint chapters={chapters} single={Boolean(selected)} />
        </div>
      )}

      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={editId ? 'تعديل الفصل' : 'فصل جديد في كتاب العائلة'}
        description="سمّيه باسم واضح، واكتبي وصفاً قصيراً، واختاري غلافاً من صور الوصفات."
        footer={
          <div className="flex gap-2">
            <Button onClick={() => void saveDraft()} loading={editBusy}>
              {editId ? 'احفظ التعديل' : 'أنشئ الفصل'}
            </Button>
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              إلغاء
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="اسم الفصل" htmlFor="collection-title" required>
            <TextInput
              id="collection-title"
              value={draft.title}
              onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
              placeholder="مثلاً: أكلات أمي"
              maxLength={100}
              data-autofocus
            />
          </Field>
          <Field label="وصف الفصل" htmlFor="collection-description">
            <TextArea
              id="collection-description"
              value={draft.description}
              onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
              placeholder="شنو يميز هذا الفصل؟"
              rows={3}
              maxLength={500}
            />
          </Field>
          <Field label="غلاف الفصل" htmlFor="collection-cover" hint="اختياري — لو ما اخترت، نستخدم صورة أول وصفة.">
            <Select
              id="collection-cover"
              value={draft.cover}
              onChange={(event) => setDraft((current) => ({ ...current, cover: event.target.value }))}
            >
              <option value="">بدون غلاف محدد</option>
              {covers.map((cover) => (
                <option key={cover} value={cover}>
                  صورة {cover.replace('/images/', '').replace('.jpg', '')}
                </option>
              ))}
            </Select>
          </Field>
          {draft.cover && (
            <ImageWithFallback src={draft.cover} alt="معاينة الغلاف" className="aspect-[16/9] w-full rounded-2xl" />
          )}
        </div>
      </Dialog>

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="أضف وصفات للفصل"
        description="اختر وصفة أو أكثر. تقدر ترتّبها بعد الإضافة."
        size="lg"
        footer={
          <div className="flex gap-2">
            <Button onClick={() => void addPicked()} loading={busy} disabled={!picked.size} icon={<Check className="h-4 w-4" />}>
              أضف {picked.size ? `(${picked.size})` : ''}
            </Button>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              إلغاء
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <TextInput
              value={recipeQuery}
              onChange={(event) => setRecipeQuery(event.target.value)}
              placeholder="دوّر باسم الوصفة أو المكوّن…"
              className="ps-10"
              aria-label="البحث في الوصفات المتاحة"
            />
          </div>
          {availableRecipes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-5 py-8 text-center text-sm text-muted">
              ما فيه وصفات متاحة مطابقة.
            </div>
          ) : (
            <ul className="max-h-[50vh] space-y-1 overflow-y-auto pe-1">
              {availableRecipes.map((recipe) => {
                const active = picked.has(recipe.id);
                return (
                  <li key={recipe.id}>
                    <button
                      type="button"
                      onClick={() => togglePick(recipe.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl border p-2 text-start transition',
                        active ? 'border-brand bg-peach/40 dark:bg-elevated' : 'border-line/70 hover:border-caramel',
                      )}
                    >
                      <span
                        className={cn(
                          'grid h-5 w-5 shrink-0 place-items-center rounded-md border',
                          active ? 'border-brand bg-brand text-[#fff8ef] dark:text-[#221a13]' : 'border-line',
                        )}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <ImageWithFallback src={recipe.image} alt={recipe.title} className="h-10 w-12 shrink-0 rounded-lg" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{recipe.title}</span>
                        <span className="block truncate text-[0.7rem] text-muted">
                          {CATEGORY_MAP[recipe.category]?.label} · {formatDurationShort(recipe.prepMinutes + recipe.cookMinutes)}
                        </span>
                      </span>
                      {!recipe.isSample && <Badge tone="brand">عائلية</Badge>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Dialog>

      <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
        <Link to="/recipes" className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 font-bold text-brand transition hover:bg-peach/50 dark:hover:bg-elevated">
          <UtensilsCrossed className="h-4 w-4" /> تصفّح الوصفات
        </Link>
        <Link to="/favorites" className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 font-bold text-brand transition hover:bg-peach/50 dark:hover:bg-elevated">
          <BookOpen className="h-4 w-4" /> المفضلة
        </Link>
      </div>
    </div>
  );
}

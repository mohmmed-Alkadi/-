import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  Camera,
  Download,
  ImagePlus,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { JournalEntry } from '@/types';
import { useJournalEntries, useRecipes } from '@/hooks/useLibrary';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import {
  addJournalEntry,
  deleteJournalEntry,
  updateJournalEntry,
} from '@/services/repository';
import { confirmDialog, toastError, toastSuccess } from '@/store/feedbackStore';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Select, TextArea, TextInput } from '@/components/ui/Form';
import { EmptyState, ImageWithFallback } from '@/components/ui/Feedback';
import { StarRating } from '@/components/ui/StarRating';
import { Badge } from '@/components/ui/Badge';
import { resizeImageFile } from '@/utils/image';
import { formatDateAr, formatDateShort } from '@/utils/arabic';
import { downloadBlob, toDateKey } from '@/utils/helpers';

interface JournalDraft {
  recipeId: string;
  recipeTitle: string;
  date: string;
  rating: number;
  notes: string;
  whatWorked: string;
  whatFailed: string;
  modifications: string;
  photo: string;
}

const emptyDraft = (): JournalDraft => ({
  recipeId: '',
  recipeTitle: '',
  date: toDateKey(new Date()),
  rating: 0,
  notes: '',
  whatWorked: '',
  whatFailed: '',
  modifications: '',
  photo: '',
});

function entryToDraft(entry: JournalEntry): JournalDraft {
  return {
    recipeId: entry.recipeId ?? '',
    recipeTitle: entry.recipeTitle,
    date: entry.date,
    rating: entry.rating,
    notes: entry.notes,
    whatWorked: entry.whatWorked,
    whatFailed: entry.whatFailed,
    modifications: entry.modifications,
    photo: entry.photo ?? '',
  };
}

export function JournalPage() {
  useDocumentTitle('دفتر الطبخ');
  const entries = useJournalEntries();
  const recipes = useRecipes();
  const [searchParams, setSearchParams] = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [recipeFilter, setRecipeFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [draft, setDraft] = useState<JournalDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState('');

  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes]);
  const usedRecipes = useMemo(
    () => recipes.filter((recipe) => (entries ?? []).some((entry) => entry.recipeId === recipe.id)),
    [recipes, entries],
  );

  useEffect(() => {
    const fromQuery = searchParams.get('recipe');
    if (fromQuery) setRecipeFilter(fromQuery);
  }, [searchParams]);

  const filtered = useMemo(() => {
    const query = search.trim();
    return (entries ?? []).filter((entry) => {
      if (recipeFilter === 'none' && entry.recipeId) return false;
      if (recipeFilter !== 'all' && recipeFilter !== 'none' && entry.recipeId !== recipeFilter) return false;
      if (!query) return true;
      return [
        entry.recipeTitle,
        entry.notes,
        entry.whatWorked,
        entry.whatFailed,
        entry.modifications,
      ].some((text) => text.includes(query));
    });
  }, [entries, recipeFilter, search]);

  const stats = useMemo(() => {
    const all = entries ?? [];
    const rated = all.filter((entry) => entry.rating > 0);
    const average = rated.length
      ? rated.reduce((total, entry) => total + entry.rating, 0) / rated.length
      : 0;
    const uniqueRecipes = new Set(all.map((entry) => entry.recipeId).filter(Boolean)).size;
    return { total: all.length, average, rated: rated.length, uniqueRecipes };
  }, [entries]);

  const clearFilter = () => {
    setRecipeFilter('all');
    setSearch('');
    if (searchParams.get('recipe')) {
      const next = new URLSearchParams(searchParams);
      next.delete('recipe');
      setSearchParams(next, { replace: true });
    }
  };

  const openAdd = () => {
    const base = emptyDraft();
    if (recipeFilter !== 'all' && recipeFilter !== 'none') {
      const recipe = recipeMap.get(recipeFilter);
      base.recipeId = recipeFilter;
      base.recipeTitle = recipe?.title ?? '';
    }
    setEditing(null);
    setDraft(base);
    setError('');
    setDialogOpen(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setDraft(entryToDraft(entry));
    setError('');
    setDialogOpen(true);
  };

  const onRecipeChange = (value: string) => {
    const recipe = recipeMap.get(value);
    setDraft((current) => ({
      ...current,
      recipeId: value,
      recipeTitle: recipe ? recipe.title : value ? current.recipeTitle : '',
    }));
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await resizeImageFile(file, { maxWidth: 1000, maxHeight: 1000, quality: 0.78 });
      setDraft((current) => ({ ...current, photo: dataUrl }));
      toastSuccess('جهّزنا الصورة', 'تنحفظ داخل دفترك على هذا الجهاز فقط.');
    } catch (cause) {
      toastError('تعذّرت معالجة الصورة', cause instanceof Error ? cause.message : undefined);
    } finally {
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const saveEntry = async () => {
    const title = draft.recipeId
      ? recipeMap.get(draft.recipeId)?.title ?? draft.recipeTitle.trim()
      : draft.recipeTitle.trim();
    if (!title) {
      setError('اكتب اسم الطبق أو اختر وصفة.');
      return;
    }
    if (!draft.rating) {
      setError('اختر تقييماً من ١ إلى ٥ نجوم.');
      return;
    }
    if (!draft.date) {
      setError('اختر تاريخ التجربة.');
      return;
    }
    setError('');
    setSaving(true);
    const payload = {
      recipeId: draft.recipeId || undefined,
      recipeTitle: title,
      date: draft.date,
      rating: draft.rating,
      notes: draft.notes.trim(),
      whatWorked: draft.whatWorked.trim(),
      whatFailed: draft.whatFailed.trim(),
      modifications: draft.modifications.trim(),
      photo: draft.photo || undefined,
    };
    try {
      if (editing) {
        await updateJournalEntry(editing.id, payload);
        toastSuccess('تمام، حفظنا تعديل تجربتك');
      } else {
        await addJournalEntry(payload);
        toastSuccess('انضافت تجربتك للدفتر', 'ملاحظاتك تنحفظ على جهازك، وترجعين لها أي وقت.');
      }
      setDialogOpen(false);
      setEditing(null);
      setDraft(emptyDraft());
    } catch {
      toastError('تعذّر حفظ التجربة');
    } finally {
      setSaving(false);
    }
  };

  const removeEntry = async (entry: JournalEntry) => {
    const ok = await confirmDialog({
      title: 'حذف التجربة؟',
      description: `بنحذف تجربة «${entry.recipeTitle}» من دفترك. ما ينفع التراجع.`,
      confirmLabel: 'احذف التجربة',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteJournalEntry(entry.id);
      toastSuccess('انحذفت التجربة');
    } catch {
      toastError('تعذّر حذف التجربة');
    }
  };

  const exportJournal = () => {
    const all = entries ?? [];
    const lines = ['دفتر طبخ العائلة — فزعة أخوك', `عدد التجارب: ${all.length}`, ''];
    for (const entry of all) {
      lines.push(`■ ${entry.recipeTitle} — ${formatDateAr(entry.date)}`);
      if (entry.rating) lines.push(`التقييم: ${entry.rating} من ٥`);
      if (entry.notes) lines.push(`ملاحظات: ${entry.notes}`);
      if (entry.whatWorked) lines.push(`نجح: ${entry.whatWorked}`);
      if (entry.whatFailed) lines.push(`ما نجح: ${entry.whatFailed}`);
      if (entry.modifications) lines.push(`التعديلات: ${entry.modifications}`);
      lines.push('');
    }
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }), 'دفتر-الطبخ.txt');
    toastSuccess('نزّلنا دفترك', 'تقدر تحتفظ فيه أو تشاركه مع العائلة.');
  };

  return (
    <div className="page-container">
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-[linear-gradient(135deg,#F7DDD9,#FFF8EF_55%,#F8EACB)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#3D2825,#191714_55%,#332b1f)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge tone="danger" className="gap-1.5">
              <NotebookPen className="h-3.5 w-3.5" /> دفتر الطبخ
            </Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">لكل طبخة قصة تستاهل تنكتب</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              سجّل تجارب العائلة: وش نجح، وش احتاج تعديل، والتقييم الحقيقي. كل تجربة تبقى على جهازك، وتغذّي تقييمات
              الوصفات في كتاب العائلة.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button onClick={openAdd} icon={<Plus className="h-4 w-4" />}>
              سجّل تجربة
            </Button>
            <Button
              variant="secondary"
              onClick={exportJournal}
              disabled={!stats.total}
              icon={<Download className="h-4 w-4" />}
            >
              تصدير الدفتر
            </Button>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-2xl bg-surface/70 p-3 backdrop-blur">
            <dt className="text-[0.7rem] text-muted">تجارب مسجّلة</dt>
            <dd className="mt-0.5 text-xl font-extrabold">{stats.total}</dd>
          </div>
          <div className="rounded-2xl bg-surface/70 p-3 backdrop-blur">
            <dt className="text-[0.7rem] text-muted">متوسط التقييم</dt>
            <dd className="mt-0.5 flex items-baseline gap-1 text-xl font-extrabold">
              {stats.average ? stats.average.toFixed(1) : '—'}
              {stats.average > 0 && <Star className="h-4 w-4 fill-[#D9A441] text-[#D9A441]" />}
            </dd>
          </div>
          <div className="rounded-2xl bg-surface/70 p-3 backdrop-blur">
            <dt className="text-[0.7rem] text-muted">وصفات مجرّبة</dt>
            <dd className="mt-0.5 text-xl font-extrabold">{stats.uniqueRecipes}</dd>
          </div>
          <div className="rounded-2xl bg-surface/70 p-3 backdrop-blur">
            <dt className="text-[0.7rem] text-muted">آخر تجربة</dt>
            <dd className="mt-0.5 text-sm font-bold">
              {(entries ?? [])[0] ? formatDateShort((entries ?? [])[0].date) : '—'}
            </dd>
          </div>
        </dl>
      </section>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <TextInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="دوّر في دفترك…"
            className="h-11 ps-10 text-sm"
            aria-label="البحث في دفتر الطبخ"
          />
        </div>
        <Select
          value={recipeFilter}
          onChange={(event) => setRecipeFilter(event.target.value)}
          className="h-11 w-auto min-w-[11rem] py-1 text-sm"
          aria-label="فلترة حسب الوصفة"
        >
          <option value="all">كل الوصفات</option>
          <option value="none">تجارب بدون وصفة</option>
          {usedRecipes.map((recipe) => (
            <option key={recipe.id} value={recipe.id}>
              {recipe.title}
            </option>
          ))}
        </Select>
        {(recipeFilter !== 'all' || search) && (
          <button type="button" onClick={clearFilter} className="inline-flex items-center gap-1 text-xs font-bold text-brand">
            <X className="h-3.5 w-3.5" /> مسح الفلاتر
          </button>
        )}
      </div>

      {(entries ?? []).length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<NotebookPen className="h-7 w-7" />}
            title="دفترك لسا فاضي"
            description="بعد أول طبخة، ارجع هنا وسجّل وش صار: الطعم، القوام، والتعديل اللي بتسويه المرة الجاية. هذي الملاحظات تصير أغلى من أي وصفة."
            action={
              <Button onClick={openAdd} icon={<Plus className="h-4 w-4" />}>
                سجّل أول تجربة
              </Button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line px-5 py-10 text-center">
          <p className="font-bold">ما لقينا تجربة مطابقة</p>
          <p className="mt-1 text-sm text-muted">جرّب كلمة ثانية أو ارجع لعرض كل التجارب.</p>
          <Button variant="secondary" className="mt-4" onClick={clearFilter}>
            عرض كل التجارب
          </Button>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {filtered.map((entry) => {
            const recipe = entry.recipeId ? recipeMap.get(entry.recipeId) : undefined;
            return (
              <article key={entry.id} className="surface-card overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
                  {entry.photo ? (
                    <ImageWithFallback
                      src={entry.photo}
                      alt={`صورة تجربة ${entry.recipeTitle}`}
                      className="h-40 w-full shrink-0 rounded-2xl sm:h-36 sm:w-44"
                      imgClassName="object-cover"
                    />
                  ) : (
                    <div className="hidden h-36 w-40 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#F7DDD9,#F8EACB)] text-brand sm:grid dark:bg-[linear-gradient(135deg,#3D2825,#332b1f)]">
                      <Camera className="h-8 w-8 opacity-60" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        {recipe ? (
                          <Link to={`/recipes/${recipe.id}`} className="font-display text-xl font-bold hover:text-brand">
                            {entry.recipeTitle}
                          </Link>
                        ) : (
                          <h2 className="font-display text-xl font-bold">{entry.recipeTitle}</h2>
                        )}
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3.5 w-3.5" /> {formatDateAr(entry.date)}
                          </span>
                          {recipe && (
                            <span className="inline-flex items-center gap-1">
                              <UtensilsCrossed className="h-3.5 w-3.5" /> {recipe.title}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" onClick={() => openEdit(entry)} aria-label="تعديل التجربة">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => void removeEntry(entry)}
                          aria-label="حذف التجربة"
                        >
                          <Trash2 className="h-4 w-4 text-danger" />
                        </Button>
                      </div>
                    </div>

                    {entry.rating > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <StarRating value={entry.rating} readOnly size="sm" />
                        <span className="text-xs font-bold text-muted">{entry.rating} / ٥</span>
                      </div>
                    )}

                    {entry.notes && (
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted">{entry.notes}</p>
                    )}

                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      {entry.whatWorked && (
                        <div className="rounded-xl bg-[#E5EEDC]/70 p-2.5 dark:bg-[#2F3B29]/70">
                          <p className="text-[0.68rem] font-bold text-[#48603A] dark:text-[#C4D9B4]">✓ وش نجح</p>
                          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">{entry.whatWorked}</p>
                        </div>
                      )}
                      {entry.whatFailed && (
                        <div className="rounded-xl bg-[#F5DBD6]/70 p-2.5 dark:bg-[#3D2825]/70">
                          <p className="text-[0.68rem] font-bold text-[#864036] dark:text-[#EEB8AD]">✕ وش ما نجح</p>
                          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">{entry.whatFailed}</p>
                        </div>
                      )}
                      {entry.modifications && (
                        <div className="rounded-xl bg-[#F7E7CC]/70 p-2.5 dark:bg-[#3B3221]/70">
                          <p className="text-[0.68rem] font-bold text-[#7A5A24] dark:text-[#E7C98C]">✎ تعديلات المرة الجاية</p>
                          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">{entry.modifications}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? 'تعديل التجربة' : 'تجربة طبخ جديدة'}
        description="سجّل اللي صار فعلاً — هذا اللي يساعد العائلة تتعلّم وتكرر النجاح."
        size="lg"
        footer={
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void saveEntry()} loading={saving} icon={<NotebookPen className="h-4 w-4" />}>
              {editing ? 'احفظ التعديل' : 'احفظ التجربة'}
            </Button>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              إلغاء
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="الوصفة" htmlFor="journal-recipe" hint="اختر وصفة من كتاب العائلة، أو اكتب اسم أي طبق جربته.">
            <Select id="journal-recipe" value={draft.recipeId} onChange={(event) => onRecipeChange(event.target.value)}>
              <option value="">بدون وصفة محددة</option>
              {recipes.map((recipe) => (
                <option key={recipe.id} value={recipe.id}>
                  {recipe.title}
                </option>
              ))}
            </Select>
          </Field>

          {!draft.recipeId && (
            <Field label="اسم الطبق" htmlFor="journal-title" required>
              <TextInput
                id="journal-title"
                value={draft.recipeTitle}
                onChange={(event) => setDraft((current) => ({ ...current, recipeTitle: event.target.value }))}
                placeholder="مثلاً: كبسة الدجاج"
                maxLength={120}
                data-autofocus
              />
            </Field>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="تاريخ التجربة" htmlFor="journal-date" required>
              <TextInput
                id="journal-date"
                type="date"
                value={draft.date}
                onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))}
              />
            </Field>
            <Field label="التقييم" required>
              <div className="flex h-12 items-center gap-3 rounded-2xl border border-line bg-surface px-4">
                <StarRating
                  value={draft.rating}
                  onChange={(rating) => setDraft((current) => ({ ...current, rating }))}
                  size="lg"
                />
                <span className="text-xs text-muted">{draft.rating ? `${draft.rating} / ٥` : 'اختر التقييم'}</span>
              </div>
            </Field>
          </div>

          <Field label="ملاحظات عامة" htmlFor="journal-notes" hint="الطعم، القوام، ردّة فعل العائلة…">
            <TextArea
              id="journal-notes"
              value={draft.notes}
              onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
              placeholder="مثلاً: الطعم ممتاز، لكن الأرز احتاج ماء أكثر."
              rows={3}
              maxLength={3000}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="وش نجح؟" htmlFor="journal-worked">
              <TextArea
                id="journal-worked"
                value={draft.whatWorked}
                onChange={(event) => setDraft((current) => ({ ...current, whatWorked: event.target.value }))}
                placeholder="مثلاً: التتبيلة كانت متوازنة."
                rows={3}
                maxLength={1500}
              />
            </Field>
            <Field label="وش ما نجح؟" htmlFor="journal-failed">
              <TextArea
                id="journal-failed"
                value={draft.whatFailed}
                onChange={(event) => setDraft((current) => ({ ...current, whatFailed: event.target.value }))}
                placeholder="مثلاً: الفرن كان حار شوي."
                rows={3}
                maxLength={1500}
              />
            </Field>
          </div>

          <Field label="تعديلات المرة الجاية" htmlFor="journal-mods">
            <TextArea
              id="journal-mods"
              value={draft.modifications}
              onChange={(event) => setDraft((current) => ({ ...current, modifications: event.target.value }))}
              placeholder="مثلاً: أقلل السكر ملعقتين، وأخبز ٥ دقائق أقل."
              rows={2}
              maxLength={1500}
            />
          </Field>

          <Field label="صورة التجربة" hint="اختيارية. تنضغط وتنحفظ على جهازك فقط.">
            <div className="flex flex-wrap items-center gap-3">
              {draft.photo ? (
                <div className="relative">
                  <img
                    src={draft.photo}
                    alt="معاينة صورة التجربة"
                    className="h-24 w-32 rounded-2xl border border-line object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setDraft((current) => ({ ...current, photo: '' }))}
                    className="absolute -end-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-danger text-white shadow"
                    aria-label="إزالة الصورة"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={photoBusy}
                  className="flex h-24 w-32 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line bg-elevated/50 text-xs font-semibold text-muted transition hover:border-caramel hover:text-ink"
                >
                  {photoBusy ? <ImagePlus className="h-6 w-6 animate-pulse" /> : <Camera className="h-6 w-6" />}
                  {photoBusy ? 'نجهّز…' : 'أضف صورة'}
                </button>
              )}
              <div className="text-xs leading-relaxed text-muted">
                تقدر تختار صورة من جهازك، وبنصغّرها قبل الحفظ عشان ما تكبر بياناتك.
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => void onPhoto(event.target.files?.[0])}
              aria-label="اختيار صورة التجربة"
            />
          </Field>

          {error && (
            <p className="rounded-xl bg-[#F5DBD6] px-3 py-2 text-sm font-semibold text-[#864036] dark:bg-[#3D2825] dark:text-[#EEB8AD]" role="alert">
              {error}
            </p>
          )}
        </div>
      </Dialog>
    </div>
  );
}

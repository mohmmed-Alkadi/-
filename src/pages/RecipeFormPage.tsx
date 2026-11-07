import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ImagePlus,
  Info,
  Plus,
  Save,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { CategoryId, Difficulty, Ingredient, Recipe, RecipeStep, RecipeVideo as RecipeVideoType } from '@/types';
import { useRecipe } from '@/hooks/useLibrary';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { CATEGORIES, CUISINES, DIETARY_TAGS, DIFFICULTY_LABELS, OCCASIONS } from '@/data/categories';
import { SAMPLE_IMAGES } from '@/app/navigation';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, NumberInput, Select, TextArea, TextInput } from '@/components/ui/Form';
import { ImageWithFallback, EmptyState } from '@/components/ui/Feedback';
import { DictationButton } from '@/components/voice/DictationButton';
import { RecipeVideo } from '@/components/recipe/RecipeVideo';
import { createRecipe, saveRecipe } from '@/services/repository';
import { toastError, toastSuccess } from '@/store/feedbackStore';
import { resizeImageFile } from '@/utils/image';
import { parseNumericInput } from '@/utils/arabic';
import { parseVideoUrl } from '@/utils/video';
import { cn, nowIso, uid } from '@/utils/helpers';
import type { RecipeSource } from '@/types';

interface IngredientDraft {
  id: string;
  name: string;
  amount: string;
  unit: string;
  note: string;
  optional: boolean;
  group: string;
}

interface StepDraft {
  id: string;
  text: string;
  timerMinutes: string;
  tip: string;
}

const BLANK_INGREDIENT = (): IngredientDraft => ({ id: uid('ing'), name: '', amount: '', unit: '', note: '', optional: false, group: '' });
const BLANK_STEP = (): StepDraft => ({ id: uid('step'), text: '', timerMinutes: '', tip: '' });

function StepTextArea({
  value,
  index,
  onChange,
}: {
  value: string;
  index: number;
  onChange: (text: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <TextArea
        ref={ref}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={2}
        placeholder="اكتب الخطوة بوضوح…"
        aria-label={`نص الخطوة ${index + 1}`}
      />
      <DictationButton value={value} onChange={onChange} targetRef={ref} compact />
    </>
  );
}

export function RecipeFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { recipe, loading } = useRecipe(id);
  const isEditing = Boolean(id);
  useDocumentTitle(isEditing ? 'تعديل وصفة' : 'وصفة جديدة');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryId>('main');
  const [cuisine, setCuisine] = useState('عالمي');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [prepMinutes, setPrepMinutes] = useState('15');
  const [cookMinutes, setCookMinutes] = useState('30');
  const [servings, setServings] = useState('4');
  const [image, setImage] = useState('');
  const [author, setAuthor] = useState('');
  const [tags, setTags] = useState('');
  const [equipment, setEquipment] = useState('');
  const [tips, setTips] = useState('');
  const [dietary, setDietary] = useState<string[]>([]);
  const [occasions, setOccasions] = useState<string[]>([]);
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceNote, setSourceNote] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoError, setVideoError] = useState<string | null>(null);
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([BLANK_INGREDIENT()]);
  const [steps, setSteps] = useState<StepDraft[]>([BLANK_STEP()]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const loadedRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const tipsRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isEditing || !recipe || loadedRef.current) return;
    loadedRef.current = true;
    setTitle(recipe.title);
    setDescription(recipe.description);
    setCategory(recipe.category);
    setCuisine(recipe.cuisine ?? 'عالمي');
    setDifficulty(recipe.difficulty);
    setPrepMinutes(String(recipe.prepMinutes));
    setCookMinutes(String(recipe.cookMinutes));
    setServings(String(recipe.servings));
    setImage(recipe.image);
    setAuthor(recipe.author ?? '');
    setTags(recipe.tags.join('، '));
    setEquipment(recipe.equipment.join('\n'));
    setTips(recipe.tips.join('\n'));
    setDietary(recipe.dietary);
    setOccasions(recipe.occasions);
    setSourceName(recipe.source?.name ?? '');
    setSourceUrl(recipe.source?.url ?? '');
    setSourceNote(recipe.source?.note ?? '');
    setVideoUrl(recipe.video?.url ?? '');
    setVideoTitle(recipe.video?.title ?? '');
    setIngredients(
      recipe.ingredients.map((ingredient) => ({
        id: ingredient.id,
        name: ingredient.name,
        amount: ingredient.amount !== undefined ? String(ingredient.amount) : '',
        unit: ingredient.unit ?? '',
        note: ingredient.note ?? '',
        optional: Boolean(ingredient.optional),
        group: ingredient.group ?? '',
      })),
    );
    setSteps(
      recipe.steps.map((step) => ({
        id: step.id,
        text: step.text,
        timerMinutes: step.timerMinutes ? String(step.timerMinutes) : '',
        tip: step.tip ?? '',
      })),
    );
  }, [isEditing, recipe]);

  if (isEditing && !loading && recipe?.isSample) {
    return (
      <div className="page-container">
        <EmptyState
          icon={<Info className="h-7 w-7" />}
          title="الوصفة الأساسية ما تتعدل مباشرة"
          description="افتح الوصفة واضغط «عدّل كنسخة» عشان نحفظ نسخة عائلية قابلة للتعديل، والأصل يبقى كما هو."
          action={
            <Link
              to={`/recipes/${recipe.id}`}
              className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-5 text-sm font-bold text-[#fff8ef] dark:text-[#221a13]"
            >
              <ArrowRight className="h-4 w-4" /> رجوع للوصفة
            </Link>
          }
        />
      </div>
    );
  }

  if (isEditing && !loading && !recipe) {
    return (
      <div className="page-container">
        <EmptyState
          icon={<UtensilsCrossed className="h-7 w-7" />}
          title="الوصفة غير موجودة"
          description="يمكن انحذفت أو الرابط غير صحيح."
          action={
            <Link to="/recipes" className="text-sm font-bold text-brand">
              كل الوصفات
            </Link>
          }
        />
      </div>
    );
  }

  const updateIngredient = (index: number, patch: Partial<IngredientDraft>) => {
    setIngredients((previous) => previous.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const updateStep = (index: number, patch: Partial<StepDraft>) => {
    setSteps((previous) => previous.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const move = <T,>(list: T[], index: number, direction: -1 | 1): T[] => {
    const target = index + direction;
    if (target < 0 || target >= list.length) return list;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  };

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await resizeImageFile(file, { maxWidth: 1280, maxHeight: 960, quality: 0.82 });
      setImage(dataUrl);
      setImagePickerOpen(false);
      toastSuccess('تم تجهيز الصورة', 'انضغطت محلياً وتبقى على جهازك.');
    } catch (error) {
      toastError('تعذّر تجهيز الصورة', error instanceof Error ? error.message : undefined);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'اكتب اسم الوصفة.';
    if (!description.trim()) next.description = 'اكتب وصفاً قصيراً للوصفة.';

    const prep = parseNumericInput(prepMinutes);
    if (prep === null || prep < 0) next.prep = 'وقت التحضير غير صحيح. اكتب رقماً مثل ١٥ أو 15.';
    const cook = parseNumericInput(cookMinutes);
    if (cook === null || cook < 0) next.cook = 'وقت الطبخ غير صحيح. اكتب رقماً مثل ٣٠ أو 30.';
    const servingCount = parseNumericInput(servings);
    if (servingCount === null || servingCount < 1) next.servings = 'عدد الأفراد لازم يكون ١ أو أكثر.';

    ingredients.forEach((item) => {
      if (!item.amount.trim()) return;
      const amount = parseNumericInput(item.amount);
      if (amount === null || amount < 0) {
        next[`ingredient-${item.id}`] = 'الكمية غير صحيحة. اكتب رقماً مثل ٢ أو 2.5، أو اتركها فارغة.';
      }
    });
    steps.forEach((item) => {
      if (!item.timerMinutes.trim()) return;
      const timer = parseNumericInput(item.timerMinutes);
      if (timer === null || timer < 0) {
        next[`step-${item.id}`] = 'المؤقت غير صحيح. اكتب عدد دقائق صحيحاً، أو اتركه فارغاً.';
      }
    });

    if (!ingredients.some((item) => item.name.trim())) next.ingredients = 'أضف مكوّناً واحداً على الأقل.';
    if (!steps.some((item) => item.text.trim())) next.steps = 'أضف خطوة طبخ واحدة على الأقل.';

    if (videoUrl.trim()) {
      const parsed = parseVideoUrl(videoUrl, videoTitle);
      if (!parsed.ok) next.video = parsed.error;
    }
    setVideoError(next.video ?? null);
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {    event.preventDefault();
    if (!validate()) {
      toastError('راجع الحقول الناقصة', 'فيه بيانات أساسية لازم تكملها قبل الحفظ.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSaving(true);
    try {
      const cleanIngredients: Ingredient[] = ingredients
        .filter((item) => item.name.trim())
        .map((item) => ({
          id: item.id,
          name: item.name.trim(),
          amount: item.amount.trim() ? parseNumericInput(item.amount) ?? undefined : undefined,
          unit: item.unit.trim() || undefined,
          note: item.note.trim() || undefined,
          optional: item.optional || undefined,
          group: item.group.trim() || undefined,
        }));
      const cleanSteps: RecipeStep[] = steps
        .filter((item) => item.text.trim())
        .map((item) => {
          const timerMinutes = item.timerMinutes.trim() ? parseNumericInput(item.timerMinutes) : null;
          return {
            id: item.id,
            text: item.text.trim(),
            timerMinutes: timerMinutes !== null && timerMinutes > 0 ? timerMinutes : undefined,
            tip: item.tip.trim() || undefined,
          };
        });
      const source: RecipeSource | undefined = sourceName.trim()
        ? { name: sourceName.trim(), url: sourceUrl.trim() || undefined, note: sourceNote.trim() || undefined }
        : undefined;

      let video: RecipeVideoType | undefined;
      if (videoUrl.trim()) {
        const parsed = parseVideoUrl(videoUrl, videoTitle);
        if (parsed.ok) video = parsed.video;
      }

      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        cuisine: cuisine || undefined,
        image: image || '/images/kitchen.jpg',
        prepMinutes: Math.max(0, Math.round(parseNumericInput(prepMinutes) ?? 0)),
        cookMinutes: Math.max(0, Math.round(parseNumericInput(cookMinutes) ?? 0)),
        servings: Math.max(1, Math.round(parseNumericInput(servings) ?? 1)),
        difficulty,
        ingredients: cleanIngredients,
        steps: cleanSteps,
        video,
        equipment: equipment.split('\n').map((line) => line.trim()).filter(Boolean),
        tips: tips.split('\n').map((line) => line.trim()).filter(Boolean),
        occasions,
        dietary,
        tags: tags.split(/[،,]/).map((tag) => tag.trim()).filter(Boolean),
        source,
        featured: isEditing ? recipe?.featured : false,
        author: author.trim() || undefined,
        originalId: isEditing ? recipe?.originalId : undefined,
      };

      if (isEditing && recipe) {
        const updated: Recipe = {
          ...recipe,
          ...payload,
          id: recipe.id,
          isSample: false,
          createdAt: recipe.createdAt,
          updatedAt: nowIso(),
        };
        await saveRecipe(updated);
        toastSuccess('تم حفظ تعديلات الوصفة');
        navigate(`/recipes/${recipe.id}`);
      } else {
        const newId = await createRecipe(payload);
        toastSuccess('انضافت الوصفة لكتاب العائلة', 'تقدر تعدّلها أو تضيفها للخطة أو تطبعها.');
        navigate(`/recipes/${newId}`);
      }
    } catch {
      toastError('تعذّر حفظ الوصفة', 'جرب مرة ثانية. إذا استمرت المشكلة تأكد من مساحة التخزين.');
    } finally {
      setSaving(false);
    }
  };

  const videoPreview = videoUrl.trim() ? parseVideoUrl(videoUrl, videoTitle) : null;

  return (
    <div className="page-container max-w-4xl">
      <div className="mb-5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-ink"
        >
          <ArrowRight className="h-4 w-4" /> رجوع
        </button>
        <span className="rounded-full bg-peach/60 px-3 py-1 text-xs font-bold text-brand dark:bg-elevated dark:text-brand">
          {isEditing ? 'تعديل وصفة' : 'وصفة عائلية جديدة'}
        </span>
      </div>

      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
        {isEditing ? 'عدّل وصفتك' : 'أضف وصفتك للعائلة'}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        اكتب الوصفة بطريقتك، وحدد المقادير والخطوات. كل شي ينحفظ على جهازك، وتقدر تصدّر نسخة احتياطية في أي وقت.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <section className="surface-card p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-bold">الأساسيات</h2>
          <div className="grid gap-4">
            <Field label="اسم الوصفة" htmlFor="recipe-title" required error={errors.title}>
              <TextInput
                ref={titleRef}
                id="recipe-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="مثلاً: كبسة الدجاج على طريقتنا"
                invalid={Boolean(errors.title)}
              />
              <DictationButton value={title} onChange={setTitle} targetRef={titleRef} />
            </Field>
            <Field label="وصف قصير" htmlFor="recipe-description" required error={errors.description} hint="جملة أو جملتين تعرّف بالطبق وطعمه.">
              <TextArea
                ref={descriptionRef}
                id="recipe-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={2}
                placeholder="طبق دافئ فيه…"
                invalid={Boolean(errors.description)}
              />
              <DictationButton value={description} onChange={setDescription} targetRef={descriptionRef} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="النوع" htmlFor="recipe-category">
                <Select id="recipe-category" value={category} onChange={(event) => setCategory(event.target.value as CategoryId)}>
                  {CATEGORIES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.emoji} {item.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="المطبخ">
                <Select value={cuisine} onChange={(event) => setCuisine(event.target.value)}>
                  {CUISINES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="الصعوبة">
                <Select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)}>
                  {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="وقت التحضير (دقيقة)" htmlFor="prep" error={errors.prep}>
                <NumberInput
                  id="prep"
                  value={prepMinutes}
                  onValueChange={setPrepMinutes}
                  inputMode="numeric"
                  invalid={Boolean(errors.prep)}
                />
              </Field>
              <Field label="وقت الطبخ (دقيقة)" htmlFor="cook" error={errors.cook}>
                <NumberInput
                  id="cook"
                  value={cookMinutes}
                  onValueChange={setCookMinutes}
                  inputMode="numeric"
                  invalid={Boolean(errors.cook)}
                />
              </Field>
              <Field label="عدد الأفراد" htmlFor="servings" error={errors.servings}>
                <NumberInput
                  id="servings"
                  value={servings}
                  onValueChange={setServings}
                  inputMode="numeric"
                  invalid={Boolean(errors.servings)}
                />
              </Field>
            </div>
            <Field label="اسم صاحب الوصفة (اختياري)" htmlFor="author" hint="مثلاً: أم عبدالله، أو جدتي.">
              <TextInput id="author" value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="من العائلة؟" />
            </Field>
          </div>
        </section>

        <section className="surface-card p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-bold">صورة الوصفة</h2>
          <div className="flex flex-col gap-4 sm:flex-row">
            <ImageWithFallback src={image} alt="معاينة صورة الوصفة" className="h-40 w-full shrink-0 rounded-2xl sm:w-56" />
            <div className="flex flex-1 flex-col justify-center gap-2">
              <p className="text-sm leading-relaxed text-muted">
                ارفع صورة من جوالك، أو اختر صورة جاهزة. الصور المرفوعة تنضغط محلياً وتنحفظ في قاعدة بيانات جهازك.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => fileRef.current?.click()}
                  loading={uploading}
                  icon={<ImagePlus className="h-4 w-4" />}
                >
                  ارفع صورة
                </Button>
                <Button type="button" variant="soft" onClick={() => setImagePickerOpen(true)}>
                  اختر صورة جاهزة
                </Button>
                {image && (
                  <Button type="button" variant="ghost" onClick={() => setImage('')} icon={<X className="h-4 w-4" />}>
                    إزالة
                  </Button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => void handleUpload(event.target.files?.[0])}
                aria-label="رفع صورة الوصفة"
              />
            </div>
          </div>
        </section>

        <section className="surface-card p-5 sm:p-6">
          <h2 className="mb-1 font-display text-lg font-bold">فيديو الوصفة (اختياري)</h2>
          <p className="mb-4 text-xs leading-relaxed text-muted">
            الصق رابط يوتيوب، أو رابط فيديو مباشر ينتهي بـ mp4/webm. ما نشغّل أي فيديو تلقائياً، والوصفات القديمة
            تبقى بدون فيديو.
          </p>
          <div className="grid gap-4">
            <Field
              label="رابط الفيديو"
              htmlFor="recipe-video-url"
              error={videoError ?? errors.video}
              hint="مقبول: youtube.com/watch?v=… أو youtu.be/… أو رابط https مباشر لملف فيديو."
            >
              <TextInput
                id="recipe-video-url"
                value={videoUrl}
                onChange={(event) => {
                  setVideoUrl(event.target.value);
                  if (videoError) setVideoError(null);
                }}
                placeholder="https://www.youtube.com/watch?v=…"
                dir="ltr"
                invalid={Boolean(videoError || errors.video)}
                onBlur={() => {
                  if (!videoUrl.trim()) {
                    setVideoError(null);
                    return;
                  }
                  const parsed = parseVideoUrl(videoUrl, videoTitle);
                  setVideoError(parsed.ok ? null : parsed.error);
                }}
              />
            </Field>
            <Field label="عنوان الفيديو (اختياري)" htmlFor="recipe-video-title" hint="يظهر فوق مشغل الفيديو.">
              <TextInput
                id="recipe-video-title"
                value={videoTitle}
                onChange={(event) => setVideoTitle(event.target.value)}
                placeholder="طريقة عمل الوصفة خطوة بخطوة"
              />
            </Field>
            {videoPreview?.ok && (
              <RecipeVideo video={videoPreview.video} title={title.trim() || 'الوصفة'} />
            )}
            {videoUrl.trim() && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setVideoUrl('');
                  setVideoTitle('');
                  setVideoError(null);
                }}
                icon={<X className="h-4 w-4" />}
              >
                إزالة الفيديو
              </Button>
            )}
          </div>
        </section>

        <section className="surface-card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">المقادير</h2>
              <p className="text-xs text-muted">اكتب الكمية والوحدة، أو اتركها فارغة إذا كانت «حسب الرغبة».</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="soft"
              onClick={() => setIngredients((previous) => [...previous, BLANK_INGREDIENT()])}
              icon={<Plus className="h-4 w-4" />}
            >
              إضافة
            </Button>
          </div>
          {errors.ingredients && <p className="mb-2 text-xs font-semibold text-danger">{errors.ingredients}</p>}
          <div className="space-y-3">
            {ingredients.map((ingredient, index) => (
              <div key={ingredient.id} className="rounded-2xl border border-line bg-elevated/40 p-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_90px_120px_auto]">
                  <TextInput
                    value={ingredient.name}
                    onChange={(event) => updateIngredient(index, { name: event.target.value })}
                    placeholder="اسم المكوّن"
                    aria-label={`اسم المكوّن ${index + 1}`}
                  />
                  <div className="space-y-1">
                    <NumberInput
                      value={ingredient.amount}
                      onValueChange={(amount) => updateIngredient(index, { amount })}
                      placeholder="الكمية"
                      inputMode="decimal"
                      aria-label={`كمية المكوّن ${index + 1}`}
                      invalid={Boolean(errors[`ingredient-${ingredient.id}`])}
                      aria-describedby={
                        errors[`ingredient-${ingredient.id}`] ? `ingredient-amount-error-${ingredient.id}` : undefined
                      }
                    />
                    {errors[`ingredient-${ingredient.id}`] && (
                      <p id={`ingredient-amount-error-${ingredient.id}`} className="text-xs font-medium text-danger" role="alert">
                        {errors[`ingredient-${ingredient.id}`]}
                      </p>
                    )}
                  </div>
                  <TextInput
                    value={ingredient.unit}
                    onChange={(event) => updateIngredient(index, { unit: event.target.value })}
                    placeholder="الوحدة"
                    list="recipe-units"
                    aria-label={`وحدة المكوّن ${index + 1}`}
                  />
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setIngredients((previous) => move(previous, index, -1))}
                      disabled={index === 0}
                      className="grid h-9 w-9 place-items-center rounded-lg text-muted transition hover:bg-peach/50 disabled:opacity-30 dark:hover:bg-elevated"
                      aria-label="تحريك المكوّن لأعلى"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIngredients((previous) => move(previous, index, 1))}
                      disabled={index === ingredients.length - 1}
                      className="grid h-9 w-9 place-items-center rounded-lg text-muted transition hover:bg-peach/50 disabled:opacity-30 dark:hover:bg-elevated"
                      aria-label="تحريك المكوّن لأسفل"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIngredients((previous) => (previous.length > 1 ? previous.filter((_, i) => i !== index) : previous))}
                      disabled={ingredients.length === 1}
                      className="grid h-9 w-9 place-items-center rounded-lg text-danger transition hover:bg-[#F5DBD6]/60 disabled:opacity-30 dark:hover:bg-[#3D2825]"
                      aria-label="حذف المكوّن"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <TextInput
                    value={ingredient.note}
                    onChange={(event) => updateIngredient(index, { note: event.target.value })}
                    placeholder="ملاحظة (مفروم، طازج…)"
                    aria-label={`ملاحظة المكوّن ${index + 1}`}
                  />
                  <TextInput
                    value={ingredient.group}
                    onChange={(event) => updateIngredient(index, { group: event.target.value })}
                    placeholder="مجموعة (للتزيين، الصوص…)"
                    aria-label={`مجموعة المكوّن ${index + 1}`}
                  />
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={ingredient.optional}
                      onChange={(event) => updateIngredient(index, { optional: event.target.checked })}
                      className="h-4 w-4 accent-[#70452e]"
                    />
                    اختياري
                  </label>
                </div>
              </div>
            ))}
          </div>
          <datalist id="recipe-units">
            {['كوب', 'ملعقة كبيرة', 'ملعقة صغيرة', 'جرام', 'كجم', 'مل', 'لتر', 'حبة', 'فص', 'رشة', 'علبة', 'حزمة', 'شريحة'].map((unit) => (
              <option key={unit} value={unit} />
            ))}
          </datalist>
        </section>

        <section className="surface-card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">خطوات الطبخ</h2>
              <p className="text-xs text-muted">رتّب الخطوات، وأضف مؤقتاً لأي خطوة تحتاج وقت.</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="soft"
              onClick={() => setSteps((previous) => [...previous, BLANK_STEP()])}
              icon={<Plus className="h-4 w-4" />}
            >
              إضافة
            </Button>
          </div>
          {errors.steps && <p className="mb-2 text-xs font-semibold text-danger">{errors.steps}</p>}
          <div className="space-y-3">
            {steps.map((step, index) => (
              <div key={step.id} className="rounded-2xl border border-line bg-elevated/40 p-3">
                <div className="flex items-start gap-2">
                  <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-peach text-xs font-bold text-brand dark:bg-elevated dark:text-brand">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <StepTextArea
                      value={step.text}
                      index={index}
                      onChange={(text) => updateStep(index, { text })}
                    />
                    <div className="grid gap-2 sm:grid-cols-[140px_1fr]">
                      <div className="space-y-1">
                        <NumberInput
                          value={step.timerMinutes}
                          onValueChange={(timerMinutes) => updateStep(index, { timerMinutes })}
                          placeholder="مؤقت (دقيقة)"
                          inputMode="numeric"
                          aria-label={`مؤقت الخطوة ${index + 1}`}
                          invalid={Boolean(errors[`step-${step.id}`])}
                          aria-describedby={errors[`step-${step.id}`] ? `step-timer-error-${step.id}` : undefined}
                        />
                        {errors[`step-${step.id}`] && (
                          <p id={`step-timer-error-${step.id}`} className="text-xs font-medium text-danger" role="alert">
                            {errors[`step-${step.id}`]}
                          </p>
                        )}
                      </div>
                      <TextInput
                        value={step.tip}
                        onChange={(event) => updateStep(index, { tip: event.target.value })}
                        placeholder="نصيحة صغيرة لهذه الخطوة (اختياري)"
                        aria-label={`نصيحة الخطوة ${index + 1}`}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => setSteps((previous) => move(previous, index, -1))}
                      disabled={index === 0}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-peach/50 disabled:opacity-30 dark:hover:bg-elevated"
                      aria-label="تحريك الخطوة لأعلى"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSteps((previous) => move(previous, index, 1))}
                      disabled={index === steps.length - 1}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-peach/50 disabled:opacity-30 dark:hover:bg-elevated"
                      aria-label="تحريك الخطوة لأسفل"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSteps((previous) => (previous.length > 1 ? previous.filter((_, i) => i !== index) : previous))}
                      disabled={steps.length === 1}
                      className="grid h-8 w-8 place-items-center rounded-lg text-danger transition hover:bg-[#F5DBD6]/60 disabled:opacity-30 dark:hover:bg-[#3D2825]"
                      aria-label="حذف الخطوة"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-bold">تفاصيل إضافية</h2>
          <div className="grid gap-4">
            <Field label="الأدوات المطلوبة" htmlFor="equipment" hint="كل أداة في سطر منفصل.">
              <TextArea id="equipment" value={equipment} onChange={(event) => setEquipment(event.target.value)} rows={2} placeholder="قدر واسع&#10;صينية فرن" />
            </Field>
            <Field label="نصائح مهمة" htmlFor="tips" hint="كل نصيحة في سطر منفصل.">
              <TextArea ref={tipsRef} id="tips" value={tips} onChange={(event) => setTips(event.target.value)} rows={3} placeholder="لا تفتح الفرن قبل ٢٥ دقيقة…" />
              <DictationButton value={tips} onChange={setTips} targetRef={tipsRef} compact />
            </Field>
            <Field label="وسوم" htmlFor="tags" hint="افصل بينها بفاصلة، مثل: رمضان، عزيمة، سريع.">
              <TextInput id="tags" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="رمضان، عزيمة، سريع" />
            </Field>

            <div>
              <p className="mb-2 text-sm font-semibold">المناسبات</p>
              <div className="flex flex-wrap gap-1.5">
                {OCCASIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setOccasions((previous) => (previous.includes(item) ? previous.filter((entry) => entry !== item) : [...previous, item]))}
                    className="chip min-h-9 px-3 py-1.5 text-xs"
                    data-active={occasions.includes(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">ملاحظات غذائية</p>
              <div className="flex flex-wrap gap-1.5">
                {DIETARY_TAGS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setDietary((previous) => (previous.includes(item) ? previous.filter((entry) => entry !== item) : [...previous, item]))}
                    className="chip min-h-9 px-3 py-1.5 text-xs"
                    data-active={dietary.includes(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 rounded-2xl border border-line bg-elevated/40 p-3 sm:grid-cols-3">
              <Field label="مصدر الوصفة">
                <TextInput value={sourceName} onChange={(event) => setSourceName(event.target.value)} placeholder="دفتر العائلة" />
              </Field>
              <Field label="رابط المصدر (اختياري)">
                <TextInput value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://…" dir="ltr" />
              </Field>
              <Field label="ملاحظة المصدر">
                <TextInput value={sourceNote} onChange={(event) => setSourceNote(event.target.value)} placeholder="منقول عن…" />
              </Field>
            </div>
          </div>
        </section>

        <div className={cn('sticky bottom-[76px] z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface/95 p-3 shadow-lift backdrop-blur lg:bottom-4')}>
          <Button type="submit" loading={saving} icon={<Save className="h-4 w-4" />}>
            {isEditing ? 'احفظ التعديلات' : 'احفظ الوصفة'}
          </Button>
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
            إلغاء
          </Button>
          <p className="ms-auto hidden text-xs text-muted sm:block">كل البيانات تنحفظ على جهازك فقط.</p>
        </div>
      </form>

      <Dialog open={imagePickerOpen} onClose={() => setImagePickerOpen(false)} title="اختر صورة" description="صور محلية جاهزة تعمل بدون إنترنت." size="lg">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {SAMPLE_IMAGES.map((source) => (
            <button
              key={source}
              type="button"
              onClick={() => {
                setImage(source);
                setImagePickerOpen(false);
              }}
              className={cn(
                'overflow-hidden rounded-2xl border-2 transition hover:border-caramel',
                image === source ? 'border-brand' : 'border-transparent',
              )}
              aria-label={`اختيار صورة ${source.split('/').pop()}`}
            >
              <ImageWithFallback src={source} alt="" className="aspect-[4/3] w-full" />
            </button>
          ))}
        </div>
      </Dialog>
    </div>
  );
}

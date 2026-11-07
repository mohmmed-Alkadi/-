import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Calculator,
  Info,
  Scale,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { substitutions } from '@/data/substitutions';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { Field, NumberInput, Select, TextInput } from '@/components/ui/Form';
import { Tabs } from '@/components/ui/Tabs';
import { formatQuantity, normalizeArabic, parseNumericInput } from '@/utils/arabic';
import {
  convertUnits,
  DENSITY_SUGGESTIONS,
  findIngredientDensities,
  getDensity,
  UNITS,
  type IngredientForm,
  type UnitKey,
} from '@/utils/units';
import { fuzzyIncludes } from '@/utils/search';
import { cn } from '@/utils/helpers';

const UNIT_GROUPS: { label: string; units: UnitKey[] }[] = [
  { label: 'الحجم', units: ['cup', 'tbsp', 'tsp', 'ml', 'l'] },
  { label: 'الوزن', units: ['g', 'kg'] },
  { label: 'العدّ', units: ['piece', 'clove', 'pinch', 'slice', 'can', 'packet', 'bunch'] },
  { label: 'بدون كمية', units: ['taste'] },
];

const FORM_LABELS: Record<IngredientForm, string> = {
  ground: 'مطحون',
  whole: 'حب / صحيح',
  liquid: 'سائل',
  other: 'عادي',
};

const QUICK_CONVERSIONS: { label: string; amount: number; from: UnitKey; to: UnitKey; ingredient?: string }[] = [
  { label: 'كوب ← مل', amount: 1, from: 'cup', to: 'ml' },
  { label: 'ملعقة كبيرة ← ملعقة صغيرة', amount: 1, from: 'tbsp', to: 'tsp' },
  { label: 'لتر ← كوب', amount: 1, from: 'l', to: 'cup' },
  { label: 'كجم ← جرام', amount: 1, from: 'kg', to: 'g' },
  { label: 'كوب دقيق ← جرام', amount: 1, from: 'cup', to: 'g', ingredient: 'دقيق' },
  { label: 'كوب سكر ← جرام', amount: 1, from: 'cup', to: 'g', ingredient: 'سكر' },
  { label: 'كوب أرز ← جرام', amount: 1, from: 'cup', to: 'g', ingredient: 'أرز' },
  { label: 'كوب زبدة ← جرام', amount: 1, from: 'cup', to: 'g', ingredient: 'زبدة' },
  { label: 'كوب حليب ← جرام', amount: 1, from: 'cup', to: 'g', ingredient: 'حليب' },
  { label: 'كوب عسل ← جرام', amount: 1, from: 'cup', to: 'g', ingredient: 'عسل' },
  { label: 'كوب زيت ← جرام', amount: 1, from: 'cup', to: 'g', ingredient: 'زيت' },
  { label: 'ملعقة صغيرة كمون ← جرام', amount: 1, from: 'tsp', to: 'g', ingredient: 'كمون مطحون' },
  { label: '٢٥٠ جم ← كوب', amount: 250, from: 'g', to: 'cup', ingredient: 'دقيق' },
];

function parseAmount(value: string): number | null {
  return parseNumericInput(value);
}

function unitOptions() {
  return UNIT_GROUPS.map((group) => (
    <optgroup key={group.label} label={group.label}>
      {group.units.map((key) => (
        <option key={key} value={key}>
          {UNITS[key].label}
        </option>
      ))}
    </optgroup>
  ));
}

function filterSubstitutions(query: string) {
  const q = normalizeArabic(query);
  if (!q) return substitutions;
  const words = q.split(' ').filter(Boolean);
  return substitutions.filter((sub) => {
    const text = normalizeArabic(
      [sub.ingredient, ...sub.keywords, ...sub.alternatives.map((alt) => `${alt.name} ${alt.bestFor}`)].join(' '),
    );
    return words.every((word) => fuzzyIncludes(text, word));
  });
}

export function CalculatorPage() {
  useDocumentTitle('الحاسبة');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'substitutions' ? 'substitutions' : 'units';

  const [amount, setAmount] = useState('1');
  const [from, setFrom] = useState<UnitKey>('cup');
  const [to, setTo] = useState<UnitKey>('ml');
  const [ingredient, setIngredient] = useState('');

  const [query, setQuery] = useState(params.get('q') ?? '');
  const [appliedQuery, setAppliedQuery] = useState(params.get('q') ?? '');

  useEffect(() => {
    const q = params.get('q') ?? '';
    setQuery(q);
    setAppliedQuery(q);
  }, [params]);

  const setTab = (next: string) => {
    const nextParams = new URLSearchParams(params);
    nextParams.set('tab', next);
    setParams(nextParams, { replace: true });
  };

  const numericAmount = parseAmount(amount);
  const conversion = useMemo(() => {
    if (numericAmount === null) return null;
    return convertUnits(numericAmount, from, to, ingredient);
  }, [numericAmount, from, to, ingredient]);

  const density = useMemo(() => getDensity(ingredient), [ingredient]);
  const ingredientMatches = useMemo(
    () => (ingredient.trim() ? findIngredientDensities(ingredient, 6) : []),
    [ingredient],
  );
  const hasMultipleForms = useMemo(() => {
    const forms = new Set(
      ingredientMatches.filter((match) => match.score >= 45).map((match) => match.ingredient.form),
    );
    return forms.has('ground') && forms.has('whole');
  }, [ingredientMatches]);
  const fromDef = UNITS[from];
  const toDef = UNITS[to];

  const conversionHint = useMemo(() => {
    if (numericAmount === null) return 'اكتب كمية صحيحة أولاً.';
    if (conversion) return null;
    if (fromDef.dimension === 'count' && toDef.dimension === 'count') {
      return 'وحدات العدّ (حبة، فص، علبة…) ما تتحول لبعضها لأنها تعني أشياء مختلفة.';
    }
    if (
      (fromDef.dimension === 'volume' && toDef.dimension === 'weight') ||
      (fromDef.dimension === 'weight' && toDef.dimension === 'volume')
    ) {
      return ingredient.trim()
        ? 'ما عندنا كثافة مسجلة لهذا المكوّن. جرّب مكوّناً شائعاً مثل الدقيق أو السكر، أو استخدم ميزان المطبخ.'
        : 'التحويل بين الحجم والوزن يعتمد على المكوّن. اكتب اسم المكوّن (مثل: دقيق) عشان نحسب الكثافة.';
    }
    return 'هذان الوحدتان مختلفان في النوع، وما ينفع التحويل بينهما مباشرة.';
  }, [numericAmount, conversion, fromDef, toDef, ingredient]);

  const filteredSubs = useMemo(() => filterSubstitutions(appliedQuery), [appliedQuery]);

  const runQuickConversion = (preset: (typeof QUICK_CONVERSIONS)[number]) => {
    setAmount(String(preset.amount));
    setFrom(preset.from);
    setTo(preset.to);
    setIngredient(preset.ingredient ?? '');
  };

  const swapUnits = () => {
    setFrom(to);
    setTo(from);
  };

  const submitSubSearch = (value: string) => {
    setAppliedQuery(value);
    const next = new URLSearchParams(params);
    if (value.trim()) next.set('q', value.trim());
    else next.delete('q');
    setParams(next, { replace: true });
  };

  return (
    <div className="page-container max-w-5xl">
      <div className="rounded-[2rem] border border-line bg-[linear-gradient(135deg,#F1EEE3,#FFF8EF_55%,#F6E4D4)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#2b2921,#191714_55%,#33261d)]">
        <Badge tone="brand" className="gap-1.5">
          <Calculator className="h-3.5 w-3.5" /> حاسبة المطبخ
        </Badge>
        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">حوّل، بدّل، وطبخ بثقة</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          حوّل بين أكواب وملاعق وجرامات، أو دوّر على بديل لمكوّن ناقص. التحويلات بين الحجم والوزن تقديرية وتعتمد
          على كثافة المكوّن.
        </p>
      </div>

      <Tabs
        className="mt-5"
        value={tab}
        onChange={setTab}
        ariaLabel="أدوات الحاسبة"
        items={[
          { id: 'units', label: 'تحويل الوحدات', icon: <Scale className="h-4 w-4" /> },
          { id: 'substitutions', label: 'بدائل المكونات', icon: <ArrowLeftRight className="h-4 w-4" /> },
        ]}
      />

      {tab === 'units' ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold">المحول</h2>
            <p className="mt-1 text-sm text-muted">اكتب الكمية واختر الوحدتين. اترك المكوّن فارغاً للتحويلات العادية.</p>

            <div className="mt-4 space-y-4">
              <Field label="الكمية" htmlFor="calc-amount">
                <NumberInput
                  id="calc-amount"
                  value={amount}
                  onValueChange={setAmount}
                  inputMode="decimal"
                  placeholder="1.5"
                  className="text-lg font-bold"
                />
              </Field>

              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <Field label="من" htmlFor="calc-from">
                  <Select id="calc-from" value={from} onChange={(event) => setFrom(event.target.value as UnitKey)}>
                    {unitOptions()}
                  </Select>
                </Field>
                <button
                  type="button"
                  onClick={swapUnits}
                  className="mb-0.5 grid h-11 w-11 place-items-center rounded-2xl border border-line bg-surface text-brand transition hover:border-caramel hover:bg-elevated"
                  aria-label="تبديل الوحدتين"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
                <Field label="إلى" htmlFor="calc-to">
                  <Select id="calc-to" value={to} onChange={(event) => setTo(event.target.value as UnitKey)}>
                    {unitOptions()}
                  </Select>
                </Field>
              </div>

              <Field
                label="اسم المكوّن (للتحويل بين الحجم والوزن)"
                htmlFor="calc-ingredient"
                hint="مثال: دقيق، سكر، كمون مطحون، كمون حب. الكثافات المستخدمة تقديرية وقد تختلف حسب الطحن والرص."
              >
                <TextInput
                  id="calc-ingredient"
                  value={ingredient}
                  onChange={(event) => setIngredient(event.target.value)}
                  placeholder="اختياري — اكتب اسم المكوّن"
                />
              </Field>

              {ingredientMatches.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[0.7rem] font-bold text-muted">مطابقات المكوّن:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {ingredientMatches.map((match) => (
                      <button
                        key={match.ingredient.id}
                        type="button"
                        className="chip min-h-8 px-2.5 py-1 text-xs"
                        data-active={normalizeArabic(ingredient) === normalizeArabic(match.ingredient.label)}
                        onClick={() => setIngredient(match.ingredient.label)}
                      >
                        {match.ingredient.label}
                        <span className="ms-1 text-[0.62rem] font-medium text-muted">
                          {FORM_LABELS[match.ingredient.form]}
                        </span>
                      </button>
                    ))}
                  </div>
                  {hasMultipleForms && (
                    <p className="flex items-start gap-1 rounded-lg bg-[#FBF3D9] px-2 py-1 text-[0.7rem] leading-relaxed text-[#7A5A24] dark:bg-[#3B3221] dark:text-[#E7C98C]">
                      <Info className="mt-0.5 h-3 w-3 shrink-0" />
                      في أكثر من شكل (مطحون/حب). اختر الشكل الصحيح لأن الوزن يختلف.
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {DENSITY_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="chip min-h-8 px-2.5 py-1 text-xs"
                    data-active={normalizeArabic(ingredient) === normalizeArabic(item)}
                    onClick={() => setIngredient(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div
                className={cn(
                  'rounded-2xl border p-4',
                  conversion
                    ? 'border-[#C8D7BE] bg-[#F1F6EC] dark:border-[#41543a] dark:bg-[#293326]'
                    : 'border-[#E6D3B3] bg-[#FBF3D9] dark:border-[#5a4a2c] dark:bg-[#3a3221]',
                )}
                aria-live="polite"
              >
                {conversion ? (
                  <>
                    <p className="text-xs font-semibold text-[#48603A] dark:text-[#C4D9B4]">النتيجة</p>
                    <p className="mt-1 font-display text-3xl font-extrabold">
                      {formatQuantity(Number(conversion.value.toFixed(2)))} {UNITS[conversion.unit].label}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {formatQuantity(numericAmount ?? 0)} {fromDef.label} ={' '}
                      {Number(conversion.value.toFixed(2))} {toDef.label}
                    </p>
                    {conversion.note && (
                      <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-white/60 p-2 text-[0.72rem] leading-relaxed text-[#7A5A24] dark:bg-[#2b2520]/60 dark:text-[#E7C98C]">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {conversion.note}
                      </p>
                    )}
                    {conversion.range && (
                      <p className="mt-2 rounded-xl bg-white/60 px-2 py-1.5 text-[0.72rem] font-semibold text-[#48603A] dark:bg-[#2b2520]/60 dark:text-[#C4D9B4]">
                        النطاق التقديري: {formatQuantity(Number(conversion.range.min.toFixed(2)))} –{' '}
                        {formatQuantity(Number(conversion.range.max.toFixed(2)))} {UNITS[conversion.range.unit].label}
                      </p>
                    )}
                    {density && (
                      <div className="mt-2 space-y-0.5 text-[0.7rem] text-muted">
                        <p>
                          كثافة {density.label}: {density.gramsPerCup} جم لكل كوب (٢٤٠ مل)
                          {density.minGramsPerCup !== undefined && density.maxGramsPerCup !== undefined
                            ? ` — النطاق ${density.minGramsPerCup}–${density.maxGramsPerCup} جم`
                            : ''}
                          {density.approximate ? ' · تقديري' : ' · مرجعي'}
                        </p>
                        <p>
                          الشكل: {FORM_LABELS[density.form]}. القيمة تتأثر بالرص والطحن وحجم الكوب، والوزن
                          بالميزان أدق.
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#7A5A24] dark:text-[#E7C98C]">
                      <Info className="h-3.5 w-3.5" /> ما نقدر نحسب التحويل
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#6a4d1e] dark:text-[#e7d3a8]">{conversionHint}</p>
                  </>
                )}
              </div>
            </div>
          </section>

          <div className="space-y-4">
            <section className="surface-card p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                <Sparkles className="h-5 w-5 text-caramel" /> تحويلات سريعة
              </h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {QUICK_CONVERSIONS.map((preset) => {
                  const result = convertUnits(preset.amount, preset.from, preset.to, preset.ingredient);
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => runQuickConversion(preset)}
                      className="rounded-2xl border border-line bg-elevated/40 p-3 text-start transition hover:border-caramel hover:bg-elevated"
                    >
                      <span className="block text-[0.72rem] font-semibold text-muted">{preset.label}</span>
                      <span className="mt-0.5 block text-sm font-bold">
                        {result
                          ? `${formatQuantity(preset.amount)} ${UNITS[preset.from].short} = ${formatQuantity(Number(result.value.toFixed(2)))} ${UNITS[preset.to].short}`
                          : 'يحتاج كثافة المكوّن'}
                      </span>
                      {result?.approximate && <span className="mt-1 block text-[0.65rem] text-muted">تقديري</span>}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="surface-card p-5">
              <h2 className="font-display text-lg font-bold">مراجع أساسية</h2>
              <dl className="mt-3 space-y-1.5 text-sm">
                {[
                  ['١ كوب', '٢٤٠ مل'],
                  ['١ ملعقة كبيرة', '١٥ مل'],
                  ['١ ملعقة صغيرة', '٥ مل'],
                  ['١ لتر', '١٠٠٠ مل ≈ ٤ أكواب'],
                  ['١ كجم', '١٠٠٠ جم'],
                  ['١ كوب دقيق', '≈ ١٢٠ جم'],
                  ['١ كوب سكر', '≈ ٢٠٠ جم'],
                  ['١ كوب زبدة', '≈ ٢٢٧ جم'],
                ].map(([left, right]) => (
                  <div key={left} className="flex items-center justify-between gap-2 border-b border-line/60 pb-1.5 last:border-0">
                    <dt className="text-muted">{left}</dt>
                    <dd className="font-bold">{right}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[0.68rem] leading-relaxed text-muted">
                الأكواب القياسية هنا ٢٤٠ مل. أكواب الشاي قد تختلف، والمقادير الدقيقة في المخبوزات تحتاج ميزاناً.
              </p>
            </section>
          </div>
        </div>
      ) : (
        <div className="mt-5">
          <section className="surface-card p-4 sm:p-5">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                submitSubSearch(query);
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                <TextInput
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="وش ناقصك؟ مثلاً: زبدة، بيض، كريمة…"
                  className="ps-11"
                  aria-label="ابحث عن بديل مكوّن"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      submitSubSearch('');
                    }}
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

            <div className="mt-3 flex flex-wrap gap-1.5">
              {['زبدة', 'بيض', 'حليب', 'كريمة', 'سكر', 'دقيق', 'خميرة', 'نشا', 'عسل'].map((item) => (
                <button
                  key={item}
                  type="button"
                  className="chip min-h-8 px-2.5 py-1 text-xs"
                  data-active={normalizeArabic(appliedQuery) === normalizeArabic(item)}
                  onClick={() => {
                    setQuery(item);
                    submitSubSearch(item);
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
          </section>

          <div className="mt-4 flex items-center justify-between gap-2">
            <p className="text-sm text-muted">
              <span className="font-bold text-ink">{filteredSubs.length}</span> بديل
              {appliedQuery ? ` لـ «${appliedQuery}»` : ''}
            </p>
            <p className="inline-flex items-center gap-1 text-[0.7rem] text-muted">
              <Info className="h-3.5 w-3.5" /> النتائج إرشادية — جرّب كمية صغيرة أولاً
            </p>
          </div>

          {filteredSubs.length ? (
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {filteredSubs.map((sub) => (
                <article key={sub.id} className="surface-card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-xl font-bold">{sub.ingredient}</h2>
                    <Badge tone="brand">{sub.alternatives.length} بدائل</Badge>
                  </div>
                  <ul className="mt-3 space-y-2.5">
                    {sub.alternatives.map((alt) => (
                      <li key={alt.name} className="rounded-2xl border border-line bg-elevated/40 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <p className="font-bold">{alt.name}</p>
                          <span className="rounded-full bg-peach/70 px-2 py-0.5 text-[0.68rem] font-semibold text-brand dark:bg-elevated dark:text-brand">
                            {alt.ratio}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted">{alt.effect}</p>
                        <p className="mt-1 text-[0.7rem] text-muted">
                          <span className="font-semibold text-ink">الأفضل لـ:</span> {alt.bestFor}
                        </p>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 rounded-xl bg-[#FBF3D9] p-2.5 text-[0.72rem] leading-relaxed text-[#7A5A24] dark:bg-[#3B3221] dark:text-[#E7C98C]">
                    {sub.note}
                  </p>
                  <Link
                    to={`/recipes?q=${encodeURIComponent(sub.ingredient)}`}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand"
                  >
                    وصفات فيها {sub.ingredient} <ArrowLeft className="h-3.5 w-3.5" />
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={<UtensilsCrossed className="h-7 w-7" />}
                title="ما عندنا بديل مسجّل لهذا المكوّن"
                description="جرّب اسم مكوّن أساسي مثل الزبدة أو البيض، أو ابحث داخل الوصفات عن بديل قريب."
                action={
                  <Button variant="secondary" onClick={() => submitSubSearch('')}>
                    عرض كل البدائل
                  </Button>
                }
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  LifeBuoy,
  Printer,
  Search,
  Share2,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { SOS_CATEGORIES, SOS_CATEGORY_MAP, sosGuides } from '@/data/sos';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { normalizeArabic } from '@/utils/arabic';
import { copyText } from '@/utils/helpers';
import { toastError, toastSuccess } from '@/store/feedbackStore';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/Feedback';
import type { SosGuide } from '@/types';

export function KitchenSosPage() {
  useDocumentTitle('فزعة المطبخ');
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const category = params.get('category') ?? 'all';
  const guideId = params.get('guide');
  const selected = guideId ? sosGuides.find((guide) => guide.id === guideId) : undefined;

  const setParam = (key: string, value: string | null, replace = false) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace });
  };

  const filtered = useMemo(() => {
    const q = normalizeArabic(params.get('q') ?? '');
    return sosGuides.filter((guide) => {
      if (category !== 'all' && guide.category !== category) return false;
      if (!q) return true;
      const text = normalizeArabic(
        [guide.title, guide.summary, ...guide.causes, ...guide.keywords, ...guide.rescueSteps, ...guide.prevention].join(' '),
      );
      return text.includes(q);
    });
  }, [params, category]);

  const openGuide = (guide: SosGuide) => {
    const next = new URLSearchParams(params);
    next.set('guide', guide.id);
    setParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeGuide = () => {
    const next = new URLSearchParams(params);
    next.delete('guide');
    setParams(next);
  };

  if (selected) {
    const guideCategory = SOS_CATEGORY_MAP[selected.category];
    const related = sosGuides.filter((guide) => guide.id !== selected.id && guide.category === selected.category).slice(0, 4);
    return (
      <div className="page-container max-w-5xl">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={closeGuide}
            className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-semibold text-muted transition hover:text-ink"
          >
            <ArrowRight className="h-4 w-4" /> كل الحلول
          </button>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              icon={<Share2 className="h-4 w-4" />}
              onClick={async () => {
                const url = window.location.href;
                try {
                  if (navigator.share) await navigator.share({ title: selected.title, text: selected.summary, url });
                  else {
                    await copyText(url);
                    toastSuccess('تم نسخ رابط الحل');
                  }
                } catch {
                  try {
                    await copyText(url);
                    toastSuccess('تم نسخ رابط الحل');
                  } catch {
                    toastError('ما قدرنا ننسخ الرابط');
                  }
                }
              }}
            >
              مشاركة
            </Button>
            <Button size="sm" variant="secondary" onClick={() => window.print()} icon={<Printer className="h-4 w-4" />}>
              طباعة
            </Button>
          </div>
        </div>

        <article className="surface-card overflow-hidden">
          <div className="border-b border-line bg-[linear-gradient(135deg,#EEF4E8,#FFF8EF)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#2a3424,#191714)]">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="success" className="gap-1.5">
                <LifeBuoy className="h-3.5 w-3.5" /> {guideCategory?.emoji} {guideCategory?.label}
              </Badge>
              <span className="text-xs font-semibold text-muted">حل مطبخي عملي</span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">{selected.title}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">{selected.summary}</p>
          </div>

          <div className="space-y-6 p-5 sm:p-7">
            <section className="rounded-2xl border border-[#D8C48F] bg-[#FBF3D9] p-4 dark:border-[#5a4a2c] dark:bg-[#3a3221]">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#7A5A24] dark:text-[#E7C98C]">
                <AlertTriangle className="h-5 w-5" /> سوي هذا الحين
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6a4d1e] dark:text-[#e7d3a8]">{selected.immediateAction}</p>
            </section>

            {selected.unsafeWhen && (
              <section className="rounded-2xl border border-[#E3B7AF] bg-[#FBEAE6] p-4 dark:border-[#5a3833] dark:bg-[#3a2724]">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#864036] dark:text-[#EEB8AD]">
                  <Ban className="h-5 w-5" /> متى يكون غير آمن؟
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#714239] dark:text-[#e8c7c0]">{selected.unsafeWhen}</p>
              </section>
            )}

            <section>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold">
                <Wrench className="h-5 w-5 text-caramel" /> خطوات الإنقاذ
              </h2>
              <ol className="mt-3 space-y-2">
                {selected.rescueSteps.map((step, index) => (
                  <li key={step} className="flex gap-3 rounded-2xl bg-elevated/50 p-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-peach text-xs font-extrabold text-brand dark:bg-elevated dark:text-brand">
                      {index + 1}
                    </span>
                    <p className="text-sm leading-relaxed">{step}</p>
                  </li>
                ))}
              </ol>
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-2xl border border-line p-4">
                <h2 className="font-display text-lg font-bold">ليش صار كذا؟</h2>
                <ul className="mt-2 space-y-1.5">
                  {selected.causes.map((cause) => (
                    <li key={cause} className="flex gap-2 text-sm leading-relaxed text-muted">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-caramel" /> {cause}
                    </li>
                  ))}
                </ul>
              </section>
              <section className="rounded-2xl border border-line p-4">
                <h2 className="font-display text-lg font-bold">لا تسوي</h2>
                <ul className="mt-2 space-y-1.5">
                  {selected.avoid.map((item) => (
                    <li key={item} className="flex gap-2 text-sm leading-relaxed text-muted">
                      <Ban className="mt-0.5 h-4 w-4 shrink-0 text-danger" /> {item}
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="rounded-2xl border border-[#C8D7BE] bg-[#F1F6EC] p-4 dark:border-[#41543a] dark:bg-[#293326]">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#48603A] dark:text-[#C4D9B4]">
                <ShieldCheck className="h-5 w-5" /> عشان ما يتكرر
              </h2>
              <ul className="mt-2 space-y-1.5">
                {selected.prevention.map((item) => (
                  <li key={item} className="flex gap-2 text-sm leading-relaxed text-[#4c5c44] dark:text-[#c4d3bc]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {item}
                  </li>
                ))}
              </ul>
            </section>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
              <Link
                to={`/recipes?q=${encodeURIComponent(selected.title.split(' ')[0])}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-peach/60 px-3 text-sm font-bold text-brand dark:bg-elevated dark:text-brand"
              >
                <Search className="h-4 w-4" /> دوّر وصفة مرتبطة
              </Link>
              <Link
                to="/calculator?tab=substitutions"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-bold text-ink transition hover:border-caramel"
              >
                بدائل المكونات <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <section className="no-print mt-7">
            <h2 className="mb-3 font-display text-2xl font-bold">مشاكل قريبة</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {related.map((guide) => (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => openGuide(guide)}
                  className="surface-card p-4 text-start transition hover:border-caramel"
                >
                  <p className="font-bold">{guide.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{guide.summary}</p>
                </button>
              ))}
            </div>
          </section>
        )}
        <div className="print-only mt-4 text-center text-xs">فزعة أخوك — دليل إنقاذ المطبخ</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="rounded-[2rem] border border-line bg-[linear-gradient(135deg,#EEF4E8,#FFF8EF_60%,#F8EACB)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#26301f,#191714_55%,#2d271c)]">
        <Badge tone="success" className="gap-1.5">
          <LifeBuoy className="h-3.5 w-3.5" /> فزعة المطبخ
        </Badge>
        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">لا تخلّي المشكلة تخرب الطبخة</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          الكيك هبط، الكريمة انفصلت، الملح زاد؟ اختر المشكلة وبنعطيك السبب والحل العملي، مع تنبيه واضح إذا كان
          الأكل غير آمن للتقديم.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setParam('q', query.trim() || null);
          }}
          className="mt-5 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="وش صار في المطبخ؟ مثلاً: هبط، انفصل، زاد الملح…"
              className="field-base ps-11"
              aria-label="ابحث عن مشكلة مطبخية"
            />
          </div>
          <Button type="submit" icon={<Search className="h-4 w-4" />}>
            دوّر
          </Button>
        </form>
        {params.get('q') && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setParam('q', null);
            }}
            className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand"
          >
            <X className="h-3.5 w-3.5" /> مسح البحث
          </button>
        )}
      </div>

      <div className="no-scrollbar -mx-1 mt-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <button type="button" onClick={() => setParam('category', null)} className="chip shrink-0" data-active={category === 'all'}>
          كل المشاكل
        </button>
        {SOS_CATEGORIES.map((item) => (
          <button key={item.id} type="button" onClick={() => setParam('category', item.id)} className="chip shrink-0" data-active={category === item.id}>
            {item.emoji} {item.label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-sm text-muted">
          <span className="font-bold text-ink">{filtered.length}</span> حل متاح
        </p>
        <p className="inline-flex items-center gap-1 text-[0.7rem] text-muted">
          <ShieldCheck className="h-3.5 w-3.5" /> إرشادات عامة — تحقق من سلامة الأكل دائماً
        </p>
      </div>

      {filtered.length ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((guide) => {
            const meta = SOS_CATEGORY_MAP[guide.category];
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => openGuide(guide)}
                className="surface-card group flex flex-col p-5 text-start transition hover:-translate-y-1 hover:border-caramel"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xl">{meta?.emoji}</span>
                  <span className="rounded-full bg-elevated px-2 py-0.5 text-[0.65rem] font-semibold text-muted">{meta?.label}</span>
                </div>
                <h2 className="mt-2 font-display text-lg font-bold transition group-hover:text-brand">{guide.title}</h2>
                <p className="mt-1.5 line-clamp-3 flex-1 text-xs leading-relaxed text-muted">{guide.summary}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand">
                  افتح الحل <ArrowLeft className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-4">
          <EmptyState
            icon={<LifeBuoy className="h-7 w-7" />}
            title="ما لقينا حل بهذا البحث"
            description="جرّب كلمة أقصر مثل «كيك» أو «عجين»، أو تصفّح الأقسام فوق."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery('');
                  setParams(new URLSearchParams(), { replace: true });
                }}
              >
                عرض كل الحلول
              </Button>
            }
          />
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-line bg-elevated/40 p-4 text-xs leading-relaxed text-muted">
        <p className="flex items-center gap-1.5 font-bold text-ink">
          <ShieldCheck className="h-4 w-4 text-[#48603A]" /> ملاحظة سلامة
        </p>
        <p className="mt-1">
          هذه الحلول إرشادات مطبخية عامة وليست ضماناً. أي طعام فيه شك في النضج أو التخزين أو التلوث، الأفضل التخلص
          منه. لا تقدم طعاماً نيئاً أو بقايا تركت خارج الثلاجة أكثر من ساعتين.
        </p>
      </div>
    </div>
  );
}

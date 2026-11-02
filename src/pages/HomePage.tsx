import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Calculator,
  ChefHat,
  Heart,
  LifeBuoy,
  NotebookPen,
  Refrigerator,
  Search,
  ShoppingBasket,
  Sparkles,
  Timer,
  UtensilsCrossed,
} from 'lucide-react';
import { useRecipes, useRecipeRatings, useContinueCooking } from '@/hooks/useLibrary';
import { useSettingsStore } from '@/store/settingsStore';
import { useUiStore } from '@/store/uiStore';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { RecipeGrid } from '@/features/recipes/RecipeCard';
import { CATEGORIES } from '@/data/categories';
import { sosGuides } from '@/data/sos';
import { substitutions } from '@/data/substitutions';
import { tipOfTheDay } from '@/data/tips';
import { ImageWithFallback } from '@/components/ui/Feedback';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatDateAr } from '@/utils/arabic';

const QUICK_TOOLS = [
  {
    to: '/kitchen-sos',
    title: 'فزعة المطبخ',
    description: 'الكيك هبط؟ الملح زاد؟ الحل هنا.',
    icon: LifeBuoy,
    tint: 'bg-[#E5EEDC] text-[#48603A] dark:bg-[#2F3B29] dark:text-[#C4D9B4]',
  },
  {
    to: '/pantry',
    title: 'مطبخي',
    description: 'قولنا وش عندك، نقترح وصفات.',
    icon: Refrigerator,
    tint: 'bg-[#F6E4D4] text-[#7A4A2B] dark:bg-[#3B2D23] dark:text-[#E8C3A6]',
  },
  {
    to: '/planner',
    title: 'خطة الأسبوع',
    description: 'رتّب الفطور والغداء والعشاء.',
    icon: CalendarDays,
    tint: 'bg-[#F8EACB] text-[#7C5C1E] dark:bg-[#3B3221] dark:text-[#E7C98C]',
  },
  {
    to: '/shopping',
    title: 'قائمة التسوق',
    description: 'اجمع المقادير ورتّبها بالسوق.',
    icon: ShoppingBasket,
    tint: 'bg-[#DCEDE4] text-[#3F6352] dark:bg-[#243630] dark:text-[#A9D3C0]',
  },
  {
    to: '/calculator',
    title: 'الحاسبة',
    description: 'وحدات، بدائل، ومقاييس المطبخ.',
    icon: Calculator,
    tint: 'bg-[#EEE5CF] text-[#6A5B31] dark:bg-[#34301F] dark:text-[#DDCFA0]',
  },
  {
    to: '/journal',
    title: 'دفتر الطبخ',
    description: 'سجّل تجارب العائلة وملاحظاتها.',
    icon: NotebookPen,
    tint: 'bg-[#F7DDD9] text-[#8A4640] dark:bg-[#3D2825] dark:text-[#EEB8AD]',
  },
];

export function HomePage() {
  useDocumentTitle('');
  const recipes = useRecipes();
  const ratings = useRecipeRatings();
  const continueCooking = useContinueCooking();
  const recentlyViewed = useSettingsStore((state) => state.recentlyViewed);
  const setSearchOpen = useUiStore((state) => state.setSearchOpen);
  const tip = tipOfTheDay();
  const featured = recipes.filter((recipe) => recipe.featured).slice(0, 8);
  const recent = recentlyViewed
    .map((id) => recipes.find((recipe) => recipe.id === id))
    .filter((recipe): recipe is NonNullable<typeof recipe> => Boolean(recipe))
    .slice(0, 4);
  const familyCount = recipes.filter((recipe) => !recipe.isSample).length;

  return (
    <div className="page-container">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2rem] border border-line bg-[linear-gradient(135deg,#FBEADB,#FFF8EF_50%,#EDF1E5)] p-5 shadow-soft dark:bg-[linear-gradient(135deg,#2c231d,#191714_55%,#23271f)] sm:rounded-[2.6rem] sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -end-16 -top-20 h-64 w-64 rounded-full bg-peach/50 blur-3xl dark:bg-[#4a3628]/40" />
        <div className="pointer-events-none absolute -bottom-24 start-1/3 h-64 w-64 rounded-full bg-[#DCE7CF]/60 blur-3xl dark:bg-[#2f3b29]/30" />
        <div className="relative grid items-center gap-7 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <Badge tone="brand" className="gap-1.5 px-3 py-1.5">
              <Sparkles className="h-3.5 w-3.5" /> مطبخ العائلة على جهازك
            </Badge>
            <h1 className="mt-4 font-display text-[2.1rem] font-extrabold leading-[1.28] sm:text-5xl lg:text-[3.2rem]">
              لا تشيلي همّ المطبخ..
              <span className="mt-1 block text-gradient">فزعة أخوك معك خطوة بخطوة!</span>
            </h1>
            <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted sm:text-base">
              وصفات العائلة، مؤقتات دقيقة، حلول سريعة لمواقف المطبخ، ودفتر يحفظ تجاربكم. كل شي شغّال بدون إنترنت،
              وبياناتكم تبقى عندكم.
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Button size="lg" onClick={() => setSearchOpen(true)} icon={<Search className="h-5 w-5" />}>
                وش نطبخ اليوم؟
              </Button>
              <Link
                to="/recipes"
                className="inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-6 text-base font-semibold text-ink transition hover:border-caramel hover:bg-elevated"
              >
                <UtensilsCrossed className="h-5 w-5" />
                تصفّح الوصفات
              </Link>
            </div>

            <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm">
              <div>
                <dt className="text-xs text-muted">وصفات جاهزة</dt>
                <dd className="text-lg font-extrabold">{recipes.length}+</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">حلول مطبخية</dt>
                <dd className="text-lg font-extrabold">{sosGuides.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">بدائل مكونات</dt>
                <dd className="text-lg font-extrabold">{substitutions.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">وصفاتكم</dt>
                <dd className="text-lg font-extrabold">{familyCount}</dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative overflow-hidden rounded-[1.8rem] border-4 border-white/70 shadow-lift dark:border-[#3b342c]">
              <ImageWithFallback
                src="/images/kitchen.jpg"
                alt="مطبخ دافئ فيه مكونات طازجة"
                className="aspect-[4/3] w-full"
                imgClassName="transition duration-700 hover:scale-105"
                eager
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2a1d14]/45 via-transparent to-transparent" />
              <div className="absolute bottom-3 start-3 end-3 rounded-2xl bg-[#fff8ef]/93 p-3 backdrop-blur dark:bg-[#24211d]/93">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#70452E] dark:text-[#d3a77b]">
                  <ChefHat className="h-4 w-4" /> نصيحة اليوم
                </p>
                <p className="mt-0.5 line-clamp-2 text-[0.78rem] font-medium leading-relaxed text-[#3d2a1d] dark:text-[#f5ebdd]">
                  {tip.title}
                </p>
              </div>
            </div>
            <div className="absolute -start-3 -top-3 hidden rotate-[-4deg] items-center gap-2 rounded-2xl bg-[#B3413A] px-3 py-2 text-white shadow-lift sm:flex">
              <Timer className="h-4 w-4" />
              <span className="text-xs font-bold">مؤقتات ما تتوقف</span>
            </div>
          </div>
        </div>
      </section>

      {/* Continue cooking */}
      {continueCooking && (
        <section className="mt-6 sm:mt-8">
          <div className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <ImageWithFallback
                src={continueCooking.recipe.image}
                alt={continueCooking.recipe.title}
                className="h-16 w-16 shrink-0 rounded-2xl"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-caramel">كمّل من وين وقفت</p>
                <h2 className="truncate font-display text-lg font-bold">{continueCooking.recipe.title}</h2>
                <p className="mt-0.5 text-xs text-muted">
                  وصلت للخطوة {continueCooking.progress.stepIndex + 1} من {continueCooking.recipe.steps.length}
                </p>
              </div>
            </div>
            <Link
              to={`/cook/${continueCooking.recipe.id}`}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-sm font-bold text-[#fff8ef] transition hover:bg-brand-strong dark:text-[#221a13]"
            >
              <ChefHat className="h-4 w-4" /> كمّل الطبخ
            </Link>
          </div>
        </section>
      )}

      {/* Quick tools */}
      <section className="mt-8">
        <SectionHeading
          eyebrow="وين تبي تروح؟"
          title="فزعات سريعة"
          description="كل أداة تحل لك شي في المطبخ — بدون ما تحتاج تسجّل أو تدوّر كثير."
          action={
            <Link to="/settings" className="hidden items-center gap-1 text-sm font-bold text-brand sm:flex">
              إعدادات <ArrowLeft className="h-4 w-4" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK_TOOLS.map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="group flex flex-col rounded-2xl border border-line bg-surface p-3.5 shadow-soft transition hover:-translate-y-1 hover:border-caramel"
            >
              <span className={`mb-3 grid h-11 w-11 place-items-center rounded-2xl ${tool.tint}`}>
                <tool.icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold">{tool.title}</span>
              <span className="mt-1 text-[0.72rem] leading-relaxed text-muted">{tool.description}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="mt-9">
        <SectionHeading
          eyebrow="على مزاجك"
          title="تصفّح حسب النوع"
          action={
            <Link to="/recipes" className="flex items-center gap-1 text-sm font-bold text-brand">
              الكل <ArrowLeft className="h-4 w-4" />
            </Link>
          }
        />
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {CATEGORIES.map((category) => (
            <Link
              key={category.id}
              to={`/recipes?category=${category.id}`}
              className={`flex shrink-0 items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition hover:-translate-y-0.5 ${category.tint}`}
            >
              <span className="text-base">{category.emoji}</span>
              {category.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="mt-9">
        <SectionHeading
          eyebrow="مجرّبة في البيت"
          title="وصفات مختارة"
          description="أطباق نحبها في العائلة، ومكتوبة بمقادير واضحة وخطوات مرتبة."
          action={
            <Link to="/recipes" className="flex items-center gap-1 text-sm font-bold text-brand">
              كل الوصفات <ArrowLeft className="h-4 w-4" />
            </Link>
          }
        />
        <RecipeGrid recipes={featured} ratings={ratings} />
      </section>

      {/* Recent */}
      {recent.length > 0 && (
        <section className="mt-9">
          <SectionHeading title="شفتها قريب" description="آخر الوصفات اللي فتحتها، عشان ترجع لها بسرعة." />
          <RecipeGrid recipes={recent} ratings={ratings} />
        </section>
      )}

      {/* SOS + tip */}
      <section className="mt-9 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line/80 p-5">
            <div>
              <p className="text-xs font-bold text-[#48603A] dark:text-[#C4D9B4]">لا تخلّي المشكلة تخرب الطبخة</p>
              <h2 className="mt-1 font-display text-xl font-bold">فزعة المطبخ</h2>
            </div>
            <LifeBuoy className="h-9 w-9 text-[#48603A] dark:text-[#C4D9B4]" />
          </div>
          <div className="grid gap-1 p-3 sm:grid-cols-2">
            {sosGuides.slice(0, 6).map((guide) => (
              <Link
                key={guide.id}
                to={`/kitchen-sos?guide=${guide.id}`}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-peach/40 dark:hover:bg-elevated"
              >
                <span className="line-clamp-1">{guide.title}</span>
              </Link>
            ))}
          </div>
          <div className="border-t border-line/70 p-4">
            <Link to="/kitchen-sos" className="inline-flex items-center gap-1 text-sm font-bold text-brand">
              كل الحلول <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="surface-card flex flex-col justify-between gap-4 bg-[linear-gradient(150deg,#F8EACB,#FFF8EF)] p-5 dark:bg-[linear-gradient(150deg,#332b1f,#24211d)]">
          <div>
            <span className="inline-flex rounded-full bg-white/70 px-2.5 py-1 text-[0.7rem] font-bold text-[#7C5C1E] dark:bg-[#3B3221] dark:text-[#E7C98C]">
              نصيحة اليوم · {tip.tag}
            </span>
            <h2 className="mt-3 font-display text-xl font-bold">{tip.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{tip.body}</p>
          </div>
          <div className="flex items-center justify-between border-t border-[#E6D3B3]/70 pt-3 text-xs text-[#7C5C1E] dark:border-[#4a3d27] dark:text-[#E7C98C]">
            <span>{formatDateAr(new Date().toISOString())}</span>
            <Link to="/journal" className="inline-flex items-center gap-1 font-bold text-brand">
              <BookOpen className="h-4 w-4" /> دوّن تجربتك
            </Link>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mt-9 overflow-hidden rounded-[2rem] bg-brand p-6 text-[#fff8ef] shadow-lift sm:p-8 dark:bg-[#2b2520] dark:text-[#f5ebdd]">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold text-[#F5D7C5] dark:text-[#d3a77b]">
              <Heart className="h-4 w-4" /> وصفات العائلة تستاهل تبقى
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold">أضف وصفتك الخاصة، وخلّها في كتاب العائلة.</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#fff8ef]/75 dark:text-[#f5ebdd]/70">
              اكتب وصفتك، ارفع صورة، وحدد الخطوات والمؤقتات. تقدر تطبع الكتاب كامل أو تصدّر نسخة احتياطية.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              to="/recipes/new"
              className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#fff8ef] px-5 text-sm font-bold text-[#5a3521] transition hover:bg-white dark:bg-[#d3a77b] dark:text-[#221a13]"
            >
              <UtensilsCrossed className="h-4 w-4" /> أضف وصفة
            </Link>
            <Link
              to="/cookbook"
              className="inline-flex h-12 items-center gap-2 rounded-2xl border border-[#fff8ef]/35 px-5 text-sm font-bold text-[#fff8ef] transition hover:bg-white/10 dark:border-[#f5ebdd]/25 dark:text-[#f5ebdd]"
            >
              <BookOpen className="h-4 w-4" /> كتاب العائلة
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

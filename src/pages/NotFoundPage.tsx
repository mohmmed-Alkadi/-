import { Link } from 'react-router-dom';
import { ArrowLeft, Home, LifeBuoy, Search, UtensilsCrossed } from 'lucide-react';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { useUiStore } from '@/store/uiStore';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  useDocumentTitle('الصفحة غير موجودة');
  const setSearchOpen = useUiStore((state) => state.setSearchOpen);

  return (
    <div className="page-container flex min-h-[60vh] max-w-3xl flex-col items-center justify-center text-center">
      <p className="font-display text-[5.5rem] font-extrabold leading-none text-gradient sm:text-[7rem]">٤٠٤</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">هذي الصفحة مو موجودة</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        يمكن الرابط قديم، أو كتبناه غلط. لا تشيل هم — مطبخك كله موجود، وبنرجعك على الطريق.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link
          to="/"
          className="inline-flex h-11 items-center gap-2 rounded-2xl bg-brand px-5 text-sm font-bold text-[#fff8ef] transition hover:bg-brand-strong dark:text-[#221a13]"
        >
          <Home className="h-4 w-4" /> الرئيسية
        </Link>
        <Link
          to="/recipes"
          className="inline-flex h-11 items-center gap-2 rounded-2xl border border-line bg-surface px-5 text-sm font-bold text-ink transition hover:border-caramel"
        >
          <UtensilsCrossed className="h-4 w-4" /> الوصفات
        </Link>
        <Button variant="secondary" onClick={() => setSearchOpen(true)} icon={<Search className="h-4 w-4" />}>
          ابحث
        </Button>
      </div>

      <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
        <Link
          to="/kitchen-sos"
          className="surface-card flex items-center gap-3 p-4 text-start transition hover:border-caramel"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#E5EEDC] text-[#48603A] dark:bg-[#2F3B29] dark:text-[#C4D9B4]">
            <LifeBuoy className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold">فزعة المطبخ</span>
            <span className="block text-[0.7rem] text-muted">حلول سريعة لمواقف الطبخ</span>
          </span>
          <ArrowLeft className="ms-auto h-4 w-4 text-muted" />
        </Link>
        <Link
          to="/shopping"
          className="surface-card flex items-center gap-3 p-4 text-start transition hover:border-caramel"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#DCEDE4] text-[#3F6352] dark:bg-[#243630] dark:text-[#A9D3C0]">
            <UtensilsCrossed className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold">قائمة التسوق</span>
            <span className="block text-[0.7rem] text-muted">شوف قوائمك المحفوظة</span>
          </span>
          <ArrowLeft className="ms-auto h-4 w-4 text-muted" />
        </Link>
      </div>
    </div>
  );
}

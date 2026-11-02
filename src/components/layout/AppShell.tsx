import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Mail, WifiOff } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { BottomNav } from '@/components/layout/BottomNav';
import { MoreMenu } from '@/components/layout/MoreMenu';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { GlobalSearch } from '@/components/search/GlobalSearch';
import { ToastHost } from '@/components/feedback/ToastHost';
import { ConfirmHost } from '@/components/feedback/ConfirmHost';
import { TimerDock } from '@/features/timer/TimerDock';
import { BrandLockup } from '@/components/ui/Brand';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { useUiStore } from '@/store/uiStore';
import { useOnlineStatus } from '@/hooks/useEnvironment';
import { shareWebsiteOnWhatsApp } from '@/services/share';
import { toastError, toastSuccess } from '@/store/feedbackStore';

export function AppShell() {
  const location = useLocation();
  const online = useOnlineStatus();
  const setSearchOpen = useUiStore((state) => state.setSearchOpen);
  const isCooking = location.pathname.startsWith('/cook/');
  const isPrint = new URLSearchParams(location.search).get('print') === '1';

  const shareWebsite = async () => {
    const result = await shareWebsiteOnWhatsApp();
    if (result === 'opened') {
      toastSuccess('فتحنا واتساب', 'اختاري المحادثة وأرسلي رابط الموقع، يعطيك العافية.');
    } else if (result === 'copied') {
      toastSuccess('نسخنا رسالة المشاركة', 'افتحي واتساب والصقيها في أي محادثة.');
    } else {
      toastError('ما قدرنا نفتح واتساب', 'جرّبي مرة ثانية أو انسخي رابط الموقع يدوياً.');
    }
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [setSearchOpen]);

  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollToTop />
      {!isCooking && <Header />}
      {!online && !isCooking && (
        <div className="no-print border-b border-[#E7C98C] bg-[#F7E7CC] px-4 py-2 text-center text-xs font-semibold text-[#7A5A24] dark:border-[#4a3d27] dark:bg-[#3B3221] dark:text-[#E7C98C]">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" /> أنت غير متصل، لكن وصفاتك وبياناتك المحفوظة تشتغل عادي.
          </span>
        </div>
      )}

      <main className={isCooking ? 'flex-1' : 'flex-1'}>
        <Outlet />
      </main>

      {!isCooking && !isPrint && (
        <footer className="no-print mt-6 border-t border-line/70 bg-surface/50">
          <div className="mx-auto flex w-full max-w-app flex-col gap-5 px-4 py-8 pb-28 sm:px-6 md:flex-row md:items-start md:justify-between md:pb-8 lg:px-8">
            <div className="max-w-md">
              <BrandLockup />
              <p className="mt-3 text-sm leading-relaxed text-muted">
                مساعد طبخ عائلي يحفظ وصفاتكم وملاحظاتكم على جهازكم. بدون حسابات، وبدون رفع بياناتكم لأي مكان.
              </p>
              <p className="mt-3 rounded-2xl border border-line/70 bg-peach/35 px-3.5 py-2.5 text-sm font-semibold leading-relaxed text-brand dark:bg-elevated dark:text-brand">
                يا هلا بأجمل خوات.. مطبخكم منوّر، وأخوكن دايم بالخدمة 🌸
              </p>
            </div>
            <div className="flex flex-col gap-4 md:items-end">
              <nav aria-label="روابط الفوتر" className="grid grid-cols-2 gap-x-10 gap-y-1.5 text-sm sm:grid-cols-3">
                <Link className="py-1 text-muted transition hover:text-brand" to="/recipes">
                  الوصفات
                </Link>
                <Link className="py-1 text-muted transition hover:text-brand" to="/kitchen-sos">
                  فزعة المطبخ
                </Link>
                <Link className="py-1 text-muted transition hover:text-brand" to="/pantry">
                  مطبخي
                </Link>
                <Link className="py-1 text-muted transition hover:text-brand" to="/planner">
                  خطة الأسبوع
                </Link>
                <Link className="py-1 text-muted transition hover:text-brand" to="/cookbook">
                  كتاب العائلة
                </Link>
                <Link className="py-1 text-muted transition hover:text-brand" to="/settings">
                  الإعدادات
                </Link>
              </nav>
              <button
                type="button"
                onClick={() => void shareWebsite()}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-[#B9DCCB] bg-[#E8F5EC] px-4 text-sm font-bold text-[#176B45] transition hover:border-[#8FC9AD] hover:bg-[#DDF0E4] dark:border-[#2F5A45] dark:bg-[#1F352A] dark:text-[#A9E0C2]"
              >
                <WhatsAppIcon className="h-4 w-4" />
                شارك الموقع مع خواتك
              </button>
            </div>
          </div>
          <div className="border-t border-line/60">
            <div className="mx-auto flex w-full max-w-app flex-col items-center gap-2 px-4 py-4 text-center md:flex-row md:items-center md:justify-between md:text-start">
              <p className="text-[0.72rem] leading-relaxed text-muted">
                فزعة أخوك © {new Date().getFullYear()} — صُنع بحب لمطبخ العائلة. بياناتك محفوظة على جهازك.
              </p>
              <div className="flex flex-col items-center gap-1.5 text-[0.72rem] text-muted sm:flex-row sm:gap-4">
                <span className="font-semibold text-ink/80">تصميم : المهندس محمد القاضي</span>
                <a
                  href="mailto:mohmmed2005ing@gmail.com"
                  className="inline-flex items-center gap-1.5 text-muted transition hover:text-brand"
                  dir="ltr"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden />
                  mohmmed2005ing@gmail.com
                </a>
              </div>
            </div>
          </div>
        </footer>
      )}

      {!isPrint && (
        <>
          <BottomNav />
          <TimerDock />
        </>
      )}
      <GlobalSearch />
      <MoreMenu />
      <ToastHost />
      <ConfirmHost />
    </div>
  );
}

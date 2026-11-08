import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';

/**
 * With `registerType: 'prompt'` a new service worker waits instead of taking
 * over a running page. This banner lets the user apply the update at a safe
 * moment (the page reloads immediately), so old cached JavaScript files are
 * never mixed with a new HTML shell. IndexedDB and localStorage are untouched.
 */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      if (!registration) return;
      // Check for a new deployment while the app stays open.
      window.setInterval(() => {
        void registration.update().catch(() => undefined);
      }, 60 * 60 * 1000);
      // Keeps the parameter referenced for older lint configs.
      void swUrl;
    },
  });

  const applyUpdate = async () => {
    await updateServiceWorker(true);
    // vite-plugin-pwa reloads on the workbox "controlling" event only when it
    // saw a controller at registration time. On a first install (or when the
    // event is missed) that flag is false, so reload explicitly once the new
    // worker takes over. Reloading is safe: IndexedDB/localStorage stay intact.
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) {
      window.location.reload();
      return;
    }
    let reloaded = false;
    const reload = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
    window.setTimeout(reload, 1500);
  };

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed inset-x-3 bottom-24 z-[80] mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-lift sm:bottom-6"
    >
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-peach/70 text-brand dark:bg-elevated">
        <RefreshCw className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">تحديث جديد متوفر</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">
          حدّث الآن لتحصل على آخر نسخة. وصفاتك وملاحظاتك محفوظة ولن تُمس.
        </p>
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={() => void applyUpdate()}
            className="inline-flex h-9 items-center rounded-xl bg-brand px-3.5 text-sm font-bold text-[#fff8ef] transition hover:bg-brand-strong dark:text-[#221a13]"
          >
            تحديث الآن
          </button>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            className="inline-flex h-9 items-center rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition hover:border-caramel"
          >
            لاحقاً
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        aria-label="إغلاق"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-peach/50 hover:text-ink dark:hover:bg-elevated"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

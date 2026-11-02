import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Menu, Moon, Search, Sun, Timer } from 'lucide-react';
import { BrandLockup } from '@/components/ui/Brand';
import { PRIMARY_NAV } from '@/app/navigation';
import { useUiStore } from '@/store/uiStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useTimers, formatTimerDisplay } from '@/features/timer/TimerProvider';
import { cn } from '@/utils/helpers';

export function Header() {
  const location = useLocation();
  const setSearchOpen = useUiStore((state) => state.setSearchOpen);
  const setMoreOpen = useUiStore((state) => state.setMoreOpen);
  const setTimersOpen = useUiStore((state) => state.setTimersOpen);
  const theme = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const { nextTimer, runningCount } = useTimers();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!nextTimer) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [nextTimer]);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const remaining = nextTimer?.targetEnd ? Math.max(0, Math.ceil((nextTimer.targetEnd - now) / 1000)) : 0;

  return (
    <header className="glass-header sticky top-0 z-50 border-b border-line/70">
      <div className="mx-auto flex h-[68px] w-full max-w-app items-center gap-3 px-4 sm:px-6 lg:px-8">
        <NavLink to="/" className="shrink-0 rounded-2xl" aria-label="فزعة أخوك — الرئيسية">
          <BrandLockup compact className="hidden sm:flex" />
          <BrandLockup compact className="sm:hidden max-[359px]:[&>span:last-child]:hidden" />
        </NavLink>

        <nav className="mx-auto hidden items-center gap-0.5 lg:flex" aria-label="التنقل الرئيسي">
          {PRIMARY_NAV.slice(0, 4).map((item) => {
            const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={cn(
                  'flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition',
                  active ? 'bg-peach/70 text-brand dark:bg-elevated dark:text-brand' : 'text-muted hover:bg-peach/40 hover:text-ink dark:hover:bg-elevated',
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="ms-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden h-10 items-center gap-2 rounded-2xl border border-line bg-surface/80 px-3 text-sm text-muted transition hover:border-caramel hover:text-ink sm:flex"
          >
            <Search className="h-4 w-4" />
            <span className="hidden md:inline">دوّر وصفة أو حل…</span>
            <kbd className="hidden rounded-md border border-line bg-elevated px-1.5 py-0.5 text-[0.65rem] font-sans md:inline">
              Ctrl K
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-2xl text-ink transition hover:bg-peach/60 sm:hidden dark:hover:bg-elevated"
            aria-label="بحث"
          >
            <Search className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setTimersOpen(true)}
            className={cn(
              'relative flex h-10 items-center gap-1.5 rounded-2xl px-2.5 transition',
              runningCount
                ? 'bg-brand text-[#fff8ef] dark:text-[#221a13]'
                : 'text-ink hover:bg-peach/60 dark:hover:bg-elevated',
            )}
            aria-label={runningCount ? `المؤقتات، ${runningCount} شغّال` : 'المؤقتات'}
          >
            <Timer className="h-5 w-5" />
            {nextTimer ? (
              <span className="min-w-[3.1rem] text-xs font-bold tabular-nums" dir="ltr">
                {formatTimerDisplay(remaining)}
              </span>
            ) : (
              <span className="hidden text-xs font-semibold sm:inline">مؤقت</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className="grid h-10 w-10 place-items-center rounded-2xl text-ink transition hover:bg-peach/60 dark:hover:bg-elevated"
            aria-label={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-2xl text-ink transition hover:bg-peach/60 dark:hover:bg-elevated lg:hidden"
            aria-label="المزيد من الأقسام"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}

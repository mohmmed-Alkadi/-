import { useNavigate } from 'react-router-dom';
import { Moon, Search, Sun } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { MORE_NAV } from '@/app/navigation';
import { useUiStore } from '@/store/uiStore';
import { useSettingsStore } from '@/store/settingsStore';
import { cn } from '@/utils/helpers';

export function MoreMenu() {
  const navigate = useNavigate();
  const open = useUiStore((state) => state.moreOpen);
  const setOpen = useUiStore((state) => state.setMoreOpen);
  const setSearchOpen = useUiStore((state) => state.setSearchOpen);
  const theme = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="كل الأقسام" description="كل شي تحتاجه لمطبخ العائلة في مكان واحد." size="md">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setSearchOpen(true);
          }}
          className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-elevated/50 p-3.5 text-start transition hover:border-caramel"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-peach/70 text-brand dark:bg-[#3a332b]">
            <Search className="h-[18px] w-[18px]" />
          </span>
          <span className="text-sm font-bold">البحث</span>
          <span className="text-[0.7rem] leading-snug text-muted">دوّر في كل شي</span>
        </button>
        {MORE_NAV.map((item) => (
          <button
            key={item.to}
            type="button"
            onClick={() => go(item.to)}
            className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-elevated/50 p-3.5 text-start transition hover:border-caramel"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-peach/70 text-brand dark:bg-[#3a332b]">
              <item.icon className="h-[18px] w-[18px]" />
            </span>
            <span className="text-sm font-bold">{item.label}</span>
            {item.description && <span className="text-[0.7rem] leading-snug text-muted">{item.description}</span>}
          </button>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between rounded-2xl border border-line bg-elevated/50 p-3">
        <div>
          <p className="text-sm font-bold">المظهر</p>
          <p className="text-xs text-muted">{isDark ? 'الوضع الداكن مفعّل' : 'الوضع الفاتح مفعّل'}</p>
        </div>
        <button
          type="button"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          className={cn(
            'relative flex h-10 w-[74px] items-center rounded-full border border-line bg-surface p-1 transition',
            isDark && 'bg-[#2c2822]',
          )}
          aria-label={isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
        >
          <span
            className={cn(
              'grid h-8 w-8 place-items-center rounded-full bg-peach text-brand transition-transform dark:bg-[#4a4238]',
              isDark ? '-translate-x-8' : 'translate-x-0',
            )}
          >
            {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </span>
        </button>
      </div>
    </Dialog>
  );
}

import { NavLink, useLocation } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { useUiStore } from '@/store/uiStore';
import { PRIMARY_NAV } from '@/app/navigation';
import { cn } from '@/utils/helpers';

const ITEMS = PRIMARY_NAV.slice(0, 4);

export function BottomNav() {
  const location = useLocation();
  const setMoreOpen = useUiStore((state) => state.setMoreOpen);
  const moreActive = !ITEMS.some((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));

  return (
    <nav
      className="bottom-nav safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-surface/95 backdrop-blur-xl lg:hidden"
      aria-label="التنقل السفلي"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-stretch px-1 pt-1">
        {ITEMS.map((item) => {
          const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                'relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[0.68rem] font-bold transition',
                active ? 'text-brand' : 'text-muted hover:text-ink',
              )}
            >
              <item.icon className={cn('h-[22px] w-[22px]', active && 'stroke-[2.4]')} />
              <span>{item.label}</span>
              {active && <span className="absolute top-0 h-1 w-7 rounded-full bg-caramel" />}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={cn(
            'relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[0.68rem] font-bold transition',
            moreActive ? 'text-brand' : 'text-muted hover:text-ink',
          )}
        >
          <MoreHorizontal className={cn('h-[22px] w-[22px]', moreActive && 'stroke-[2.4]')} />
          <span>المزيد</span>
          {moreActive && <span className="absolute top-0 h-1 w-7 rounded-full bg-caramel" />}
        </button>
      </div>
    </nav>
  );
}

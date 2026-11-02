import { useEffect } from 'react';
import { useSettingsStore } from '@/store/settingsStore';

const THEME_COLORS = { light: '#FFF8EF', dark: '#191714' } as const;

/** Applies theme, font scale and motion preferences to the document. */
export function useTheme() {
  const theme = useSettingsStore((state) => state.theme);
  const fontScale = useSettingsStore((state) => state.fontScale);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', isDark);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', isDark ? THEME_COLORS.dark : THEME_COLORS.light);
    };
    apply();
    if (theme === 'system') {
      media.addEventListener('change', apply);
      return () => media.removeEventListener('change', apply);
    }
    return undefined;
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', String(fontScale));
  }, [fontScale]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || prefersReduced) document.documentElement.setAttribute('data-motion', 'reduced');
    else document.documentElement.removeAttribute('data-motion');
  }, [reducedMotion]);
}

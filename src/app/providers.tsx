import type { ReactNode } from 'react';
import { TimerProvider } from '@/features/timer/TimerProvider';
import { useTheme } from '@/hooks/useTheme';

export function AppProviders({ children }: { children: ReactNode }) {
  useTheme();
  return <TimerProvider>{children}</TimerProvider>;
}

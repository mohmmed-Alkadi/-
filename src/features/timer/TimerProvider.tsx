import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { PersistentTimer, RecipeStep } from '@/types';
import { nowIso, uid } from '@/utils/helpers';
import { useSettingsStore } from '@/store/settingsStore';
import { useToastStore } from '@/store/feedbackStore';
import { playChime, stopAllAudio, unlockAudio, vibrate } from '@/services/audio';

const STORAGE_KEY = 'fazat-timers-v1';

interface TimerContextValue {
  timers: PersistentTimer[];
  runningCount: number;
  nextTimer: PersistentTimer | null;
  createTimer: (input: { name: string; durationSeconds: number; recipeId?: string; stepId?: string }) => string;
  start: (id: string) => void;
  pause: (id: string) => void;
  reset: (id: string) => void;
  complete: (id: string) => void;
  addTime: (id: string, seconds: number) => void;
  remove: (id: string) => void;
  clearDone: () => void;
  rename: (id: string, name: string) => void;
  requestNotificationPermission: () => Promise<void>;
  notificationState: NotificationPermission | 'unsupported';
}

const TimerContext = createContext<TimerContextValue | null>(null);

function remainingFor(timer: PersistentTimer, now = Date.now()): number {
  if (timer.status === 'running' && timer.targetEnd) {
    return Math.max(0, Math.ceil((timer.targetEnd - now) / 1000));
  }
  return Math.max(0, timer.remainingSeconds);
}

function loadTimers(): PersistentTimer[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PersistentTimer[];
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed
      .filter((timer) => timer && timer.id && Number.isFinite(timer.durationSeconds))
      .map((timer) => {
        if (timer.status === 'running') {
          const remaining = remainingFor(timer, now);
          if (remaining <= 0) {
            return { ...timer, status: 'done', remainingSeconds: 0, targetEnd: null, updatedAt: nowIso() };
          }
          return { ...timer, remainingSeconds: remaining };
        }
        return timer;
      });
  } catch {
    return [];
  }
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const [timers, setTimers] = useState<PersistentTimer[]>(loadTimers);
  const timersRef = useRef(timers);
  timersRef.current = timers;
  const soundEnabled = useSettingsStore((state) => state.sound);
  const vibrationEnabled = useSettingsStore((state) => state.vibration);
  const pushToast = useToastStore((state) => state.push);
  const completionLock = useRef<Set<string>>(new Set());

  const notificationState: NotificationPermission | 'unsupported' =
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';

  // Persist every change. Absolute target timestamps keep timers accurate across refreshes.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(timers));
    } catch {
      // Storage may be full; timers still work in memory.
    }
  }, [timers]);

  // Unlock audio on the first gesture, as browsers require.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const finish = useCallback(
    (timer: PersistentTimer) => {
      if (completionLock.current.has(timer.id)) return;
      completionLock.current.add(timer.id);
      if (soundEnabled) playChime(0.16, { essential: true });
      if (vibrationEnabled) vibrate([200, 100, 200]);

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('خلص مؤقت فزعة أخوك ⏰', {
            body: timer.name,
            icon: '/icons/icon-192.png',
            tag: `timer-${timer.id}`,
          });
        } catch {
          // Notifications can fail in some contexts.
        }
      }
      pushToast({
        title: `خلص مؤقت: ${timer.name}`,
        description: 'الله يعطيك العافية، جهّز الخطوة التالية.',
        tone: 'success',
        duration: 8000,
        action: { label: 'إخفاء', onClick: () => undefined },
      });
    },
    [pushToast, soundEnabled, vibrationEnabled],
  );

  // Tick every 250ms but derive the value from the absolute target timestamp.
  useEffect(() => {
    const tick = () => {
      const current = timersRef.current;
      if (!current.some((timer) => timer.status === 'running')) return;
      const now = Date.now();
      let changed = false;
      const next = current.map((timer) => {
        if (timer.status !== 'running') return timer;
        const remaining = remainingFor(timer, now);
        if (remaining <= 0) {
          changed = true;
          const finished = { ...timer, remainingSeconds: 0, targetEnd: null, status: 'done' as const, updatedAt: nowIso() };
          finish(finished);
          return finished;
        }
        if (remaining !== timer.remainingSeconds) {
          changed = true;
          return { ...timer, remainingSeconds: remaining };
        }
        return timer;
      });
      if (changed) {
        timersRef.current = next;
        setTimers(next);
      }
    };
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [finish]);

  const createTimer = useCallback(
    ({ name, durationSeconds, recipeId, stepId }: { name: string; durationSeconds: number; recipeId?: string; stepId?: string }) => {
      const id = uid('timer');
      const now = nowIso();
      const timer: PersistentTimer = {
        id,
        name: name.trim() || 'مؤقت المطبخ',
        durationSeconds: Math.max(5, Math.round(durationSeconds)),
        remainingSeconds: Math.max(5, Math.round(durationSeconds)),
        targetEnd: Date.now() + Math.max(5, Math.round(durationSeconds)) * 1000,
        status: 'running',
        createdAt: now,
        updatedAt: now,
        recipeId,
        stepId,
      };
      completionLock.current.delete(id);
      setTimers((prev) => [timer, ...prev].slice(0, 12));
      unlockAudio();
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        pushToast({
          title: 'تبي تنبيه حتى لو كنت خارج الصفحة؟',
          description: 'فعّل إشعارات المتصفح للمؤقتات.',
          tone: 'info',
          duration: 7000,
          action: {
            label: 'تفعيل',
            onClick: () => {
              void Notification.requestPermission();
            },
          },
        });
      }
      return id;
    },
    [pushToast],
  );

  const start = useCallback((id: string) => {
    completionLock.current.delete(id);
    setTimers((prev) =>
      prev.map((timer) => {
        if (timer.id !== id) return timer;
        const remaining = timer.remainingSeconds > 0 ? timer.remainingSeconds : timer.durationSeconds;
        return {
          ...timer,
          status: 'running',
          remainingSeconds: remaining,
          targetEnd: Date.now() + remaining * 1000,
          updatedAt: nowIso(),
        };
      }),
    );
    unlockAudio();
  }, []);

  const pause = useCallback((id: string) => {
    setTimers((prev) =>
      prev.map((timer) => {
        if (timer.id !== id) return timer;
        const remaining = remainingFor(timer);
        return { ...timer, status: 'paused', remainingSeconds: remaining, targetEnd: null, updatedAt: nowIso() };
      }),
    );
  }, []);

  const reset = useCallback((id: string) => {
    completionLock.current.delete(id);
    stopAllAudio();
    setTimers((prev) =>
      prev.map((timer) =>
        timer.id === id
          ? {
              ...timer,
              status: 'idle',
              remainingSeconds: timer.durationSeconds,
              targetEnd: null,
              updatedAt: nowIso(),
            }
          : timer,
      ),
    );
  }, []);

  const complete = useCallback((id: string) => {
    stopAllAudio();
    setTimers((prev) =>
      prev.map((timer) =>
        timer.id === id
          ? { ...timer, status: 'done', remainingSeconds: 0, targetEnd: null, updatedAt: nowIso() }
          : timer,
      ),
    );
  }, []);

  const addTime = useCallback((id: string, seconds: number) => {
    setTimers((prev) =>
      prev.map((timer) => {
        if (timer.id !== id) return timer;
        if (timer.status === 'running' && timer.targetEnd) {
          return {
            ...timer,
            targetEnd: timer.targetEnd + seconds * 1000,
            remainingSeconds: Math.max(0, timer.remainingSeconds + seconds),
            updatedAt: nowIso(),
          };
        }
        return {
          ...timer,
          remainingSeconds: Math.max(0, timer.remainingSeconds + seconds),
          status: timer.status === 'done' && seconds > 0 ? 'paused' : timer.status,
          updatedAt: nowIso(),
        };
      }),
    );
  }, []);

  const remove = useCallback((id: string) => {
    completionLock.current.delete(id);
    stopAllAudio();
    setTimers((prev) => prev.filter((timer) => timer.id !== id));
  }, []);

  const clearDone = useCallback(() => setTimers((prev) => prev.filter((timer) => timer.status !== 'done')), []);

  const rename = useCallback((id: string, name: string) => {
    setTimers((prev) => prev.map((timer) => (timer.id === id ? { ...timer, name, updatedAt: nowIso() } : timer)));
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      pushToast({ title: 'الإشعارات غير مدعومة في هذا المتصفح', tone: 'warning' });
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      pushToast({ title: 'تم تفعيل إشعارات المؤقت', tone: 'success' });
    } else if (permission === 'denied') {
      pushToast({ title: 'الإشعارات مرفوضة', description: 'تقدر تفعلها من إعدادات الموقع في المتصفح.', tone: 'warning' });
    }
  }, [pushToast]);

  const runningCount = timers.filter((timer) => timer.status === 'running').length;
  const nextTimer = useMemo(() => {
    const running = timers.filter((timer) => timer.status === 'running' && timer.targetEnd);
    if (!running.length) return null;
    return running.reduce((soonest, timer) =>
      (timer.targetEnd ?? Infinity) < (soonest.targetEnd ?? Infinity) ? timer : soonest,
    );
  }, [timers]);

  const value: TimerContextValue = {
    timers,
    runningCount,
    nextTimer,
    createTimer,
    start,
    pause,
    reset,
    complete,
    addTime,
    remove,
    clearDone,
    rename,
    requestNotificationPermission,
    notificationState,
  };

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimers(): TimerContextValue {
  const context = useContext(TimerContext);
  if (!context) throw new Error('useTimers must be used inside TimerProvider');
  return context;
}

export function formatTimerDisplay(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function stepTimerName(recipeTitle: string, _step: RecipeStep, index: number): string {
  return `${recipeTitle} — الخطوة ${index + 1}`;
}

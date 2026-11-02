import { useCallback, useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: string, listener: () => void) => void;
}

interface WakeLockNavigator {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

export function useWakeLock() {
  const supported =
    typeof navigator !== 'undefined' && 'wakeLock' in (navigator as unknown as WakeLockNavigator);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wantedRef = useRef(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  const release = useCallback(async () => {
    wantedRef.current = false;
    try {
      await sentinelRef.current?.release();
    } catch {
      // The browser may already have released it.
    }
    sentinelRef.current = null;
    setActive(false);
  }, []);

  const request = useCallback(async () => {
    if (!supported) {
      setError('متصفحك ما يدعم إبقاء الشاشة مفتوحة. تقدر تعدّل إعدادات الشاشة يدوياً.');
      return false;
    }
    try {
      const nav = navigator as unknown as WakeLockNavigator;
      const sentinel = await nav.wakeLock!.request('screen');
      sentinelRef.current = sentinel;
      wantedRef.current = true;
      setActive(true);
      setError(null);
      sentinel.addEventListener('release', () => {
        if (!wantedRef.current) setActive(false);
      });
      return true;
    } catch {
      setError('تعذّر تفعيل إبقاء الشاشة مفتوحة. تأكد من إعدادات المتصفح أو استخدم الشاحن.');
      setActive(false);
      return false;
    }
  }, [supported]);

  useEffect(() => {
    const handleVisibility = async () => {
      if (document.visibilityState === 'visible' && wantedRef.current && !sentinelRef.current) {
        await request();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      void release();
    };
  }, [request, release]);

  return { supported, active, error, request, release };
}

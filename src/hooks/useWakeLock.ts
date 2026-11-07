import { useCallback, useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

interface WakeLockNavigator {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

export type WakeLockStatus = 'unsupported' | 'idle' | 'requesting' | 'active' | 'error';

const UNSUPPORTED_MESSAGE =
  'متصفحك ما يدعم إبقاء الشاشة مفتوحة. تقدر تمنع القفل من إعدادات الشاشة، أو تخلي الجهاز على الشاحن.';

/**
 * Keeps the screen awake while cooking.
 *
 * The hook keeps a single sentinel, never requests twice at the same time,
 * reacts when the browser releases the lock (tab hidden, battery saver), and
 * re-requests it when the page becomes visible again if the user still wants
 * it. Unmounting always releases the lock.
 */
export function useWakeLock() {
  const supported =
    typeof navigator !== 'undefined' && 'wakeLock' in (navigator as unknown as WakeLockNavigator);
  const [status, setStatus] = useState<WakeLockStatus>(supported ? 'idle' : 'unsupported');
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(supported ? null : UNSUPPORTED_MESSAGE);

  const wantedRef = useRef(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const inFlightRef = useRef<Promise<boolean> | null>(null);
  const mountedRef = useRef(true);
  const releaseListenerRef = useRef<(() => void) | null>(null);

  const detachSentinelListener = useCallback(() => {
    const sentinel = sentinelRef.current;
    const listener = releaseListenerRef.current;
    if (sentinel && listener) {
      sentinel.removeEventListener?.('release', listener);
    }
    releaseListenerRef.current = null;
  }, []);

  const release = useCallback(async () => {
    wantedRef.current = false;
    detachSentinelListener();
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    try {
      await sentinel?.release();
    } catch {
      // The browser may already have released it.
    }
    if (mountedRef.current) {
      setActive(false);
      setStatus('idle');
    }
  }, [detachSentinelListener]);

  const request = useCallback(async (): Promise<boolean> => {
    if (!supported) {
      setError(UNSUPPORTED_MESSAGE);
      setStatus('unsupported');
      return false;
    }
    if (sentinelRef.current && !sentinelRef.current.released) {
      wantedRef.current = true;
      setStatus('active');
      setActive(true);
      setError(null);
      return true;
    }
    if (inFlightRef.current) return inFlightRef.current;

    wantedRef.current = true;
    setStatus('requesting');
    setError(null);

    const run = (async () => {
      try {
        const nav = navigator as unknown as WakeLockNavigator;
        const sentinel = await nav.wakeLock!.request('screen');
        if (!mountedRef.current || !wantedRef.current) {
          // The user turned it off (or left) while the request was pending.
          try {
            await sentinel.release();
          } catch {
            // Already released.
          }
          if (mountedRef.current) {
            setActive(false);
            setStatus('idle');
          }
          return false;
        }

        sentinelRef.current = sentinel;
        const onRelease = () => {
          sentinelRef.current = null;
          releaseListenerRef.current = null;
          if (!mountedRef.current) return;
          setActive(false);
          // If the system released the lock (hidden tab, low battery) we keep
          // `wantedRef` true so visibilitychange can try again.
          setStatus('idle');
        };
        releaseListenerRef.current = onRelease;
        sentinel.addEventListener('release', onRelease);
        setActive(!sentinel.released);
        setStatus(sentinel.released ? 'idle' : 'active');
        return !sentinel.released;
      } catch {
        if (mountedRef.current) {
          setError(
            'تعذّر تفعيل إبقاء الشاشة مفتوحة. بعض المتصفحات تطلب تفعيلها بلمسة، أو تمنعها في وضع توفير الطاقة.',
          );
          setActive(false);
          setStatus('error');
        }
        return false;
      } finally {
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = run;
    return run;
  }, [supported]);

  useEffect(() => {
    mountedRef.current = true;
    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      if (!wantedRef.current) return;
      if (sentinelRef.current && !sentinelRef.current.released) return;
      void request();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      mountedRef.current = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      void release();
    };
  }, [request, release]);

  return { supported, status, active, error, request, release };
}

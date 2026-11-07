import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useWakeLock } from '@/hooks/useWakeLock';

class FakeSentinel {
  released = false;
  private listeners = new Set<() => void>();
  release = vi.fn(async () => {
    if (this.released) return;
    this.released = true;
    for (const listener of [...this.listeners]) listener();
  });
  addEventListener = vi.fn((type: string, listener: () => void) => {
    if (type === 'release') this.listeners.add(listener);
  });
  removeEventListener = vi.fn((type: string, listener: () => void) => {
    if (type === 'release') this.listeners.delete(listener);
  });
  emitRelease() {
    this.released = true;
    for (const listener of [...this.listeners]) listener();
  }
}

function stubWakeLock(create: () => Promise<FakeSentinel>) {
  const request = vi.fn(create);
  Object.defineProperty(navigator, 'wakeLock', {
    configurable: true,
    value: { request },
  });
  return request;
}

afterEach(() => {
  delete (navigator as unknown as { wakeLock?: unknown }).wakeLock;
  vi.restoreAllMocks();
});

describe('useWakeLock', () => {
  it('reports unsupported browsers and does not fake success', async () => {
    const { result } = renderHook(() => useWakeLock());
    expect(result.current.supported).toBe(false);
    expect(result.current.status).toBe('unsupported');
    expect(result.current.error).toBeTruthy();

    let ok = true;
    await act(async () => {
      ok = await result.current.request();
    });
    expect(ok).toBe(false);
    expect(result.current.active).toBe(false);
  });

  it('requests a single sentinel and releases it', async () => {
    const sentinel = new FakeSentinel();
    const request = stubWakeLock(async () => sentinel);
    const { result } = renderHook(() => useWakeLock());

    await act(async () => {
      await result.current.request();
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith('screen');
    expect(result.current.status).toBe('active');
    expect(result.current.active).toBe(true);

    // Requesting again while active must not create a second sentinel.
    await act(async () => {
      await result.current.request();
    });
    expect(request).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.release();
    });
    expect(sentinel.release).toHaveBeenCalledTimes(1);
    expect(result.current.active).toBe(false);
    expect(result.current.status).toBe('idle');
  });

  it('reacts when the browser releases the lock and re-requests on visibility', async () => {
    const first = new FakeSentinel();
    const second = new FakeSentinel();
    let count = 0;
    const request = stubWakeLock(async () => {
      count += 1;
      return count === 1 ? first : second;
    });
    const { result } = renderHook(() => useWakeLock());

    await act(async () => {
      await result.current.request();
    });
    expect(result.current.active).toBe(true);

    act(() => {
      first.emitRelease();
    });
    expect(result.current.active).toBe(false);
    expect(result.current.status).toBe('idle');

    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(result.current.active).toBe(true);
  });

  it('reports a rejected request as an error', async () => {
    stubWakeLock(async () => {
      throw new Error('NotAllowedError');
    });
    const { result } = renderHook(() => useWakeLock());

    await act(async () => {
      await result.current.request();
    });
    expect(result.current.status).toBe('error');
    expect(result.current.active).toBe(false);
    expect(result.current.error).toContain('تعذّر');
  });

  it('always releases the sentinel on unmount', async () => {
    const sentinel = new FakeSentinel();
    stubWakeLock(async () => sentinel);
    const { result, unmount } = renderHook(() => useWakeLock());

    await act(async () => {
      await result.current.request();
    });
    expect(result.current.active).toBe(true);

    unmount();
    await waitFor(() => expect(sentinel.release).toHaveBeenCalled());
  });
});

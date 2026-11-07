import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

describe('useDebouncedValue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the first value immediately', () => {
    const { result } = renderHook(() => useDebouncedValue('كبسة', 200));
    expect(result.current).toBe('كبسة');
  });

  it('waits for the delay before publishing the latest value', () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 200), {
      initialProps: { value: '' },
    });

    rerender({ value: 'ك' });
    rerender({ value: 'كب' });
    rerender({ value: 'كبسة' });
    expect(result.current).toBe('');

    act(() => {
      vi.advanceTimersByTime(199);
    });
    expect(result.current).toBe('');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('كبسة');
  });

  it('supports disabling the delay', () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 0), {
      initialProps: { value: 'أ' },
    });
    rerender({ value: 'أرز' });
    expect(result.current).toBe('أرز');
  });
});

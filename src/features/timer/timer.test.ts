import { describe, expect, it } from 'vitest';
import { formatTimerDisplay } from '@/features/timer/TimerProvider';

describe('timer formatting', () => {
  it('formats minutes and seconds', () => {
    expect(formatTimerDisplay(0)).toBe('00:00');
    expect(formatTimerDisplay(65)).toBe('01:05');
    expect(formatTimerDisplay(600)).toBe('10:00');
  });

  it('adds hours when needed', () => {
    expect(formatTimerDisplay(3661)).toBe('1:01:01');
  });

  it('never shows negative time', () => {
    expect(formatTimerDisplay(-20)).toBe('00:00');
  });
});

import { describe, expect, it } from 'vitest';
import { describeScale, roundQuantity, scaleAmount, scaleIngredients } from '@/utils/scaling';

describe('recipe scaling', () => {
  it('rounds cup and spoon amounts to kitchen fractions', () => {
    expect(roundQuantity(1.01, 'كوب')).toBe(1);
    expect(roundQuantity(0.5, 'ملعقة كبيرة')).toBe(0.5);
    expect(roundQuantity(153, 'جرام')).toBe(155);
  });

  it('scales amounts by servings', () => {
    expect(scaleAmount(2, 4, 8, 'كوب')).toBe(4);
    expect(scaleAmount(3, 4, 6, 'حبة')).toBe(4.5);
    expect(scaleAmount(200, 4, 8, 'جرام')).toBe(400);
    expect(scaleAmount(undefined, 4, 8, 'كوب')).toBeUndefined();
  });

  it('never divides by zero', () => {
    expect(scaleAmount(5, 0, 4)).toBe(5);
    expect(scaleAmount(5, 4, 0)).toBe(5);
  });

  it('keeps ingredient ids and notes while scaling', () => {
    const scaled = scaleIngredients(
      [{ id: 'i1', name: 'دقيق', amount: 2, unit: 'كوب', note: 'منخول' }],
      2,
      4,
    );
    expect(scaled[0]).toMatchObject({ id: 'i1', name: 'دقيق', amount: 4, note: 'منخول' });
  });

  it('describes friendly scale factors', () => {
    expect(describeScale(4, 4)).toBe('الكمية الأصلية');
    expect(describeScale(4, 2)).toBe('نصف الكمية');
    expect(describeScale(4, 8)).toBe('ضعف الكمية');
    expect(describeScale(4, 6)).toBe('×1.5');
  });
});

import { describe, expect, it } from 'vitest';
import {
  convertUnits,
  findIngredientDensities,
  getDensity,
  parseUnit,
  prettyConvert,
} from '@/utils/units';

describe('unit conversion', () => {
  it('parses Arabic unit aliases', () => {
    expect(parseUnit('أكواب')?.key).toBe('cup');
    expect(parseUnit('جرام')?.key).toBe('g');
    expect(parseUnit('م.ك')?.key).toBe('tbsp');
    expect(parseUnit('شيء غريب')).toBeNull();
  });

  it('converts volume and weight within the same dimension', () => {
    expect(convertUnits(1, 'cup', 'ml')?.value).toBe(240);
    expect(convertUnits(1, 'tbsp', 'tsp')?.value).toBe(3);
    expect(convertUnits(500, 'g', 'kg')?.value).toBe(0.5);
  });

  it('uses density for volume ↔ weight with an explicit approximate flag', () => {
    const flour = convertUnits(1, 'cup', 'g', 'دقيق');
    expect(flour?.value).toBe(120);
    expect(flour?.approximate).toBe(true);
    expect(convertUnits(1, 'cup', 'g', 'مكوّن مجهول')).toBeNull();
  });

  it('does not convert between different count units', () => {
    expect(convertUnits(2, 'piece', 'clove')).toBeNull();
    expect(convertUnits(2, 'piece', 'piece')?.value).toBe(2);
  });

  it('picks friendly large units', () => {
    expect(prettyConvert(1500, 'ml')).toMatchObject({ value: 1.5, unit: 'l' });
    expect(prettyConvert(1200, 'g')).toMatchObject({ value: 1.2, unit: 'kg' });
  });

  it('looks up spices, dry goods and liquids with Arabic aliases', () => {
    expect(getDensity('كمون')?.id).toBe('cumin-ground');
    expect(getDensity('طحين')?.id).toBe('flour');
    expect(getDensity('رز')?.id).toBe('rice');
    expect(getDensity('لبن')?.id).toBe('yogurt');
    expect(getDensity('زيت زيتون')?.id).toBe('oil');
    // Unrelated text must never borrow another ingredient's density.
    expect(getDensity('مكوّن مجهول تماماً')).toBeNull();
  });

  it('distinguishes ground from whole spices', () => {
    const whole = getDensity('كمون حب');
    const ground = getDensity('كمون مطحون');
    expect(whole?.form).toBe('whole');
    expect(ground?.form).toBe('ground');
    expect(whole?.id).not.toBe(ground?.id);

    // The form hint must win even when the base word is shared.
    const ranked = findIngredientDensities('فلفل أسود حب', 4);
    expect(ranked[0].ingredient.id).toBe('black-pepper-whole');
    expect(findIngredientDensities('قرفة عيدان', 4)[0].ingredient.id).toBe('cinnamon-sticks');
  });

  it('returns an approximate range for volume → weight instead of a single fake number', () => {
    const cumin = convertUnits(1, 'tsp', 'g', 'كمون مطحون');
    expect(cumin).not.toBeNull();
    expect(cumin?.value).toBeCloseTo(2.08, 2);
    expect(cumin?.approximate).toBe(true);
    expect(cumin?.range?.unit).toBe('g');
    expect(cumin!.range!.min).toBeLessThan(cumin!.value);
    expect(cumin!.range!.max).toBeGreaterThan(cumin!.value);
    expect(cumin?.note).toContain('تقديري');

    const flour = convertUnits(250, 'g', 'cup', 'دقيق');
    expect(flour?.value).toBeCloseTo(2.08, 2);
    expect(flour?.range).toBeDefined();
    expect(flour!.range!.min).toBeLessThan(flour!.value);
    expect(flour!.range!.max).toBeGreaterThan(flour!.value);
  });

  it('refuses weight ↔ volume when no reliable density exists', () => {
    expect(convertUnits(1, 'cup', 'g', 'سائل غامض')).toBeNull();
    expect(convertUnits(1, 'cup', 'g')).toBeNull();
    // Volume ↔ volume never needs a density.
    expect(convertUnits(2, 'cup', 'ml')?.value).toBe(480);
    expect(convertUnits(2, 'cup', 'ml', 'أي شيء')?.approximate).toBe(false);
  });

  it('keeps count units separate', () => {
    expect(convertUnits(3, 'clove', 'piece')).toBeNull();
    expect(convertUnits(3, 'tbsp', 'piece')).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { convertUnits, parseUnit, prettyConvert } from '@/utils/units';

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
});

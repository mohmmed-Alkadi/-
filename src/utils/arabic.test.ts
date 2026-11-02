import { describe, expect, it } from 'vitest';
import {
  arabicPlural,
  formatAmountWithUnit,
  formatDateAr,
  formatQuantity,
  normalizeArabic,
  toArabicDigits,
  toWesternDigits,
} from '@/utils/arabic';

describe('Arabic helpers', () => {
  it('normalizes common Arabic spelling variants', () => {
    expect(normalizeArabic('شاى')).toBe('شاي');
    expect(normalizeArabic('كريمه')).toBe('كريمه');
    expect(normalizeArabic('أرز')).toBe('ارز');
    expect(normalizeArabic('  كبسة  ')).toBe('كبسه');
  });

  it('converts digits both ways', () => {
    expect(toArabicDigits('2026')).toBe('٢٠٢٦');
    expect(toWesternDigits('١٢٣')).toBe('123');
  });

  it('pluralizes quantities in Arabic', () => {
    expect(arabicPlural(1, 'دقيقة')).toBe('دقيقة');
    expect(arabicPlural(2, 'دقيقة')).toBe('دقيقتان');
    expect(arabicPlural(5, 'دقيقة')).toBe('دقائق');
  });

  it('formats kitchen quantities without long decimals', () => {
    expect(formatQuantity(0.5)).toBe('½');
    expect(formatQuantity(1.5)).toBe('1 ½');
    expect(formatQuantity(1.01)).toBe('1');
    expect(formatAmountWithUnit(2, 'كوب')).toBe('2 كوب');
  });

  it('parses date-only journal values in local time', () => {
    expect(formatDateAr('2026-01-10')).not.toBe('');
    expect(formatDateAr('not-a-date')).toBe('');
  });
});

import { describe, expect, it } from 'vitest';
import { categorizeIngredient, ingredientMatches, mergeShoppingItems } from '@/utils/ingredients';

describe('ingredient helpers', () => {
  it('categorizes common shopping items', () => {
    expect(categorizeIngredient('طماطم')).toBe('produce');
    expect(categorizeIngredient('دجاج')).toBe('meat');
    expect(categorizeIngredient('حليب')).toBe('dairy');
    expect(categorizeIngredient('بهارات')).toBe('spices');
    expect(categorizeIngredient('شيء غامض')).toBe('other');
  });

  it('matches pantry names and aliases loosely', () => {
    expect(ingredientMatches('دقيق أبيض', 'طحين')).toBe(true);
    expect(ingredientMatches('بندورة', 'طماطم')).toBe(true);
    expect(ingredientMatches('دجاج', 'سكر')).toBe(false);
  });

  it('merges identical items with compatible units', () => {
    const merged = mergeShoppingItems([
      { name: 'دقيق', amount: 1, unit: 'كوب' },
      { name: 'دقيق', amount: 2, unit: 'كوب' },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].amount).toBe(3);
  });

  it('merges compatible weight units after conversion', () => {
    const merged = mergeShoppingItems([
      { name: 'سكر', amount: 100, unit: 'جرام' },
      { name: 'سكر', amount: 0.2, unit: 'كيلو' },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].amount).toBe(300);
  });

  it('keeps ambiguous volume + weight rows separate', () => {
    const merged = mergeShoppingItems([
      { name: 'دقيق', amount: 1, unit: 'كوب' },
      { name: 'دقيق', amount: 200, unit: 'جرام' },
    ]);
    expect(merged).toHaveLength(2);
  });
});

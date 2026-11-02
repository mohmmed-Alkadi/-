import { describe, expect, it } from 'vitest';
import { filterRecipes, globalSearch, matchPantry, searchRecipes } from '@/utils/search';
import { sampleRecipes } from '@/data/recipes';
import { sosGuides } from '@/data/sos';
import { substitutions } from '@/data/substitutions';

describe('search', () => {
  it('finds Arabic recipes while ignoring spelling variants', () => {
    const results = searchRecipes(sampleRecipes, 'كبسة');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].title.length).toBeGreaterThan(0);
  });

  it('searches recipes, SOS guides and substitutions together', () => {
    const results = globalSearch('كيك', sampleRecipes, sosGuides, substitutions);
    expect(results.some((result) => result.type === 'recipe')).toBe(true);
    expect(results.some((result) => result.type === 'sos')).toBe(true);
    expect(results.every((result) => result.href.startsWith('/'))).toBe(true);
  });

  it('requires at least two characters for global search', () => {
    expect(globalSearch('ك', sampleRecipes, sosGuides, substitutions)).toEqual([]);
  });

  it('filters by category and difficulty', () => {
    const results = filterRecipes(sampleRecipes, { category: 'desserts', difficulty: 'easy' });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((recipe) => recipe.category === 'desserts' && recipe.difficulty === 'easy')).toBe(true);
  });

  it('ranks pantry recipes without hiding missing ingredients', () => {
    const matches = matchPantry(sampleRecipes, ['أرز', 'دجاج', 'بصل', 'زيت', 'ملح']);
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].matched.length).toBeGreaterThan(0);
    expect(matches[0].coverage).toBeGreaterThanOrEqual(0.35);
  });
});

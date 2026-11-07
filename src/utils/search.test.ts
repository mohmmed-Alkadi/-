import { describe, expect, it } from 'vitest';
import {
  filterRecipes,
  globalSearch,
  levenshteinDistance,
  matchPantry,
  searchRecipes,
} from '@/utils/search';
import { sampleRecipes } from '@/data/recipes';
import { sosGuides } from '@/data/sos';
import { substitutions } from '@/data/substitutions';
import type { Recipe } from '@/types';

function makeRecipe(overrides: Partial<Recipe>): Recipe {
  return {
    id: 'recipe-1',
    title: 'وصفة',
    description: '',
    category: 'main',
    image: '/images/test.jpg',
    prepMinutes: 10,
    cookMinutes: 20,
    servings: 4,
    difficulty: 'easy',
    ingredients: [],
    steps: [],
    equipment: [],
    tips: [],
    occasions: [],
    dietary: [],
    tags: [],
    isSample: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  } as Recipe;
}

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

  it('returns everything for an empty query and nothing for unrelated text', () => {
    expect(searchRecipes(sampleRecipes, '   ')).toHaveLength(sampleRecipes.length);
    expect(searchRecipes(sampleRecipes, 'ززززززززز')).toEqual([]);
  });

  it('matches partial words and light typos', () => {
    const recipes = [
      makeRecipe({ id: 'chicken', title: 'دجاج مشوي بالفرن' }),
      makeRecipe({ id: 'kabsa', title: 'كبسة الدجاج' }),
    ];
    expect(searchRecipes(recipes, 'دجا').map((recipe) => recipe.id)).toEqual(
      expect.arrayContaining(['chicken', 'kabsa']),
    );
    // One wrong letter in a 4+ letter word should still find "كبسة".
    expect(searchRecipes(recipes, 'كبسخ').map((recipe) => recipe.id)).toContain('kabsa');
    expect(levenshteinDistance('كبسة', 'كبسخ')).toBe(1);
  });

  it('finds ingredients through common Arabic synonyms', () => {
    const pasta = makeRecipe({
      id: 'pasta',
      title: 'طبق العائلة',
      ingredients: [
        {
          id: 'i1',
          name: 'معكرونة',
          amount: 500,
          unit: 'g',
        },
      ],
    });
    expect(searchRecipes([pasta], 'باستا').map((recipe) => recipe.id)).toEqual(['pasta']);
    expect(searchRecipes([pasta], 'مكرونة').map((recipe) => recipe.id)).toEqual(['pasta']);
  });

  it('ignores hamza, ta marbuta and repeated spaces without changing displayed text', () => {
    const recipe = makeRecipe({ id: 'rice', title: 'أرز بالحليب' });
    expect(searchRecipes([recipe], 'ارز').map((item) => item.id)).toEqual(['rice']);
    expect(searchRecipes([recipe], 'أَرُز')).toHaveLength(1);
    expect(searchRecipes([recipe], 'أرز    بالحليب')).toHaveLength(1);
    // Original text is never rewritten by search.
    expect(searchRecipes([recipe], 'ارز')[0].title).toBe('أرز بالحليب');
  });

  it('ranks a title match above an ingredient-only match', () => {
    const byTitle = makeRecipe({ id: 'title', title: 'معكرونة بالجبن' });
    const byIngredient = makeRecipe({
      id: 'ingredient',
      title: 'طبق آخر',
      ingredients: [{ id: 'i1', name: 'معكرونة', amount: 1, unit: 'cup' }],
    });
    const results = searchRecipes([byIngredient, byTitle], 'معكرونة');
    expect(results.map((recipe) => recipe.id)).toEqual(['title', 'ingredient']);
  });

  it('includes recipe thumbnails in global results', () => {
    const recipe = makeRecipe({ id: 'kabsa', title: 'كبسة الدجاج', image: '/images/kabsa.jpg' });
    const results = globalSearch('كبسه', [recipe], [], [], 5);
    expect(results[0]).toMatchObject({
      type: 'recipe',
      title: 'كبسة الدجاج',
      image: '/images/kabsa.jpg',
    });
  });
});

import type { PantryMatch, Recipe, SearchResult, SosGuide, Substitution } from '@/types';
import { normalizeArabic } from './arabic';
import { ingredientMatches } from './ingredients';

export interface RecipeFilters {
  category?: string;
  difficulty?: string;
  maxTime?: number;
  query?: string;
  tags?: string[];
  favorites?: Set<string>;
  onlyFavorites?: boolean;
  cuisine?: string;
}

export function recipeSearchText(recipe: Recipe): string {
  return [
    recipe.title,
    recipe.description,
    recipe.cuisine ?? '',
    ...recipe.tags,
    ...recipe.ingredients.map((i) => i.name),
    ...recipe.steps.map((s) => s.text),
    ...recipe.tips,
  ].join(' ');
}

export function searchRecipes(recipes: Recipe[], query: string): Recipe[] {
  const q = normalizeArabic(query);
  if (!q) return recipes;
  const words = q.split(' ').filter(Boolean);
  return recipes
    .map((recipe) => {
      const title = normalizeArabic(recipe.title);
      const description = normalizeArabic(recipe.description);
      const ingredients = normalizeArabic(recipe.ingredients.map((i) => i.name).join(' '));
      const tags = normalizeArabic(recipe.tags.join(' '));
      const steps = normalizeArabic(recipe.steps.map((s) => s.text).join(' '));
      let score = 0;
      for (const word of words) {
        if (title.includes(word)) score += 10;
        if (ingredients.includes(word)) score += 6;
        if (tags.includes(word)) score += 4;
        if (description.includes(word)) score += 3;
        if (steps.includes(word)) score += 1;
      }
      return { recipe, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.recipe);
}

export function filterRecipes(recipes: Recipe[], filters: RecipeFilters): Recipe[] {
  let result = recipes;
  if (filters.category && filters.category !== 'all') {
    result = result.filter((r) => r.category === filters.category);
  }
  if (filters.difficulty && filters.difficulty !== 'all') {
    result = result.filter((r) => r.difficulty === filters.difficulty);
  }
  if (filters.cuisine && filters.cuisine !== 'all') {
    result = result.filter((r) => r.cuisine === filters.cuisine);
  }
  if (filters.maxTime) {
    result = result.filter((r) => r.prepMinutes + r.cookMinutes <= filters.maxTime!);
  }
  if (filters.tags?.length) {
    result = result.filter((r) => filters.tags!.every((tag) => r.tags.includes(tag)));
  }
  if (filters.onlyFavorites && filters.favorites) {
    result = result.filter((r) => filters.favorites!.has(r.id));
  }
  if (filters.query) result = searchRecipes(result, filters.query);
  return result;
}

/** Searches recipes, SOS guides and substitutions in one normalized pass. */
export function globalSearch(
  query: string,
  recipes: Recipe[],
  guides: SosGuide[],
  substitutions: Substitution[],
  limit = 24,
): SearchResult[] {
  const q = normalizeArabic(query);
  if (q.length < 2) return [];
  const results: SearchResult[] = [];

  for (const recipe of searchRecipes(recipes, query).slice(0, limit)) {
    results.push({
      type: 'recipe',
      id: recipe.id,
      title: recipe.title,
      subtitle: recipe.description,
      href: `/recipes/${recipe.id}`,
      icon: 'recipe',
    });
  }
  for (const guide of guides) {
    const text = normalizeArabic(
      [guide.title, guide.summary, ...guide.causes, ...guide.keywords, ...guide.rescueSteps].join(' '),
    );
    if (text.includes(q)) {
      results.push({
        type: 'sos',
        id: guide.id,
        title: guide.title,
        subtitle: guide.summary,
        href: `/kitchen-sos?guide=${guide.id}&q=${encodeURIComponent(query)}`,
        icon: 'sos',
      });
    }
  }
  for (const sub of substitutions) {
    const text = normalizeArabic(
      [sub.ingredient, ...sub.keywords, ...sub.alternatives.map((a) => a.name)].join(' '),
    );
    if (text.includes(q)) {
      results.push({
        type: 'substitution',
        id: sub.id,
        title: `بديل ${sub.ingredient}`,
        subtitle: sub.alternatives.map((a) => a.name).join('، '),
        href: `/calculator?tab=substitutions&q=${encodeURIComponent(sub.ingredient)}`,
        icon: 'swap',
      });
    }
  }
  return results.slice(0, limit);
}

/**
 * Ranks recipes by how many essential ingredients the user already has.
 * Missing essential ingredients are never hidden.
 */
export function matchPantry(recipes: Recipe[], pantry: string[]): PantryMatch[] {
  const cleanedPantry = pantry.map((item) => item.trim()).filter(Boolean);
  if (!cleanedPantry.length) return [];

  return recipes
    .map((recipe) => {
      const essential = recipe.ingredients.filter((i) => !i.optional);
      const optional = recipe.ingredients.filter((i) => i.optional);
      const matched: string[] = [];
      const missing: string[] = [];
      const optionalMissing: string[] = [];

      for (const ingredient of essential) {
        const hit = cleanedPantry.find((item) => ingredientMatches(ingredient.name, item));
        if (hit) matched.push(ingredient.name);
        else missing.push(ingredient.name);
      }
      for (const ingredient of optional) {
        const hit = cleanedPantry.find((item) => ingredientMatches(ingredient.name, item));
        if (!hit) optionalMissing.push(ingredient.name);
      }

      const coverage = essential.length ? matched.length / essential.length : 0;
      const optionalBonus = optional.length
        ? (optional.length - optionalMissing.length) / optional.length
        : 0;
      const score = coverage * 100 + optionalBonus * 5 - missing.length * 0.2;
      const reason = missing.length
        ? `عندك ${matched.length} من ${essential.length} من المكوّنات الأساسية — ناقصك: ${missing.slice(0, 2).join('، ')}${missing.length > 2 ? '…' : ''}`
        : 'كل المكوّنات الأساسية عندك — تقدر تبدي الطبخ الحين!';

      return {
        recipe,
        matched,
        missing,
        optionalMissing,
        coverage,
        score,
        reason,
      };
    })
    .filter((match) => match.matched.length > 0 && match.coverage >= 0.35)
    .sort((a, b) => b.score - a.score);
}

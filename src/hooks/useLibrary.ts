import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { sampleRecipes } from '@/data/recipes';
import { useSettingsStore } from '@/store/settingsStore';
import type { Recipe } from '@/types';

/** All available recipes: family recipes from IndexedDB plus built-in samples. */
export function useRecipes() {
  const custom = useLiveQuery(() => db.recipes.toArray(), [], [] as Recipe[]);
  const hidden = useSettingsStore((state) => state.hideSampleRecipes);

  return useMemo(() => {
    const visibleSamples = sampleRecipes.filter((recipe) => !hidden.includes(recipe.id));
    const customRecipes = [...(custom ?? [])].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
    return [...customRecipes, ...visibleSamples];
  }, [custom, hidden]);
}

export function useRecipe(id: string | undefined) {
  const custom = useLiveQuery(() => (id ? db.recipes.get(id) : undefined), [id]);
  const sample = useMemo(() => (id ? sampleRecipes.find((recipe) => recipe.id === id) : undefined), [id]);
  const isFamily = Boolean(custom && !custom.isSample && !sample);
  return {
    recipe: custom ?? sample,
    isFamily,
    loading: id !== undefined && custom === undefined && !sample,
  };
}

export function useFavoriteIds(): Set<string> {
  const favorites = useLiveQuery(() => db.favorites.toArray(), [], []);
  return useMemo(() => new Set((favorites ?? []).map((favorite) => favorite.recipeId)), [favorites]);
}

export function useJournalEntries() {
  return useLiveQuery(() => db.journal.orderBy('date').reverse().toArray(), [], []);
}

export function useRecipeNote(recipeId: string | undefined) {
  return useLiveQuery(() => (recipeId ? db.recipeNotes.get(recipeId) : undefined), [recipeId]);
}

export function useProgress(recipeId: string | undefined) {
  return useLiveQuery(() => (recipeId ? db.progress.get(recipeId) : undefined), [recipeId]);
}

export function useShoppingLists() {
  return useLiveQuery(() => db.shoppingLists.orderBy('updatedAt').reverse().toArray(), [], []);
}

export function useMealPlans() {
  return useLiveQuery(() => db.mealPlans.orderBy('weekStart').reverse().toArray(), [], []);
}

export function useCollections() {
  return useLiveQuery(() => db.collections.orderBy('updatedAt').reverse().toArray(), [], []);
}

export function useAllJournalEntries() {
  return useLiveQuery(() => db.journal.toArray(), [], []);
}

export interface RecipeRating {
  average: number;
  count: number;
}

/** Average family rating per recipe, computed from the cooking journal. */
export function useRecipeRatings(): Map<string, RecipeRating> {
  const entries = useAllJournalEntries();
  return useMemo(() => {
    const buckets = new Map<string, { total: number; count: number }>();
    for (const entry of entries ?? []) {
      if (!entry.recipeId || !entry.rating) continue;
      const bucket = buckets.get(entry.recipeId) ?? { total: 0, count: 0 };
      bucket.total += entry.rating;
      bucket.count += 1;
      buckets.set(entry.recipeId, bucket);
    }
    const result = new Map<string, RecipeRating>();
    for (const [recipeId, bucket] of buckets) {
      result.set(recipeId, { average: bucket.total / bucket.count, count: bucket.count });
    }
    return result;
  }, [entries]);
}

/** Latest cooking progress that is not finished, for the "كمّل طبخك" card. */
export function useContinueCooking() {
  const progress = useLiveQuery(() => db.progress.orderBy('updatedAt').reverse().limit(6).toArray(), [], []);
  const recipes = useRecipes();
  return useMemo(() => {
    if (!progress?.length) return null;
    for (const item of progress) {
      const recipe = recipes.find((entry) => entry.id === item.recipeId);
      if (recipe) return { recipe, progress: item };
    }
    return null;
  }, [progress, recipes]);
}

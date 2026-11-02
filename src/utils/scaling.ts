import type { Ingredient, Recipe } from '@/types';
import { parseUnit } from './units';

/** Rounds scaled quantities to kitchen-friendly numbers. */
export function roundQuantity(value: number, unit?: string): number {
  const def = parseUnit(unit);
  if (!def) return Math.round(value * 100) / 100;
  switch (def.dimension) {
    case 'weight':
      if (def.key === 'kg') return Math.round(value * 100) / 100;
      if (value >= 100) return Math.round(value / 5) * 5;
      return Math.round(value);
    case 'volume':
      if (def.key === 'cup') return Math.round(value * 8) / 8;
      if (def.key === 'tbsp' || def.key === 'tsp') return Math.round(value * 4) / 4;
      if (def.key === 'l') return Math.round(value * 100) / 100;
      return Math.round(value);
    case 'count':
      return Math.round(value * 4) / 4;
    default:
      return Math.round(value * 100) / 100;
  }
}

export function scaleAmount(amount: number | undefined, fromServings: number, toServings: number, unit?: string) {
  if (amount === undefined || amount === null) return amount;
  if (!fromServings || fromServings <= 0 || !toServings || toServings <= 0) return amount;
  return roundQuantity((amount * toServings) / fromServings, unit);
}

export function scaleIngredient(ingredient: Ingredient, fromServings: number, toServings: number): Ingredient {
  return {
    ...ingredient,
    amount: scaleAmount(ingredient.amount, fromServings, toServings, ingredient.unit),
  };
}

export function scaleIngredients(
  ingredients: Ingredient[],
  fromServings: number,
  toServings: number,
): Ingredient[] {
  return ingredients.map((ing) => scaleIngredient(ing, fromServings, toServings));
}

export function scaleRecipe(recipe: Recipe, targetServings: number): Recipe {
  return {
    ...recipe,
    servings: targetServings,
    ingredients: scaleIngredients(recipe.ingredients, recipe.servings, targetServings),
  };
}

/** Returns a human readable scale factor, e.g. "ضعف الكمية" / "نصف الكمية". */
export function describeScale(originalServings: number, targetServings: number): string {
  if (!originalServings || originalServings === targetServings) return 'الكمية الأصلية';
  const factor = targetServings / originalServings;
  if (Math.abs(factor - 0.5) < 0.001) return 'نصف الكمية';
  if (Math.abs(factor - 2) < 0.001) return 'ضعف الكمية';
  if (Math.abs(factor - 3) < 0.001) return 'ثلاثة أضعاف';
  return `×${Number(factor.toFixed(2))}`;
}

export const SCALE_PRESETS = [1, 2, 4, 6, 8, 12];

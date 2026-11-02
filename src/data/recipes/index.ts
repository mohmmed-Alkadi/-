import { seedRecipe } from '../build';
import { traditionalRecipes } from './traditional';
import { mezzeRecipes } from './mezze';
import { dessertRecipes } from './desserts';
import { bakeryRecipes, drinkRecipes } from './bakery-drinks';
import { mainRecipes } from './mains';
import type { Recipe } from '@/types';

const seeds = [
  ...traditionalRecipes,
  ...mezzeRecipes,
  ...dessertRecipes,
  ...bakeryRecipes,
  ...drinkRecipes,
  ...mainRecipes,
];

export const sampleRecipes: Recipe[] = seeds.map(seedRecipe);

export const recipeById = new Map(sampleRecipes.map((recipe) => [recipe.id, recipe]));

export function getSampleRecipe(id: string): Recipe | undefined {
  return recipeById.get(id);
}

export const POPULAR_SEARCHES = ['كبسة', 'كيك', 'بيض', 'دجاج', 'حلويات', 'شوربة', 'مقبلات'];

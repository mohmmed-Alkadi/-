import type { Ingredient, Recipe, RecipeSource, RecipeStep } from '@/types';

export interface IngredientSeed extends Omit<Ingredient, 'id'> {
  id?: string;
}

export type StepSeed = string | { text: string; timerMinutes?: number; tip?: string };

export interface RecipeSeed {
  id: string;
  title: string;
  description: string;
  category: Recipe['category'];
  cuisine?: string;
  image: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  difficulty: Recipe['difficulty'];
  ingredients: IngredientSeed[];
  steps: StepSeed[];
  equipment?: string[];
  tips?: string[];
  occasions?: string[];
  dietary?: string[];
  tags?: string[];
  source?: RecipeSource;
  featured?: boolean;
  author?: string;
}

export const SEED_DATE = '2026-01-10T08:00:00.000Z';

export function seedRecipe(seed: RecipeSeed): Recipe {
  const ingredients: Ingredient[] = seed.ingredients.map((ing, index) => ({
    ...ing,
    id: ing.id ?? `${seed.id}-i${index + 1}`,
  }));
  const steps: RecipeStep[] = seed.steps.map((step, index) => {
    if (typeof step === 'string') return { id: `${seed.id}-s${index + 1}`, text: step };
    return { id: `${seed.id}-s${index + 1}`, ...step };
  });
  return {
    id: seed.id,
    title: seed.title,
    description: seed.description,
    category: seed.category,
    cuisine: seed.cuisine,
    image: seed.image,
    prepMinutes: seed.prepMinutes,
    cookMinutes: seed.cookMinutes,
    servings: seed.servings,
    difficulty: seed.difficulty,
    ingredients,
    steps,
    equipment: seed.equipment ?? [],
    tips: seed.tips ?? [],
    occasions: seed.occasions ?? [],
    dietary: seed.dietary ?? [],
    tags: seed.tags ?? [],
    source: seed.source,
    isSample: true,
    featured: seed.featured,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
    author: seed.author,
  };
}

export type CategoryId =
  | 'desserts'
  | 'main'
  | 'appetizers'
  | 'breakfast'
  | 'bakery'
  | 'traditional'
  | 'drinks'
  | 'sauces'
  | 'quick';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Ingredient {
  /** Stable id used for checklists and shopping lists. */
  id: string;
  name: string;
  /** Numeric amount, when the ingredient is measurable. */
  amount?: number;
  /** Arabic unit label, e.g. كوب / جرام / حبة */
  unit?: string;
  note?: string;
  optional?: boolean;
  group?: string;
}

export interface RecipeStep {
  id: string;
  text: string;
  /** Optional timer attached to the step. */
  timerMinutes?: number;
  tip?: string;
}

export interface RecipeSource {
  name: string;
  url?: string;
  note?: string;
}

export type RecipeVideoProvider = 'youtube' | 'direct';

/**
 * Optional cooking video attached to a recipe. Old recipes simply have no
 * `video` field, so no database migration is required.
 */
export interface RecipeVideo {
  provider: RecipeVideoProvider;
  /** Canonical, validated URL (never a `javascript:` or raw embed payload). */
  url: string;
  title?: string;
  thumbnail?: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  category: CategoryId;
  cuisine?: string;
  image: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  difficulty: Difficulty;
  ingredients: Ingredient[];
  steps: RecipeStep[];
  /** Optional cooking video; absent on all older recipes. */
  video?: RecipeVideo;
  equipment: string[];
  tips: string[];
  occasions: string[];
  dietary: string[];
  tags: string[];
  source?: RecipeSource;
  isSample: boolean;
  featured?: boolean;
  createdAt: string;
  updatedAt: string;
  originalId?: string;
  author?: string;
}

export interface RecipeNote {
  recipeId: string;
  text: string;
  updatedAt: string;
}

export interface Favorite {
  recipeId: string;
  createdAt: string;
}

export interface CookingProgress {
  recipeId: string;
  stepIndex: number;
  completedStepIds: string[];
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  recipeId?: string;
  recipeTitle: string;
  date: string;
  rating: number;
  notes: string;
  whatWorked: string;
  whatFailed: string;
  modifications: string;
  photo?: string;
  createdAt: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  amount?: number;
  unit?: string;
  category: ShoppingCategoryId;
  checked: boolean;
  note?: string;
  sourceRecipeId?: string;
}

export type ShoppingCategoryId =
  | 'produce'
  | 'dairy'
  | 'meat'
  | 'bakery'
  | 'staples'
  | 'sweets'
  | 'spices'
  | 'other';

export interface ShoppingList {
  id: string;
  name: string;
  items: ShoppingItem[];
  createdAt: string;
  updatedAt: string;
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner';

export interface MealEntry {
  id: string;
  recipeId: string;
  servings?: number;
}

export type MealDay = Record<MealSlot, MealEntry[]>;

export interface MealPlan {
  id: string;
  title: string;
  /** ISO date (yyyy-mm-dd) of the Saturday that starts the week. */
  weekStart: string;
  days: Record<string, MealDay>;
  createdAt: string;
  updatedAt: string;
}

export interface CookbookCollection {
  id: string;
  title: string;
  description: string;
  recipeIds: string[];
  cover?: string;
  createdAt: string;
  updatedAt: string;
}

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Preferences {
  theme: ThemePreference;
  fontScale: number;
  reducedMotion: boolean;
  sound: boolean;
  vibration: boolean;
  defaultServings: number;
  hideSampleRecipes: string[];
  recentlyViewed: string[];
  pantry: string[];
  onboarded: boolean;
  /** BCP-47 language used by dictation and text-to-speech. */
  speechLanguage: string;
  /** Text-to-speech rate (0.5 – 1.5). */
  speechRate: number;
  /** Preferred `SpeechSynthesisVoice.name`; empty means best match for the language. */
  speechVoice: string;
}

export interface PersistentTimer {
  id: string;
  name: string;
  durationSeconds: number;
  remainingSeconds: number;
  /** Absolute epoch ms. Only set while running. */
  targetEnd: number | null;
  status: 'idle' | 'running' | 'paused' | 'done';
  createdAt: string;
  updatedAt: string;
  recipeId?: string;
  stepId?: string;
}

export interface SosCause {
  title: string;
  detail: string;
}

export interface SosGuide {
  id: string;
  title: string;
  category: SosCategoryId;
  summary: string;
  causes: string[];
  immediateAction: string;
  rescueSteps: string[];
  avoid: string[];
  prevention: string[];
  unsafeWhen: string;
  keywords: string[];
}

export type SosCategoryId =
  | 'cake'
  | 'cream'
  | 'chocolate'
  | 'dough'
  | 'rice'
  | 'sauce'
  | 'meat'
  | 'sweets';

export interface Substitution {
  id: string;
  ingredient: string;
  keywords: string[];
  alternatives: {
    name: string;
    ratio: string;
    effect: string;
    bestFor: string;
  }[];
  note: string;
}

export interface PantryMatch {
  recipe: Recipe;
  matched: string[];
  missing: string[];
  optionalMissing: string[];
  coverage: number;
  score: number;
  reason: string;
}

export interface SearchResult {
  type: 'recipe' | 'sos' | 'substitution';
  id: string;
  title: string;
  subtitle: string;
  href: string;
  /** Recipe thumbnail for result rows; absent for SOS and substitution results. */
  image?: string;
  icon?: string;
}

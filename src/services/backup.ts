import { z } from 'zod';
import { db } from '@/database/db';
import type {
  CookbookCollection,
  CookingProgress,
  Favorite,
  JournalEntry,
  MealPlan,
  Preferences,
  Recipe,
  RecipeNote,
  ShoppingList,
} from '@/types';

const ingredientSchema = z.object({
  id: z.string(),
  name: z.string(),
  amount: z.number().finite().optional(),
  unit: z.string().optional(),
  note: z.string().optional(),
  optional: z.boolean().optional(),
  group: z.string().optional(),
});

const stepSchema = z.object({
  id: z.string(),
  text: z.string(),
  timerMinutes: z.number().finite().nonnegative().optional(),
  tip: z.string().optional(),
});

const sourceSchema = z.object({
  name: z.string(),
  url: z.string().optional(),
  note: z.string().optional(),
});

const recipeSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.enum([
    'desserts',
    'main',
    'appetizers',
    'breakfast',
    'bakery',
    'traditional',
    'drinks',
    'sauces',
    'quick',
  ]),
  cuisine: z.string().optional(),
  image: z.string(),
  prepMinutes: z.number().finite().nonnegative(),
  cookMinutes: z.number().finite().nonnegative(),
  servings: z.number().finite().positive(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  ingredients: z.array(ingredientSchema),
  steps: z.array(stepSchema),
  equipment: z.array(z.string()),
  tips: z.array(z.string()),
  occasions: z.array(z.string()),
  dietary: z.array(z.string()),
  tags: z.array(z.string()),
  source: sourceSchema.optional(),
  isSample: z.boolean(),
  featured: z.boolean().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  originalId: z.string().optional(),
  author: z.string().optional(),
});

const favoriteSchema = z.object({
  recipeId: z.string(),
  createdAt: z.string(),
});

const journalSchema = z.object({
  id: z.string(),
  recipeId: z.string().optional(),
  recipeTitle: z.string(),
  date: z.string(),
  rating: z.number().finite().min(0).max(5),
  notes: z.string(),
  whatWorked: z.string(),
  whatFailed: z.string(),
  modifications: z.string(),
  photo: z.string().optional(),
  createdAt: z.string(),
});

const noteSchema = z.object({
  recipeId: z.string(),
  text: z.string(),
  updatedAt: z.string(),
});

const shoppingCategorySchema = z.enum([
  'produce',
  'dairy',
  'meat',
  'bakery',
  'staples',
  'sweets',
  'spices',
  'other',
]);

const shoppingItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  amount: z.number().finite().optional(),
  unit: z.string().optional(),
  category: shoppingCategorySchema,
  checked: z.boolean(),
  note: z.string().optional(),
  sourceRecipeId: z.string().optional(),
});

const shoppingListSchema = z.object({
  id: z.string(),
  name: z.string(),
  items: z.array(shoppingItemSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const mealEntrySchema = z.object({
  id: z.string(),
  recipeId: z.string(),
  servings: z.number().finite().positive().optional(),
});

const mealDaySchema = z.object({
  breakfast: z.array(mealEntrySchema),
  lunch: z.array(mealEntrySchema),
  dinner: z.array(mealEntrySchema),
});

const mealPlanSchema = z.object({
  id: z.string(),
  title: z.string(),
  weekStart: z.string(),
  days: z.record(mealDaySchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const collectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  recipeIds: z.array(z.string()),
  cover: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const progressSchema = z.object({
  recipeId: z.string(),
  stepIndex: z.number().int().nonnegative(),
  completedStepIds: z.array(z.string()),
  updatedAt: z.string(),
});

const preferencesSchema = z
  .object({
    theme: z.enum(['light', 'dark', 'system']),
    fontScale: z.number().finite().min(0.5).max(2),
    reducedMotion: z.boolean(),
    sound: z.boolean(),
    vibration: z.boolean(),
    defaultServings: z.number().int().min(1).max(99),
    hideSampleRecipes: z.array(z.string()),
    recentlyViewed: z.array(z.string()),
    pantry: z.array(z.string()),
    onboarded: z.boolean(),
  })
  .partial();

const backupSchema = z.object({
  schema: z.literal('fazat-akhook-backup'),
  version: z.literal(1),
  exportedAt: z.string(),
  preferences: preferencesSchema.optional(),
  data: z.object({
    recipes: z.array(recipeSchema),
    favorites: z.array(favoriteSchema),
    journal: z.array(journalSchema),
    notes: z.array(noteSchema),
    shoppingLists: z.array(shoppingListSchema),
    mealPlans: z.array(mealPlanSchema),
    collections: z.array(collectionSchema),
    progress: z.array(progressSchema),
  }),
});

export interface BackupData {
  recipes: Recipe[];
  favorites: Favorite[];
  journal: JournalEntry[];
  notes: RecipeNote[];
  shoppingLists: ShoppingList[];
  mealPlans: MealPlan[];
  collections: CookbookCollection[];
  progress: CookingProgress[];
}

export interface BackupFile {
  schema: 'fazat-akhook-backup';
  version: 1;
  exportedAt: string;
  preferences?: Partial<Preferences>;
  data: BackupData;
}

export interface BackupCounts {
  recipes: number;
  favorites: number;
  journal: number;
  notes: number;
  shoppingLists: number;
  mealPlans: number;
  collections: number;
  progress: number;
}

export interface StorageEstimate {
  supported: boolean;
  usage: number;
  quota: number;
  percent: number;
}

export const BACKUP_APP = 'فزعة أخوك';

/** Reads every table into one validated, portable backup object. */
export async function createBackup(preferences?: Partial<Preferences>): Promise<BackupFile> {
  const [recipes, favorites, journal, notes, shoppingLists, mealPlans, collections, progress] =
    await Promise.all([
      db.recipes.toArray(),
      db.favorites.toArray(),
      db.journal.toArray(),
      db.recipeNotes.toArray(),
      db.shoppingLists.toArray(),
      db.mealPlans.toArray(),
      db.collections.toArray(),
      db.progress.toArray(),
    ]);

  return {
    schema: 'fazat-akhook-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    preferences,
    data: { recipes, favorites, journal, notes, shoppingLists, mealPlans, collections, progress },
  };
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

export function countBackup(backup: BackupFile): BackupCounts {
  const { data } = backup;
  return {
    recipes: data.recipes.length,
    favorites: data.favorites.length,
    journal: data.journal.length,
    notes: data.notes.length,
    shoppingLists: data.shoppingLists.length,
    mealPlans: data.mealPlans.length,
    collections: data.collections.length,
    progress: data.progress.length,
  };
}

export interface ParseBackupResult {
  ok: boolean;
  backup?: BackupFile;
  error?: string;
}

/** Validates untrusted JSON before anything touches IndexedDB. */
export function parseBackup(text: string): ParseBackupResult {
  if (!text.trim()) return { ok: false, error: 'الملف فاضي.' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'الملف ليس JSON صالحاً. تأكد أنه ملف نسخة احتياطية من فزعة أخوك.' };
  }

  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const path = first?.path.join('.') || 'الملف';
    return {
      ok: false,
      error: `الملف غير متوافق (${path}): ${first?.message ?? 'بيانات غير صحيحة'}`,
    };
  }

  return { ok: true, backup: parsed.data as BackupFile };
}

/** Replaces all family data. Preferences are applied separately by the caller. */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  const { data } = backup;
  await db.transaction(
    'rw',
    [
      db.recipes,
      db.favorites,
      db.journal,
      db.recipeNotes,
      db.shoppingLists,
      db.mealPlans,
      db.collections,
      db.progress,
    ],
    async () => {
      await Promise.all([
        db.recipes.clear(),
        db.favorites.clear(),
        db.journal.clear(),
        db.recipeNotes.clear(),
        db.shoppingLists.clear(),
        db.mealPlans.clear(),
        db.collections.clear(),
        db.progress.clear(),
      ]);
      await Promise.all([
        data.recipes.length ? db.recipes.bulkPut(data.recipes) : Promise.resolve(),
        data.favorites.length ? db.favorites.bulkPut(data.favorites) : Promise.resolve(),
        data.journal.length ? db.journal.bulkPut(data.journal) : Promise.resolve(),
        data.notes.length ? db.recipeNotes.bulkPut(data.notes) : Promise.resolve(),
        data.shoppingLists.length ? db.shoppingLists.bulkPut(data.shoppingLists) : Promise.resolve(),
        data.mealPlans.length ? db.mealPlans.bulkPut(data.mealPlans) : Promise.resolve(),
        data.collections.length ? db.collections.bulkPut(data.collections) : Promise.resolve(),
        data.progress.length ? db.progress.bulkPut(data.progress) : Promise.resolve(),
      ]);
    },
  );
}

export async function estimateStorage(): Promise<StorageEstimate> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
      return { supported: false, usage: 0, quota: 0, percent: 0 };
    }
    const estimate = await navigator.storage.estimate();
    const usage = estimate.usage ?? 0;
    const quota = estimate.quota ?? 0;
    return {
      supported: true,
      usage,
      quota,
      percent: quota > 0 ? Math.min(100, (usage / quota) * 100) : 0,
    };
  } catch {
    return { supported: false, usage: 0, quota: 0, percent: 0 };
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '٠ بايت';
  const units = ['بايت', 'ك.ب', 'م.ب', 'ج.ب'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

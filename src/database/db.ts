import Dexie, { type EntityTable } from 'dexie';
import type {
  CookbookCollection,
  CookingProgress,
  Favorite,
  JournalEntry,
  MealPlan,
  Recipe,
  RecipeNote,
  ShoppingList,
} from '@/types';

/**
 * All family data stays on this device inside IndexedDB.
 * Sample recipes live in `src/data/recipes` and are never written to the DB.
 */
class FazatDatabase extends Dexie {
  recipes!: EntityTable<Recipe, 'id'>;
  favorites!: EntityTable<Favorite, 'recipeId'>;
  journal!: EntityTable<JournalEntry, 'id'>;
  recipeNotes!: EntityTable<RecipeNote, 'recipeId'>;
  shoppingLists!: EntityTable<ShoppingList, 'id'>;
  mealPlans!: EntityTable<MealPlan, 'id'>;
  collections!: EntityTable<CookbookCollection, 'id'>;
  progress!: EntityTable<CookingProgress, 'recipeId'>;

  constructor() {
    super('fazat-akhook');
    this.version(1).stores({
      recipes: 'id, title, category, createdAt, updatedAt, originalId',
      favorites: 'recipeId, createdAt',
      journal: 'id, recipeId, date, createdAt',
      recipeNotes: 'recipeId, updatedAt',
      shoppingLists: 'id, createdAt, updatedAt',
      mealPlans: 'id, weekStart, updatedAt',
      collections: 'id, updatedAt',
      progress: 'recipeId, updatedAt',
    });
  }
}

export const db = new FazatDatabase();

export async function clearAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.recipes, db.favorites, db.journal, db.recipeNotes, db.shoppingLists, db.mealPlans, db.collections, db.progress],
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
    },
  );
}

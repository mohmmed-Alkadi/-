import { db } from '@/database/db';
import type {
  CookbookCollection,
  CookingProgress,
  Ingredient,
  JournalEntry,
  MealPlan,
  Recipe,
  ShoppingItem,
  ShoppingList,
} from '@/types';
import { nowIso, uid } from '@/utils/helpers';
import { categorizeIngredient } from '@/utils/ingredients';

export async function saveRecipe(recipe: Recipe): Promise<void> {
  await db.recipes.put({ ...recipe, isSample: false, updatedAt: nowIso() });
}

export async function createRecipe(
  data: Omit<Recipe, 'id' | 'isSample' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<string> {
  const id = data.id ?? uid('recipe');
  const timestamp = nowIso();
  await db.recipes.add({
    ...data,
    id,
    isSample: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  return id;
}

export async function deleteRecipe(id: string): Promise<void> {
  await db.transaction('rw', [db.recipes, db.favorites, db.journal, db.recipeNotes, db.progress], async () => {
    await db.recipes.delete(id);
    await db.favorites.delete(id);
    await db.recipeNotes.delete(id);
    await db.progress.delete(id);
  });
}

export async function duplicateRecipe(recipe: Recipe, author?: string): Promise<string> {
  const id = uid('recipe');
  const timestamp = nowIso();
  const copy: Recipe = {
    ...recipe,
    id,
    title: `${recipe.title} — نسخة`,
    isSample: false,
    originalId: recipe.id,
    createdAt: timestamp,
    updatedAt: timestamp,
    author,
  };
  await db.recipes.add(copy);
  return id;
}

export async function toggleFavorite(recipeId: string, isFavorite: boolean): Promise<void> {
  if (isFavorite) {
    await db.favorites.put({ recipeId, createdAt: nowIso() });
  } else {
    await db.favorites.delete(recipeId);
  }
}

export async function saveRecipeNote(recipeId: string, text: string): Promise<void> {
  if (!text.trim()) {
    await db.recipeNotes.delete(recipeId);
    return;
  }
  await db.recipeNotes.put({ recipeId, text: text.trim(), updatedAt: nowIso() });
}

export async function saveProgress(progress: CookingProgress): Promise<void> {
  await db.progress.put({ ...progress, updatedAt: nowIso() });
}

export async function clearProgress(recipeId: string): Promise<void> {
  await db.progress.delete(recipeId);
}

export async function addJournalEntry(entry: Omit<JournalEntry, 'id' | 'createdAt'>): Promise<string> {
  const id = uid('journal');
  await db.journal.add({ ...entry, id, createdAt: nowIso() });
  return id;
}

export async function updateJournalEntry(
  id: string,
  entry: Omit<JournalEntry, 'id' | 'createdAt'>,
): Promise<void> {
  const existing = await db.journal.get(id);
  if (!existing) return;
  await db.journal.put({ ...entry, id, createdAt: existing.createdAt });
}

export async function deleteJournalEntry(id: string): Promise<void> {
  await db.journal.delete(id);
}

export async function clearFavorites(): Promise<void> {
  await db.favorites.clear();
}

export async function createShoppingList(name: string, items: ShoppingItem[] = []): Promise<string> {
  const timestamp = nowIso();
  const id = uid('list');
  await db.shoppingLists.add({ id, name, items, createdAt: timestamp, updatedAt: timestamp });
  return id;
}

export async function saveShoppingList(list: ShoppingList): Promise<void> {
  await db.shoppingLists.put({ ...list, updatedAt: nowIso() });
}

export async function deleteShoppingList(id: string): Promise<void> {
  await db.shoppingLists.delete(id);
}

export async function addItemsToShoppingList(listId: string, items: ShoppingItem[]): Promise<void> {
  await mutateShoppingList(listId, (list) => ({ ...list, items: [...list.items, ...items] }));
}

export async function renameShoppingList(listId: string, name: string): Promise<void> {
  await mutateShoppingList(listId, (list) => ({ ...list, name: name.trim() || list.name }));
}

export async function setShoppingItemChecked(
  listId: string,
  itemId: string,
  checked: boolean,
): Promise<void> {
  await mutateShoppingList(listId, (list) => ({
    ...list,
    items: list.items.map((item) => (item.id === itemId ? { ...item, checked } : item)),
  }));
}

export async function updateShoppingItem(listId: string, item: ShoppingItem): Promise<void> {
  await mutateShoppingList(listId, (list) => ({
    ...list,
    items: list.items.map((entry) => (entry.id === item.id ? item : entry)),
  }));
}

export async function removeShoppingItem(listId: string, itemId: string): Promise<void> {
  await mutateShoppingList(listId, (list) => ({
    ...list,
    items: list.items.filter((item) => item.id !== itemId),
  }));
}

export async function clearCheckedShoppingItems(listId: string): Promise<void> {
  await mutateShoppingList(listId, (list) => ({
    ...list,
    items: list.items.filter((item) => !item.checked),
  }));
}

export async function replaceShoppingItems(listId: string, items: ShoppingItem[]): Promise<void> {
  await mutateShoppingList(listId, (list) => ({ ...list, items }));
}

/** Reads the latest list before every change so rapid taps never overwrite each other. */
async function mutateShoppingList(
  listId: string,
  mutate: (list: ShoppingList) => ShoppingList,
): Promise<void> {
  await db.transaction('rw', db.shoppingLists, async () => {
    const list = await db.shoppingLists.get(listId);
    if (!list) return;
    await db.shoppingLists.put({ ...mutate(list), id: list.id, updatedAt: nowIso() });
  });
}

export async function createMealPlan(plan: MealPlan): Promise<void> {
  await db.mealPlans.put(plan);
}

export async function saveMealPlan(plan: MealPlan): Promise<void> {
  await db.mealPlans.put({ ...plan, updatedAt: nowIso() });
}

export async function deleteMealPlan(id: string): Promise<void> {
  await db.mealPlans.delete(id);
}

export async function saveCollection(collection: CookbookCollection): Promise<void> {
  await db.collections.put({ ...collection, updatedAt: nowIso() });
}

export async function deleteCollection(id: string): Promise<void> {
  await db.collections.delete(id);
}

export function shoppingItemsFromRecipe(
  recipe: Recipe,
  ingredients: Ingredient[],
): ShoppingItem[] {
  return ingredients.map((ingredient) => ({
    id: uid('shop'),
    name: ingredient.name,
    amount: ingredient.amount,
    unit: ingredient.unit,
    category: categorizeIngredient(ingredient.name),
    checked: false,
    note: ingredient.note,
    sourceRecipeId: recipe.id,
  }));
}

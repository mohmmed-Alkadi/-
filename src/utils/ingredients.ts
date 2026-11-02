import type { Ingredient, ShoppingCategoryId, ShoppingItem } from '@/types';
import { normalizeArabic } from './arabic';
import { convertUnits, parseUnit, UNITS, type UnitKey } from './units';

export const SHOPPING_CATEGORIES: { id: ShoppingCategoryId; label: string; emoji: string }[] = [
  { id: 'produce', label: 'خضروات وفواكه', emoji: '🥕' },
  { id: 'dairy', label: 'ألبان وأجبان', emoji: '🧀' },
  { id: 'meat', label: 'لحوم ودجاج', emoji: '🍗' },
  { id: 'bakery', label: 'مخبوزات', emoji: '🥖' },
  { id: 'staples', label: 'مواد أساسية', emoji: '🌾' },
  { id: 'sweets', label: 'حلويات', emoji: '🍫' },
  { id: 'spices', label: 'بهارات', emoji: '🧂' },
  { id: 'other', label: 'أخرى', emoji: '🛒' },
];

const CATEGORY_KEYWORDS: Record<ShoppingCategoryId, string[]> = {
  produce: [
    'طماطم', 'بندوره', 'بصل', 'ثوم', 'جزر', 'خيار', 'ليمون', 'بطاطس', 'بطاطا', 'فلفل', 'بقدونس',
    'نعناع', 'كزبره', 'باذنجان', 'كوسا', 'تفاح', 'موز', 'تمر', 'عنب', 'فراوله', 'برتقال', 'سبانخ',
    'خس', 'ملفوف', 'فطر', 'شبت', 'زنجبيل', 'افوكادو', 'رمان', 'تين', 'بطيخ', 'شمام', 'ذره', 'بازاليا',
    'كرفس', 'باميه', 'شمندر', 'قرع', 'مانجو', 'اناناس', 'كيوي', 'عنب', 'مشمش', 'خوخ', 'اجاص',
  ],
  dairy: [
    'حليب', 'لبن', 'زبادي', 'روب', 'جبن', 'قشطه', 'كريمه', 'زبده', 'سمن', 'بيض', 'لبنه', 'جبنه',
    'موزاريلا', 'شيدر', 'كريم تشيز', 'حليب مكثف', 'حليب بودره',
  ],
  meat: ['دجاج', 'لحم', 'سمك', 'جمبري', 'روبيان', 'كبده', 'ضاني', 'غنم', 'بقر', 'تونة', 'تون', 'سجق', 'كفته'],
  bakery: ['خبز', 'صمون', 'توست', 'بقسماط', 'عجين', 'خبز عربي', 'بيتا', 'كرواسان', 'تورتيلا'],
  staples: [
    'دقيق', 'طحين', 'ارز', 'سكر', 'ملح', 'زيت', 'ماء', 'نشا', 'معكرونه', 'مكرونه', 'عدس', 'حمص',
    'فول', 'شوفان', 'عسل', 'خل', 'صلصه', 'معجون', 'حليب مكثف', 'طحينه', 'برغل', 'كسكس', 'شعيريه',
    'فاصوليا', 'لوبيا', 'ذره', 'معلبات', 'مرق', 'دبس', 'ماء ورد', 'ماء زهر',
  ],
  sweets: ['شوكولاته', 'كاكاو', 'فانيلا', 'مكسرات', 'لوز', 'فستق', 'كاجو', 'بندق', 'جوز هند', 'زبيب', 'نوتيلا', 'كراميل'],
  spices: [
    'كمون', 'هيل', 'قرفه', 'كركم', 'فلفل اسود', 'بهارات', 'زعفران', 'ورق غار', 'حبهان', 'قرنفل',
    'زعتر', 'سماق', 'بابريكا', 'شطه', 'فلفل احمر', 'ملح', 'ليمون اسود', 'لومي', 'يانسون', 'حلبه',
  ],
  other: [],
};

/** Suggests a shopping category based on the Arabic ingredient name. */
export function categorizeIngredient(name: string): ShoppingCategoryId {
  const n = normalizeArabic(name);
  for (const [category, words] of Object.entries(CATEGORY_KEYWORDS) as [ShoppingCategoryId, string[]][]) {
    if (words.some((word) => n.includes(normalizeArabic(word)))) return category;
  }
  return 'other';
}

const STOP_WORDS = new Set(
  [
    'مطحون', 'مفروم', 'مفرومه', 'مقطع', 'مقطعه', 'مبشور', 'مبشوره', 'طازج', 'طازجه', 'كبير', 'كبيره',
    'صغير', 'صغيره', 'متوسط', 'متوسطه', 'ناعم', 'ناعمه', 'بودره', 'مجفف', 'مجففه', 'معلب', 'معلبه',
    'حسب', 'الرغبه', 'الرغبة', 'اختياري', 'اختياريه', 'للتزيين', 'للدهن', 'للدهان', 'او', 'و', 'من',
    'على', 'في', 'مع', 'بدون', 'قليل', 'قليله', 'مغسول', 'منقوع', 'مسلوق', 'مشوي', 'مقلي', 'بارد',
    'دافئ', 'دافيه', 'ساخن', 'ساخنه', 'مذاب', 'لين', 'طري', 'مثلج', 'مجمده', 'معلقة', 'ملعقة',
    'كوب', 'جرام', 'حبه', 'حبات', 'فص', 'فصوص', 'رشه', 'علبه', 'ظرف', 'كيس', 'حزمه', 'شريحه',
  ].map(normalizeArabic),
);

export const INGREDIENT_ALIASES: string[][] = [
  ['طماطم', 'بندوره', 'طماط', 'tomato'],
  ['بصل', 'بصله', 'onion'],
  ['ثوم', 'توم', 'garlic'],
  ['بيض', 'بيضه', 'egg'],
  ['حليب', 'لبن سائل', 'milk'],
  ['زبادي', 'روب', 'yogurt'],
  ['كريمه', 'قشطه سائله', 'cream'],
  ['زبده', 'butter'],
  ['دقيق', 'طحين', 'flour'],
  ['سكر', 'sugar'],
  ['ارز', 'rice'],
  ['دجاج', 'دجاجه', 'chicken'],
  ['لحم', 'meat'],
  ['جبن', 'جبنه', 'cheese'],
  ['ليمون', 'limon', 'lemon'],
  ['كزبره', 'cilantro', 'coriander'],
  ['بقدونس', 'parsley'],
  ['نعناع', 'mint'],
  ['كمون', 'cumin'],
  ['هيل', 'cardamom'],
  ['قرفه', 'cinnamon'],
  ['زعفران', 'saffron'],
  ['شوكولاته', 'chocolate'],
  ['كاكاو', 'cocoa'],
  ['فانيلا', 'vanilla'],
  ['بيكنج باودر', 'baking powder'],
  ['صودا', 'baking soda', 'بيكربونات'],
  ['نشا', 'cornstarch'],
  ['عسل', 'honey'],
  ['زيت', 'oil'],
  ['خل', 'vinegar'],
  ['ملح', 'salt'],
  ['ماء', 'water'],
  ['جوز هند', 'coconut'],
  ['لوز', 'almond'],
  ['فستق', 'pistachio'],
  ['تمر', 'dates'],
  ['معكرونه', 'مكرونه', 'pasta'],
  ['بطاطس', 'بطاطا', 'potato'],
  ['جزر', 'carrot'],
  ['فلفل', 'pepper'],
  ['خيار', 'cucumber'],
  ['خس', 'lettuce'],
  ['طحينه', 'tahini'],
  ['حمص', 'chickpea'],
  ['عدس', 'lentil'],
  ['فول', 'fava'],
  ['شوفان', 'oats'],
  ['موز', 'banana'],
  ['تفاح', 'apple'],
  ['برتقال', 'orange'],
  ['فراوله', 'strawberry'],
  ['خبز', 'bread'],
  ['صمون', 'bun'],
  ['ماء ورد', 'rose water'],
  ['ماء زهر', 'orange blossom'],
  ['سمن', 'ghee'],
  ['سميد', 'semolina'],
  ['بسبوسه', 'basbousa'],
  ['كنافه', 'kunafa'],
];

function aliasGroup(word: string): string[] | null {
  const n = normalizeArabic(word);
  for (const group of INGREDIENT_ALIASES) {
    if (group.some((g) => normalizeArabic(g) === n)) return group;
  }
  return null;
}

export function ingredientTokens(name: string): string[] {
  return normalizeArabic(name)
    .split(' ')
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

/** Loose but predictable matching between a pantry item and a recipe ingredient. */
export function ingredientMatches(recipeIngredient: string, pantryItem: string): boolean {
  const a = normalizeArabic(recipeIngredient);
  const b = normalizeArabic(pantryItem);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.includes(b) || b.includes(a)) return b.length >= 3;
  const groupA = aliasGroup(b);
  if (groupA && groupA.some((alias) => a.includes(normalizeArabic(alias)))) return true;
  const tokensA = ingredientTokens(recipeIngredient);
  const tokensB = ingredientTokens(pantryItem);
  return tokensB.some((tb) => tokensA.some((ta) => ta === tb || (tb.length >= 3 && ta.includes(tb))));
}

export interface MergedItemInput {
  name: string;
  amount?: number;
  unit?: string;
  category?: ShoppingCategoryId;
  note?: string;
  sourceRecipeId?: string;
}

/**
 * Merges identical shopping items when their units are compatible.
 * Ambiguous quantities (e.g. 2 cups + 300g flour) are preserved as separate rows.
 */
export function mergeShoppingItems(items: MergedItemInput[]): MergedItemInput[] {
  const merged: MergedItemInput[] = [];
  for (const item of items) {
    const target = merged.find((existing) => normalizeArabic(existing.name) === normalizeArabic(item.name) && canMerge(existing, item));
    if (!target) {
      merged.push({ ...item, category: item.category ?? categorizeIngredient(item.name) });
      continue;
    }
    if (target.amount === undefined || item.amount === undefined) continue;
    if (!target.unit && !item.unit) {
      target.amount = roundShoppingAmount(target.amount + item.amount);
      continue;
    }
    const targetDef = parseUnit(target.unit);
    const itemDef = parseUnit(item.unit);
    if (!targetDef || !itemDef) continue;
    if (targetDef.dimension === itemDef.dimension) {
      if (targetDef.key === itemDef.key) {
        target.amount = roundShoppingAmount(target.amount + item.amount);
      } else {
        const converted = convertUnits(item.amount, itemDef.key, targetDef.key);
        if (converted) target.amount = roundShoppingAmount(target.amount + converted.value);
      }
    }
    if (item.note) target.note = [target.note, item.note].filter(Boolean).join(' · ');
  }
  return merged;
}

function canMerge(a: MergedItemInput, b: MergedItemInput): boolean {
  if (a.amount === undefined || b.amount === undefined) return (a.amount === undefined) === (b.amount === undefined);
  if (!a.unit && !b.unit) return true;
  if (!a.unit || !b.unit) return false;
  const da = parseUnit(a.unit);
  const db = parseUnit(b.unit);
  if (!da || !db) return false;
  return da.dimension === db.dimension;
}

function roundShoppingAmount(value: number): number {
  return Math.round(value * 100) / 100;
}

export function shoppingItemsFromIngredients(
  ingredients: Ingredient[],
  sourceRecipeId?: string,
): ShoppingItem[] {
  return ingredients.map((ingredient) => ({
    id: `${sourceRecipeId ?? 'item'}_${ingredient.id}_${Math.random().toString(36).slice(2, 6)}`,
    name: ingredient.name,
    amount: ingredient.amount,
    unit: ingredient.unit,
    category: categorizeIngredient(ingredient.name),
    checked: false,
    note: ingredient.note,
    sourceRecipeId,
  }));
}

export function formatShoppingLine(item: Pick<ShoppingItem, 'name' | 'amount' | 'unit'>): string {
  if (item.amount === undefined) return item.name;
  return `${item.amount} ${item.unit ?? ''} ${item.name}`.replace(/\s+/g, ' ').trim();
}

/** Common pantry suggestions (also used for autocomplete). */
export const COMMON_PANTRY_ITEMS = [
  'بيض', 'حليب', 'زبادي', 'جبن', 'زبدة', 'دقيق', 'سكر', 'ملح', 'أرز', 'معكرونة', 'خبز', 'طماطم',
  'بصل', 'ثوم', 'بطاطس', 'جزر', 'خيار', 'ليمون', 'فلفل', 'بقدونس', 'كزبرة', 'نعناع', 'دجاج', 'لحم',
  'سمك', 'تونة', 'عدس', 'حمص', 'فول', 'شوفان', 'زيت', 'خل', 'عسل', 'طحينة', 'شوكولاتة', 'كاكاو',
  'فانيلا', 'بيكنج باودر', 'صودا الخبز', 'نشا', 'قشطة', 'كريمة', 'جوز هند', 'لوز', 'فستق', 'تمر',
  'كمون', 'هيل', 'قرفة', 'كركم', 'زعفران', 'بهارات', 'ماء ورد', 'سميد', 'خميرة', 'مرق دجاج',
  'صلصة طماطم', 'معجون طماطم', 'بقسماط', 'ماء', 'زعتر', 'سماق', 'دبس رمان', 'لبن', 'موزاريلا',
];

export function suggestPantryItems(query: string, limit = 8): string[] {
  const q = normalizeArabic(query);
  if (!q) return COMMON_PANTRY_ITEMS.slice(0, limit);
  return COMMON_PANTRY_ITEMS.filter((item) => normalizeArabic(item).includes(q)).slice(0, limit);
}

const UNIT_LABEL_TO_KEY: Record<string, UnitKey> = Object.fromEntries(
  Object.values(UNITS).map((u) => [u.label, u.key]),
) as Record<string, UnitKey>;

export function unitKeyFromLabel(label: string): UnitKey | null {
  return UNIT_LABEL_TO_KEY[label] ?? parseUnit(label)?.key ?? null;
}

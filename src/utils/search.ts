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

/**
 * Arabic search synonyms. The first word in each group is the canonical one;
 * every member expands to the rest of the group so "باستا" finds "معكرونة",
 * "حساء" finds "شوربة", and so on. Original recipe text is never rewritten.
 */
const SYNONYM_GROUPS: string[][] = [
  ['كبسه', 'كبسة', 'بخاري', 'مندي', 'مقلوبه', 'مقلوبة'],
  ['ارز', 'رز', 'rice'],
  ['دجاج', 'دجاجه', 'جاج', 'chicken'],
  ['لحم', 'لحوم', 'لحمه', 'meat'],
  ['سمك', 'اسماك', 'سمكه', 'fish'],
  ['معكرونه', 'مكرونه', 'باستا', ' pasta', 'pasta', 'نودلز'],
  ['شوربه', 'شربه', 'حساء', 'soup'],
  ['سلطه', 'سلطات', 'salad'],
  ['كيك', 'كيكه', 'cake'],
  ['حلى', 'حلويات', 'حلو', 'dessert', 'sweets'],
  ['فطور', 'افطار', 'breakfast'],
  ['غداء', 'غدا', 'lunch'],
  ['عشاء', 'عشا', 'dinner'],
  ['مقبلات', 'مقبله', 'appetizer'],
  ['مشروب', 'مشروبات', 'عصير', 'drink', 'juice'],
  ['خبز', 'عجين', 'معجنات', 'bread', 'dough'],
  ['مرقه', 'مرق', 'broth', 'stock'],
  ['بيض', 'بيضه', 'egg'],
  ['جبن', 'جبنه', 'cheese'],
  ['حليب', 'لبن سائل', 'milk'],
  ['زبادي', 'روب', 'yogurt'],
  ['دقيق', 'طحين', 'flour'],
  ['سكر', 'sugar'],
  ['ملح', 'salt'],
  ['زيت', 'oil'],
  ['عسل', 'honey'],
  ['خل', 'vinegar'],
  ['طماطم', 'بندوره', 'طماط', 'tomato'],
  ['بصل', 'بصله', 'onion'],
  ['ثوم', 'توم', 'garlic'],
  ['بطاطس', 'بطاطا', 'potato'],
  ['جزر', 'carrot'],
  ['ليمون', 'lemon'],
  ['كمون', 'cumin'],
  ['هيل', 'حبهان', 'cardamom'],
  ['قرفه', 'cinnamon'],
  ['زعفران', 'saffron'],
  ['كركم', 'turmeric'],
  ['بهارات', 'spices'],
  ['شوكولاته', 'chocolate'],
  ['كاكاو', 'cocoa'],
  ['فانيلا', 'vanilla'],
  ['تمر', 'dates'],
  ['مكسرات', 'nuts'],
  ['لوز', 'almond'],
  ['فستق', 'pistachio'],
  ['جوز هند', 'coconut'],
  ['طحينه', 'tahini'],
  ['عدس', 'lentil'],
  ['حمص', 'chickpea'],
  ['فول', 'fava'],
  ['شوفان', 'oats'],
  ['سميد', 'semolina'],
  ['سمن', 'ghee'],
  ['زبده', 'butter'],
  ['كريمه', 'قشطه', 'cream'],
];

const SYNONYM_MAP = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  const normalized = group.map(normalizeArabic).filter(Boolean);
  for (const word of normalized) {
    const existing = SYNONYM_MAP.get(word) ?? [];
    SYNONYM_MAP.set(word, Array.from(new Set([...existing, ...normalized])));
  }
}

/** All normalized variants of a query word, including synonyms. */
export function synonymsFor(word: string): string[] {
  const normalized = normalizeArabic(word);
  if (!normalized) return [];
  return SYNONYM_MAP.get(normalized) ?? [normalized];
}

/** Simple Levenshtein distance used for light typo tolerance. */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length];
}

/** How many typos we tolerate for a word of this length (never for 1–2 letters). */
function allowedTypos(word: string): number {
  if (word.length >= 7) return 2;
  if (word.length >= 4) return 1;
  return 0;
}

/**
 * Checks whether `haystack` contains `needle`, tolerating Arabic spelling
 * variants and a small number of typos. `needle` is expected to be already
 * normalized and at least 2 characters long.
 */
export function fuzzyIncludes(haystack: string, needle: string): boolean {
  if (!needle) return true;
  if (haystack.includes(needle)) return true;
  const tolerance = allowedTypos(needle);
  if (!tolerance) return false;
  for (const token of haystack.split(' ')) {
    if (token.length < 3) continue;
    if (token.startsWith(needle) || needle.startsWith(token)) return true;
    if (Math.abs(token.length - needle.length) > tolerance) continue;
    if (levenshteinDistance(token, needle) <= tolerance) return true;
  }
  return false;
}

interface TextMatch {
  /** Score contribution, 0 when nothing matched. */
  score: number;
  /** The matched form (query word or synonym) for highlighting. */
  matched: string | null;
}

/**
 * Scores one normalized field against all query words (and their synonyms).
 * Longer words count for more, and synonyms score slightly lower than exact
 * text so the original wording still wins ties.
 */
function scoreField(field: string, words: string[], weight: number): TextMatch {
  let score = 0;
  let matched: string | null = null;
  for (const word of words) {
    const variants = synonymsFor(word);
    for (let index = 0; index < variants.length; index += 1) {
      const variant = variants[index];
      if (!variant) continue;
      const synonymPenalty = index === 0 ? 1 : 0.85;
      if (field.includes(variant)) {
        const bonus = Math.min(6, variant.length) / 6;
        const addition = weight * (0.7 + bonus) * synonymPenalty;
        score += addition;
        if (!matched) matched = word;
        break;
      }
      const tolerance = allowedTypos(variant);
      if (!tolerance) continue;
      const tokenHit = field.split(' ').some((token) => {
        if (token.length < 3) return false;
        if (token.startsWith(variant) || variant.startsWith(token)) return true;
        if (Math.abs(token.length - variant.length) > tolerance) return false;
        return levenshteinDistance(token, variant) <= tolerance;
      });
      if (tokenHit) {
        score += weight * 0.45 * synonymPenalty;
        if (!matched) matched = word;
        break;
      }
    }
  }
  return { score, matched };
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

/**
 * Searches recipes live. Partial words, Arabic spelling variants, a few typos
 * and common kitchen synonyms all match, and the original recipe text is
 * returned untouched. Title matches rank above ingredient matches, which rank
 * above tags, description and steps.
 */
export function searchRecipes(recipes: Recipe[], query: string): Recipe[] {
  const q = normalizeArabic(query);
  if (!q) return recipes;
  const words = q.split(' ').filter(Boolean);
  if (!words.length) return recipes;

  return recipes
    .map((recipe) => {
      const title = normalizeArabic(recipe.title);
      const ingredients = normalizeArabic(recipe.ingredients.map((i) => i.name).join(' '));
      const tags = normalizeArabic([...recipe.tags, ...recipe.occasions, ...recipe.dietary].join(' '));
      const description = normalizeArabic(`${recipe.description} ${recipe.cuisine ?? ''}`);
      const steps = normalizeArabic([...recipe.steps.map((s) => s.text), ...recipe.tips].join(' '));

      const titleMatch = scoreField(title, words, 12);
      const ingredientMatch = scoreField(ingredients, words, 7);
      const tagMatch = scoreField(tags, words, 4);
      const descriptionMatch = scoreField(description, words, 3);
      const stepMatch = scoreField(steps, words, 1.5);

      // Reward recipes that match every query word, but never hide partial hits.
      const fieldsMatched = [titleMatch, ingredientMatch, tagMatch, descriptionMatch, stepMatch].filter(
        (match) => match.score > 0,
      ).length;
      const completeness = fieldsMatched > 1 ? 1 + fieldsMatched * 0.05 : 1;
      const score =
        (titleMatch.score +
          ingredientMatch.score +
          tagMatch.score +
          descriptionMatch.score +
          stepMatch.score) *
        completeness;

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

/**
 * Searches recipes, SOS guides and substitutions in one normalized pass.
 * Uses the same Arabic normalization, synonym and typo rules as recipe search.
 */
export function globalSearch(
  query: string,
  recipes: Recipe[],
  guides: SosGuide[],
  substitutions: Substitution[],
  limit = 24,
): SearchResult[] {
  const q = normalizeArabic(query);
  if (q.length < 2) return [];
  const words = q.split(' ').filter(Boolean);
  const results: SearchResult[] = [];

  for (const recipe of searchRecipes(recipes, query).slice(0, limit)) {
    results.push({
      type: 'recipe',
      id: recipe.id,
      title: recipe.title,
      subtitle: recipe.description,
      href: `/recipes/${recipe.id}`,
      image: recipe.image,
      icon: 'recipe',
    });
  }
  for (const guide of guides) {
    const text = normalizeArabic(
      [guide.title, guide.summary, ...guide.causes, ...guide.keywords, ...guide.rescueSteps].join(' '),
    );
    if (scoreField(text, words, 1).score > 0) {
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
    if (scoreField(text, words, 1).score > 0) {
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

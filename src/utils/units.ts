import { normalizeArabic } from './arabic';

export type UnitKey =
  | 'cup'
  | 'tbsp'
  | 'tsp'
  | 'ml'
  | 'l'
  | 'g'
  | 'kg'
  | 'piece'
  | 'pinch'
  | 'clove'
  | 'slice'
  | 'can'
  | 'packet'
  | 'bunch'
  | 'taste';

export type Dimension = 'volume' | 'weight' | 'count' | 'unknown';

export interface UnitDefinition {
  key: UnitKey;
  label: string;
  short: string;
  dimension: Dimension;
  /** Base factor: ml for volume, grams for weight, 1 for count. */
  factor: number;
  aliases: string[];
}

export const UNITS: Record<UnitKey, UnitDefinition> = {
  cup: { key: 'cup', label: 'كوب', short: 'كوب', dimension: 'volume', factor: 240, aliases: ['كوب', 'أكواب', 'اكواب', 'كاسات', 'كاسه', 'كاسة'] },
  tbsp: { key: 'tbsp', label: 'ملعقة كبيرة', short: 'م.ك', dimension: 'volume', factor: 15, aliases: ['ملعقة كبيرة', 'ملاعق كبيرة', 'ملعقه كبيره', 'م.ك', 'م ك'] },
  tsp: { key: 'tsp', label: 'ملعقة صغيرة', short: 'م.ص', dimension: 'volume', factor: 5, aliases: ['ملعقة صغيرة', 'ملاعق صغيرة', 'ملعقه صغيره', 'م.ص', 'م ص'] },
  ml: { key: 'ml', label: 'ملليلتر', short: 'مل', dimension: 'volume', factor: 1, aliases: ['مل', 'ملل', 'مليلتر', 'ملليلتر', 'ml'] },
  l: { key: 'l', label: 'لتر', short: 'لتر', dimension: 'volume', factor: 1000, aliases: ['لتر', 'لترات', 'l'] },
  g: { key: 'g', label: 'جرام', short: 'جم', dimension: 'weight', factor: 1, aliases: ['جرام', 'غرام', 'جم', 'g'] },
  kg: { key: 'kg', label: 'كيلوجرام', short: 'كجم', dimension: 'weight', factor: 1000, aliases: ['كيلو', 'كيلوجرام', 'كجم', 'كغ', 'kg'] },
  piece: { key: 'piece', label: 'حبة', short: 'حبة', dimension: 'count', factor: 1, aliases: ['حبة', 'حبات', 'حبه', 'بيضة', 'بيضات', 'رأس', 'راس'] },
  pinch: { key: 'pinch', label: 'رشة', short: 'رشة', dimension: 'count', factor: 1, aliases: ['رشة', 'رشه', 'ذرة'] },
  clove: { key: 'clove', label: 'فص', short: 'فص', dimension: 'count', factor: 1, aliases: ['فص', 'فصوص'] },
  slice: { key: 'slice', label: 'شريحة', short: 'شريحة', dimension: 'count', factor: 1, aliases: ['شريحة', 'شرائح', 'شريحه'] },
  can: { key: 'can', label: 'علبة', short: 'علبة', dimension: 'count', factor: 1, aliases: ['علبة', 'علبه', 'علب'] },
  packet: { key: 'packet', label: 'ظرف', short: 'ظرف', dimension: 'count', factor: 1, aliases: ['ظرف', 'كيس', 'مغلف'] },
  bunch: { key: 'bunch', label: 'حزمة', short: 'حزمة', dimension: 'count', factor: 1, aliases: ['حزمة', 'حزمه', 'ضمة'] },
  taste: { key: 'taste', label: 'حسب الرغبة', short: '', dimension: 'unknown', factor: 1, aliases: ['حسب الرغبة', 'حسب الرغبه', 'للدهان', 'للتزيين', 'للقلي'] },
};

/** Grams per 240ml cup for common ingredients. Values are typical culinary references. */
export const DENSITIES: Array<{ match: string[]; gramsPerCup: number; label: string }> = [
  { match: ['دقيق', 'طحين', 'flour'], gramsPerCup: 120, label: 'دقيق' },
  { match: ['دقيق اسمر', 'whole wheat'], gramsPerCup: 120, label: 'دقيق أسمر' },
  { match: ['سكر ناعم', 'سكر بودرة', 'powdered sugar'], gramsPerCup: 120, label: 'سكر بودرة' },
  { match: ['سكر بني', 'brown sugar'], gramsPerCup: 220, label: 'سكر بني' },
  { match: ['سكر'], gramsPerCup: 200, label: 'سكر' },
  { match: ['زبدة', 'butter'], gramsPerCup: 227, label: 'زبدة' },
  { match: ['سمن', 'ghee'], gramsPerCup: 218, label: 'سمن' },
  { match: ['حليب مكثف', 'condensed milk'], gramsPerCup: 306, label: 'حليب مكثف' },
  { match: ['حليب', 'لبن', 'milk'], gramsPerCup: 240, label: 'حليب' },
  { match: ['ماء', 'ماء دافئ', 'water'], gramsPerCup: 240, label: 'ماء' },
  { match: ['زيت', 'oil'], gramsPerCup: 218, label: 'زيت' },
  { match: ['عسل', 'دبس', 'honey', 'molasses'], gramsPerCup: 340, label: 'عسل أو دبس' },
  { match: ['كاكاو', 'cocoa'], gramsPerCup: 85, label: 'كاكاو' },
  { match: ['ارز', 'rice'], gramsPerCup: 185, label: 'أرز' },
  { match: ['سميد', 'semolina'], gramsPerCup: 165, label: 'سميد' },
  { match: ['شوفان', 'oats'], gramsPerCup: 90, label: 'شوفان' },
  { match: ['زبادي', 'روب', 'yogurt'], gramsPerCup: 245, label: 'زبادي' },
  { match: ['كريمة', 'cream'], gramsPerCup: 240, label: 'كريمة' },
  { match: ['تمر', 'dates'], gramsPerCup: 150, label: 'تمر' },
  { match: ['لوز', 'almond'], gramsPerCup: 140, label: 'لوز' },
  { match: ['فستق', 'pistachio'], gramsPerCup: 125, label: 'فستق' },
  { match: ['ملح', 'salt'], gramsPerCup: 288, label: 'ملح' },
  { match: ['نشا', 'cornstarch'], gramsPerCup: 120, label: 'نشا' },
  { match: ['بقسماط', 'breadcrumbs'], gramsPerCup: 108, label: 'بقسماط' },
  { match: ['معجون طماطم', 'صلصة طماطم', 'tomato paste'], gramsPerCup: 264, label: 'معجون طماطم' },
  { match: ['جوز هند', 'coconut'], gramsPerCup: 90, label: 'جوز هند' },
  { match: ['مكسرات', 'nuts'], gramsPerCup: 130, label: 'مكسرات' },
];

export function parseUnit(unit: string | undefined): UnitDefinition | null {
  if (!unit) return null;
  const normalized = normalizeArabic(unit);
  if (!normalized) return null;
  for (const def of Object.values(UNITS)) {
    if (def.aliases.some((alias) => normalizeArabic(alias) === normalized)) return def;
  }
  for (const def of Object.values(UNITS)) {
    if (def.aliases.some((alias) => normalized.includes(normalizeArabic(alias)))) return def;
  }
  return null;
}

export function unitLabel(unit?: UnitKey | string): string {
  if (!unit) return '';
  const def = typeof unit === 'string' && unit in UNITS ? UNITS[unit as UnitKey] : parseUnit(unit);
  return def ? def.label : String(unit);
}

export function getDensity(ingredientName: string): { gramsPerCup: number; label: string } | null {
  const normalized = normalizeArabic(ingredientName);
  for (const density of DENSITIES) {
    if (density.match.some((m) => normalized.includes(normalizeArabic(m)))) {
      return { gramsPerCup: density.gramsPerCup, label: density.label };
    }
  }
  return null;
}

export interface ConversionResult {
  value: number;
  unit: UnitKey;
  approximate: boolean;
  note?: string;
}

/**
 * Converts between units. Volume ↔ weight requires an ingredient density;
 * when it is unknown we return null instead of guessing.
 */
export function convertUnits(
  value: number,
  from: UnitKey,
  to: UnitKey,
  ingredientName?: string,
): ConversionResult | null {
  if (!Number.isFinite(value)) return null;
  const fromDef = UNITS[from];
  const toDef = UNITS[to];
  if (!fromDef || !toDef) return null;
  if (from === to) return { value, unit: to, approximate: false };

  if (fromDef.dimension === 'volume' && toDef.dimension === 'weight') {
    const density = ingredientName ? getDensity(ingredientName) : null;
    if (!density) return null;
    const grams = (value * fromDef.factor * density.gramsPerCup) / 240;
    return {
      value: grams / toDef.factor,
      unit: to,
      approximate: true,
      note: 'تحويل تقديري حسب كثافة المكوّن، وقد يختلف قليلاً حسب النوع والطحن.',
    };
  }
  if (fromDef.dimension === 'weight' && toDef.dimension === 'volume') {
    const density = ingredientName ? getDensity(ingredientName) : null;
    if (!density) return null;
    const ml = (value * fromDef.factor * 240) / density.gramsPerCup;
    return {
      value: ml / toDef.factor,
      unit: to,
      approximate: true,
      note: 'تحويل تقديري حسب كثافة المكوّن، وقد يختلف قليلاً حسب النوع والطحن.',
    };
  }
  if (fromDef.dimension !== toDef.dimension) return null;
  // Count units (piece, clove, can…) are not interchangeable with each other.
  if (fromDef.dimension === 'count' && from !== to) return null;
  const base = value * fromDef.factor;
  return { value: base / toDef.factor, unit: to, approximate: false };
}

/** Picks a friendly display unit: 1500 ml → 1.5 لتر، 1200 g → 1.2 كجم. */
export function prettyConvert(value: number, from: UnitKey): ConversionResult {
  if (from === 'ml' && value >= 1000) {
    return { value: value / 1000, unit: 'l', approximate: false };
  }
  if (from === 'g' && value >= 1000) {
    return { value: value / 1000, unit: 'kg', approximate: false };
  }
  return { value, unit: from, approximate: false };
}

export function convertQuantityText(
  value: number,
  from: UnitKey | string,
  to: UnitKey | string,
  ingredientName?: string,
): string | null {
  const fromDef = typeof from === 'string' && from in UNITS ? UNITS[from as UnitKey] : parseUnit(from);
  const toDef = typeof to === 'string' && to in UNITS ? UNITS[to as UnitKey] : parseUnit(to);
  if (!fromDef || !toDef) return null;
  const result = convertUnits(value, fromDef.key, toDef.key, ingredientName);
  if (!result) return null;
  return `${Number(result.value.toFixed(2))} ${toDef.label}`;
}

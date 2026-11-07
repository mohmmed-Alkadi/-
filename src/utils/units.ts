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
  taste: { key: 'taste', label: 'حسب الرغبة', short: '', dimension: 'unknown', factor: 1, aliases: ['حسب الرغبة', 'حسب الرغبه', 'للدهان', 'للدهن', 'للتزيين', 'للقلي'] },
};

export type IngredientForm = 'ground' | 'whole' | 'liquid' | 'other';
export type IngredientGroup = 'spice' | 'dry' | 'liquid' | 'other';

/**
 * Approximate culinary reference densities. These are NOT laboratory values:
 * packing, aeration, grinding and the size of the cup all change the result.
 * Each entry keeps its own value so we never apply one density to every food.
 * `min`/`max` are a realistic range for the same ingredient, not a guarantee.
 */
export interface IngredientDensity {
  id: string;
  label: string;
  aliases: string[];
  form: IngredientForm;
  group: IngredientGroup;
  gramsPerCup: number;
  minGramsPerCup?: number;
  maxGramsPerCup?: number;
  /** True when the value is a typical cooking estimate rather than a fixed standard. */
  approximate: boolean;
  note?: string;
}

const SPICE_NOTE = 'قيمة تقديرية للبهارات؛ الطحن والرص يغيّران الوزن. وزنّها بالميزان إذا كانت الدقة مهمة.';

export const INGREDIENT_DENSITIES: IngredientDensity[] = [
  // ===== البهارات =====
  {
    id: 'cumin-ground',
    label: 'كمون مطحون',
    aliases: ['كمون مطحون', 'كمون مفروم', 'كمون ناعم', 'cumin powder', 'ground cumin'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 100,
    minGramsPerCup: 90,
    maxGramsPerCup: 112,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'cumin-whole',
    label: 'كمون حب',
    aliases: ['كمون حب', 'كمون صحيح', 'حبوب كمون', 'cumin seeds', 'whole cumin'],
    form: 'whole',
    group: 'spice',
    gramsPerCup: 105,
    minGramsPerCup: 98,
    maxGramsPerCup: 112,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'turmeric',
    label: 'كركم مطحون',
    aliases: ['كركم', 'كركم مطحون', 'turmeric'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 105,
    minGramsPerCup: 95,
    maxGramsPerCup: 115,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'coriander-ground',
    label: 'كزبرة مطحونة',
    aliases: ['كزبرة مطحونة', 'كزبره مطحونه', 'كزبرة ناعمة', 'coriander powder', 'ground coriander'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 90,
    minGramsPerCup: 82,
    maxGramsPerCup: 100,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'coriander-whole',
    label: 'كزبرة حب',
    aliases: ['كزبرة حب', 'كزبره حب', 'حبوب كزبرة', 'coriander seeds', 'whole coriander'],
    form: 'whole',
    group: 'spice',
    gramsPerCup: 100,
    minGramsPerCup: 92,
    maxGramsPerCup: 108,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'black-pepper-ground',
    label: 'فلفل أسود مطحون',
    aliases: ['فلفل اسود', 'فلفل أسود', 'فلفل أسود مطحون', 'فلفل اسود مطحون', 'black pepper', 'ground black pepper'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 110,
    minGramsPerCup: 100,
    maxGramsPerCup: 120,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'black-pepper-whole',
    label: 'فلفل أسود حب',
    aliases: ['فلفل اسود حب', 'فلفل أسود حب', 'فلفل اسود صحيح', 'حبوب فلفل اسود', 'black peppercorns', 'whole black pepper'],
    form: 'whole',
    group: 'spice',
    gramsPerCup: 105,
    minGramsPerCup: 98,
    maxGramsPerCup: 115,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'cinnamon-ground',
    label: 'قرفة مطحونة',
    aliases: ['قرفة', 'قرفه', 'قرفة مطحونة', 'قرفه مطحونه', 'cinnamon', 'ground cinnamon'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 110,
    minGramsPerCup: 100,
    maxGramsPerCup: 120,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'cinnamon-sticks',
    label: 'قرفة عيدان',
    aliases: ['قرفة عيدان', 'قرفه عيدان', 'أعواد قرفة', 'اعواد قرفه', 'قرفة خشب', 'cinnamon sticks'],
    form: 'whole',
    group: 'spice',
    gramsPerCup: 80,
    minGramsPerCup: 65,
    maxGramsPerCup: 95,
    approximate: true,
    note: 'العيدان مليانة فراغات، والوزن يختلف كثير حسب التكسير وطريقة الرص.',
  },
  {
    id: 'paprika',
    label: 'بابريكا',
    aliases: ['بابريكا', 'فلفل احمر حلو', 'فلفل أحمر حلو', 'paprika'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 110,
    minGramsPerCup: 100,
    maxGramsPerCup: 120,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'chili-ground',
    label: 'شطة مطحونة',
    aliases: ['شطة', 'شطه', 'شطة مطحونة', 'شطه مطحونه', 'فلفل احمر حار', 'فلفل أحمر حار', 'chili powder', 'cayenne'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 120,
    minGramsPerCup: 108,
    maxGramsPerCup: 132,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'cardamom-ground',
    label: 'هيل مطحون',
    aliases: ['هيل', 'هيل مطحون', 'هيل ناعم', 'حبهان مطحون', 'cardamom powder', 'ground cardamom'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 90,
    minGramsPerCup: 82,
    maxGramsPerCup: 98,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'cardamom-whole',
    label: 'هيل حب',
    aliases: ['هيل حب', 'هيل صحيح', 'حبوب هيل', 'حبهان', 'cardamom pods', 'whole cardamom'],
    form: 'whole',
    group: 'spice',
    gramsPerCup: 95,
    minGramsPerCup: 85,
    maxGramsPerCup: 105,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'cloves-ground',
    label: 'قرنفل مطحون',
    aliases: ['قرنفل', 'قرنفل مطحون', 'cloves', 'ground cloves'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 105,
    minGramsPerCup: 96,
    maxGramsPerCup: 115,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'ginger-ground',
    label: 'زنجبيل مطحون',
    aliases: ['زنجبيل مطحون', 'زنجبيل ناعم', 'ginger powder', 'ground ginger'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 85,
    minGramsPerCup: 78,
    maxGramsPerCup: 95,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'thyme-dried',
    label: 'زعتر',
    aliases: ['زعتر', 'زعتر جاف', 'زعتر مجفف', 'thyme', 'dried thyme'],
    form: 'other',
    group: 'spice',
    gramsPerCup: 50,
    minGramsPerCup: 40,
    maxGramsPerCup: 62,
    approximate: true,
    note: 'الأعشاب المجففة خفيفة جداً وتتأثر بالطحن والرص. القيمة تقريبية.',
  },
  {
    id: 'sumac',
    label: 'سماق',
    aliases: ['سماق', 'سماق مطحون', 'sumac'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 95,
    minGramsPerCup: 86,
    maxGramsPerCup: 105,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'nutmeg-ground',
    label: 'جوزة الطيب مطحونة',
    aliases: ['جوزة الطيب', 'جوزه الطيب', 'جوزة الطيب مطحونة', 'جوزه الطيب مطحونه', 'nutmeg', 'ground nutmeg'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 110,
    minGramsPerCup: 100,
    maxGramsPerCup: 120,
    approximate: true,
    note: SPICE_NOTE,
  },
  {
    id: 'mixed-spices',
    label: 'بهارات مشكلة',
    aliases: ['بهارات', 'بهارات مشكلة', 'بهارات مشكله', 'mixed spices', 'all spice'],
    form: 'ground',
    group: 'spice',
    gramsPerCup: 95,
    minGramsPerCup: 85,
    maxGramsPerCup: 105,
    approximate: true,
    note: SPICE_NOTE,
  },

  // ===== المكونات الجافة =====
  {
    id: 'flour',
    label: 'دقيق',
    aliases: ['دقيق', 'طحين', 'دقيق أبيض', 'flour', 'all purpose flour'],
    form: 'other',
    group: 'dry',
    gramsPerCup: 120,
    minGramsPerCup: 110,
    maxGramsPerCup: 130,
    approximate: true,
    note: 'الدقيق يتفاوت حسب الرص والغربلة. القيمة تقريبية والوزن أدق في المخبوزات.',
  },
  { id: 'flour-whole', label: 'دقيق أسمر', aliases: ['دقيق اسمر', 'دقيق أسمر', 'whole wheat flour'], form: 'other', group: 'dry', gramsPerCup: 120, minGramsPerCup: 110, maxGramsPerCup: 130, approximate: true, note: 'قيمة تقديرية حسب الرص والغربلة.' },
  { id: 'sugar', label: 'سكر', aliases: ['سكر', 'سكر أبيض', 'sugar', 'white sugar'], form: 'other', group: 'dry', gramsPerCup: 200, minGramsPerCup: 190, maxGramsPerCup: 210, approximate: true, note: 'السكر يتفاوت حسب حجم الحبيبات والرص.' },
  { id: 'powdered-sugar', label: 'سكر بودرة', aliases: ['سكر بودرة', 'سكر ناعم', 'سكر مطحون', 'powdered sugar', 'icing sugar'], form: 'other', group: 'dry', gramsPerCup: 120, minGramsPerCup: 110, maxGramsPerCup: 130, approximate: true, note: 'السكر البودرة يتكتل ويتأثر بالرص، فالقيمة تقديرية.' },
  { id: 'brown-sugar', label: 'سكر بني', aliases: ['سكر بني', 'سكر احمر', 'brown sugar'], form: 'other', group: 'dry', gramsPerCup: 220, minGramsPerCup: 200, maxGramsPerCup: 235, approximate: true, note: 'نسبة الرطوبة في السكر البني تغيّر الوزن.' },
  { id: 'rice', label: 'أرز', aliases: ['أرز', 'ارز', 'رز', 'rice'], form: 'other', group: 'dry', gramsPerCup: 185, minGramsPerCup: 170, maxGramsPerCup: 200, approximate: true, note: 'الأرز يختلف حسب النوع وحجم الحبة والرص.' },
  { id: 'lentils', label: 'عدس', aliases: ['عدس', 'عدس حب', 'lentils', 'lentil'], form: 'other', group: 'dry', gramsPerCup: 190, minGramsPerCup: 180, maxGramsPerCup: 200, approximate: true, note: 'قيمة تقديرية حسب نوع العدس وحجم الحبة.' },
  { id: 'bulgur', label: 'برغل', aliases: ['برغل', 'برغول', 'bulgur', 'burghul'], form: 'other', group: 'dry', gramsPerCup: 180, minGramsPerCup: 165, maxGramsPerCup: 195, approximate: true, note: 'البرغل الخشن والناعم يختلفان في الوزن.' },
  { id: 'starch', label: 'نشا', aliases: ['نشا', 'نشاء', 'نشا الذرة', 'cornstarch', 'corn starch'], form: 'other', group: 'dry', gramsPerCup: 120, minGramsPerCup: 110, maxGramsPerCup: 130, approximate: true, note: 'النشا خفيف ويتأثر بالرص.' },
  { id: 'salt', label: 'ملح', aliases: ['ملح', 'ملح ناعم', 'salt', 'table salt'], form: 'other', group: 'dry', gramsPerCup: 288, minGramsPerCup: 260, maxGramsPerCup: 300, approximate: true, note: 'الملح الناعم والخشن يختلفان كثيراً في الوزن. القيمة تقديرية.' },
  { id: 'semolina', label: 'سميد', aliases: ['سميد', 'semolina'], form: 'other', group: 'dry', gramsPerCup: 165, minGramsPerCup: 150, maxGramsPerCup: 180, approximate: true, note: 'السميد يختلف حسب الخشونة والرص.' },
  { id: 'oats', label: 'شوفان', aliases: ['شوفان', 'شوفان مطحون', 'oats', 'oatmeal'], form: 'other', group: 'dry', gramsPerCup: 90, minGramsPerCup: 80, maxGramsPerCup: 100, approximate: true, note: 'الشوفان خفيف ويتأثر بالرص.' },
  { id: 'cocoa', label: 'كاكاو', aliases: ['كاكاو', 'كاكاو بودرة', 'cocoa', 'cocoa powder'], form: 'other', group: 'dry', gramsPerCup: 85, minGramsPerCup: 75, maxGramsPerCup: 95, approximate: true, note: 'الكاكاو يتكتل ويتأثر بالغربلة والرص.' },
  { id: 'shredded-coconut', label: 'جوز الهند المبشور', aliases: ['جوز هند', 'جوز الهند', 'جوز هند مبشور', 'جوز الهند المبشور', 'coconut', 'shredded coconut'], form: 'other', group: 'dry', gramsPerCup: 80, minGramsPerCup: 70, maxGramsPerCup: 90, approximate: true, note: 'الوزن يختلف حسب نعومة أو خشونة البشر.' },

  // ===== السوائل وشبه السائلة =====
  { id: 'water', label: 'ماء', aliases: ['ماء', 'ماء دافئ', 'ماء ساخن', 'water'], form: 'liquid', group: 'liquid', gramsPerCup: 240, minGramsPerCup: 238, maxGramsPerCup: 242, approximate: false, note: 'الماء هو المرجع: الكوب القياسي ٢٤٠ مل ≈ ٢٤٠ جم.' },
  { id: 'milk', label: 'حليب', aliases: ['حليب', 'حليب سائل', 'milk'], form: 'liquid', group: 'liquid', gramsPerCup: 245, minGramsPerCup: 240, maxGramsPerCup: 250, approximate: true, note: 'الكثافة تختلف قليلاً حسب نسبة الدسم.' },
  { id: 'oil', label: 'زيت', aliases: ['زيت', 'زيت نباتي', 'زيت زيتون', 'oil', 'olive oil'], form: 'liquid', group: 'liquid', gramsPerCup: 218, minGramsPerCup: 214, maxGramsPerCup: 222, approximate: true, note: 'الزيوت أخف من الماء، والفرق بسيط بين الأنواع.' },
  { id: 'honey', label: 'عسل', aliases: ['عسل', 'عسل نحل', 'دبس', 'honey', 'molasses'], form: 'liquid', group: 'liquid', gramsPerCup: 340, minGramsPerCup: 330, maxGramsPerCup: 350, approximate: true, note: 'العسل ثقيل ويتأثر بالحرارة والرطوبة.' },
  { id: 'vinegar', label: 'خل', aliases: ['خل', 'خل أبيض', 'خل تفاح', 'vinegar'], form: 'liquid', group: 'liquid', gramsPerCup: 240, minGramsPerCup: 236, maxGramsPerCup: 244, approximate: true, note: 'قريب من كثافة الماء، والقيمة تقديرية.' },
  { id: 'lemon-juice', label: 'عصير ليمون', aliases: ['عصير ليمون', 'عصير الليمون', 'ليمون معصور', 'lemon juice'], form: 'liquid', group: 'liquid', gramsPerCup: 240, minGramsPerCup: 236, maxGramsPerCup: 244, approximate: true, note: 'قريب من كثافة الماء، والقيمة تقديرية.' },
  { id: 'yogurt', label: 'لبن / زبادي', aliases: ['لبن', 'زبادي', 'روب', 'لبن رائب', 'yogurt', 'laban'], form: 'liquid', group: 'liquid', gramsPerCup: 245, minGramsPerCup: 240, maxGramsPerCup: 250, approximate: true, note: 'اللبن الرائب يختلف حسب نسبة الدسم وطريقة التصفية.' },
  { id: 'melted-butter', label: 'زبدة مذابة', aliases: ['زبدة مذابة', 'زبده مذابه', 'زبدة سائلة', 'melted butter'], form: 'liquid', group: 'liquid', gramsPerCup: 227, minGramsPerCup: 220, maxGramsPerCup: 232, approximate: true, note: 'الزبدة المذابة تختلف عن الزبدة الصلبة في طريقة القياس.' },
  { id: 'butter', label: 'زبدة', aliases: ['زبدة', 'زبده', 'butter'], form: 'other', group: 'other', gramsPerCup: 227, minGramsPerCup: 220, maxGramsPerCup: 232, approximate: true, note: 'الزبدة الصلبة تتأثر بالرص ودرجة الحرارة.' },
  { id: 'ghee', label: 'سمن', aliases: ['سمن', 'سمنة', 'ghee'], form: 'other', group: 'other', gramsPerCup: 218, minGramsPerCup: 212, maxGramsPerCup: 224, approximate: true, note: 'قيمة تقديرية حسب نوع السمن وحرارته.' },
  { id: 'condensed-milk', label: 'حليب مكثف', aliases: ['حليب مكثف', 'حليب مركز', 'condensed milk'], form: 'liquid', group: 'liquid', gramsPerCup: 306, minGramsPerCup: 300, maxGramsPerCup: 312, approximate: true, note: 'الحليب المكثف ثقيل، والعلامات التجارية تختلف قليلاً.' },
  { id: 'cream', label: 'كريمة', aliases: ['كريمة', 'كريمه', 'قشطة سائلة', 'cream'], form: 'liquid', group: 'liquid', gramsPerCup: 240, minGramsPerCup: 235, maxGramsPerCup: 245, approximate: true, note: 'الكريمة تختلف حسب نسبة الدسم.' },
  { id: 'tomato-paste', label: 'معجون طماطم', aliases: ['معجون طماطم', 'معجون طماطم', 'صلصة طماطم', 'صلصه طماطم', 'tomato paste'], form: 'other', group: 'other', gramsPerCup: 264, minGramsPerCup: 255, maxGramsPerCup: 275, approximate: true, note: 'المعجون يتأثر بالتركيز والرطوبة.' },
  { id: 'tahini', label: 'طحينة', aliases: ['طحينة', 'طحينه', 'tahini'], form: 'liquid', group: 'liquid', gramsPerCup: 240, minGramsPerCup: 230, maxGramsPerCup: 250, approximate: true, note: 'الطحينة تتأثر بدرجة التحميص والزيت الظاهر.' },
  { id: 'sesame', label: 'سمسم', aliases: ['سمسم', 'بذور سمسم', 'sesame', 'sesame seeds'], form: 'other', group: 'other', gramsPerCup: 144, minGramsPerCup: 135, maxGramsPerCup: 155, approximate: true, note: 'قيمة تقديرية حسب الرص.' },
  { id: 'nuts-chopped', label: 'مكسرات مفرومة', aliases: ['مكسرات', 'مكسرات مفرومة', 'مكسرات مفرومه', 'nuts', 'chopped nuts'], form: 'other', group: 'other', gramsPerCup: 130, minGramsPerCup: 115, maxGramsPerCup: 145, approximate: true, note: 'الوزن يختلف كثير حسب نوع المكسرات وحجم التقطيع.' },
  { id: 'almond', label: 'لوز', aliases: ['لوز', 'almond'], form: 'other', group: 'other', gramsPerCup: 140, minGramsPerCup: 130, maxGramsPerCup: 150, approximate: true, note: 'قيمة تقديرية حسب التقطيع والرص.' },
  { id: 'pistachio', label: 'فستق', aliases: ['فستق', 'فستق حلبي', 'pistachio'], form: 'other', group: 'other', gramsPerCup: 125, minGramsPerCup: 115, maxGramsPerCup: 135, approximate: true, note: 'قيمة تقديرية حسب التقطيع والرص.' },
  { id: 'dates', label: 'تمر', aliases: ['تمر', 'dates'], form: 'other', group: 'other', gramsPerCup: 150, minGramsPerCup: 140, maxGramsPerCup: 165, approximate: true, note: 'التمر يختلف حسب النوع والرطوبة.' },
  { id: 'breadcrumbs', label: 'بقسماط', aliases: ['بقسماط', 'breadcrumbs'], form: 'other', group: 'dry', gramsPerCup: 108, minGramsPerCup: 98, maxGramsPerCup: 118, approximate: true, note: 'قيمة تقديرية حسب نعومة البقسماط والرص.' },

  // ===== مكونات أخرى =====
  { id: 'garlic-minced', label: 'ثوم مفروم', aliases: ['ثوم مفروم', 'ثوم مفرومه', 'توم مفروم', 'minced garlic'], form: 'other', group: 'other', gramsPerCup: 140, minGramsPerCup: 130, maxGramsPerCup: 150, approximate: true, note: 'الثوم المفروم يتأثر بحجم التقطيع والرطوبة.' },
  { id: 'onion-chopped', label: 'بصل مفروم', aliases: ['بصل مفروم', 'بصل مفرومه', 'بصل مقطع', 'chopped onion'], form: 'other', group: 'other', gramsPerCup: 160, minGramsPerCup: 150, maxGramsPerCup: 170, approximate: true, note: 'البصل المفروم يتأثر بحجم التقطيع.' },
];

/** Backwards-compatible shape used by older callers. */
export const DENSITIES: Array<{ match: string[]; gramsPerCup: number; label: string }> = INGREDIENT_DENSITIES.map(
  (entry) => ({ match: [entry.label, ...entry.aliases], gramsPerCup: entry.gramsPerCup, label: entry.label }),
);

export const DENSITY_SUGGESTIONS = [
  'كمون مطحون',
  'كمون حب',
  'كركم',
  'كزبرة مطحونة',
  'فلفل أسود مطحون',
  'قرفة مطحونة',
  'بابريكا',
  'زعتر',
  'سماق',
  'دقيق',
  'سكر',
  'أرز',
  'عدس',
  'نشا',
  'سميد',
  'شوفان',
  'كاكاو',
  'ماء',
  'حليب',
  'زيت',
  'عسل',
  'خل',
  'لبن',
  'زبدة مذابة',
  'ثوم مفروم',
  'بصل مفروم',
  'معجون طماطم',
  'طحينة',
  'سمسم',
  'مكسرات مفرومة',
];

function levenshtein(a: string, b: string): number {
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

function hasFormHint(query: string, form: IngredientForm): number {
  const q = normalizeArabic(query);
  const ground = /(مطحون|مطحونه|ناعم|ناعمه|بودره|مفروم|مفرومه)/.test(q);
  const whole = /(حب|حبوب|صحيح|صحيحه|عيدان|اعواد|خشب|بذور)/.test(q);
  if (ground && form === 'ground') return 12;
  if (whole && form === 'whole') return 12;
  if (ground && form === 'whole') return -30;
  if (whole && form === 'ground') return -30;
  return 0;
}

export interface IngredientMatch {
  ingredient: IngredientDensity;
  score: number;
}

/**
 * Finds ingredient densities using Arabic normalization, aliases and light
 * typo tolerance. It returns ranked matches so the UI can let the user pick
 * the right form (ground vs whole) instead of silently guessing.
 */
export function findIngredientDensities(query: string, limit = 8): IngredientMatch[] {
  const q = normalizeArabic(query);
  if (!q) return [];
  const matches: IngredientMatch[] = [];
  for (const ingredient of INGREDIENT_DENSITIES) {
    const names = [ingredient.label, ...ingredient.aliases].map(normalizeArabic);
    let score = 0;
    for (const name of names) {
      if (name === q) score = Math.max(score, 100);
      else if (name.startsWith(q)) score = Math.max(score, 72 + Math.min(20, q.length));
      else if (name.includes(q)) score = Math.max(score, 45 + Math.min(20, q.length));
      else if (q.length >= 3) {
        for (const token of name.split(' ')) {
          if (token.length < 3) continue;
          if (token.startsWith(q)) score = Math.max(score, 35);
          else if (q.length >= 4 && Math.abs(token.length - q.length) <= 1 && levenshtein(token, q) <= 1) {
            score = Math.max(score, 30);
          }
        }
      }
    }
    score += hasFormHint(query, ingredient.form);
    if (score > 0) matches.push({ ingredient, score });
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function getDensity(ingredientName: string): IngredientDensity | null {
  return findIngredientDensities(ingredientName, 1)[0]?.ingredient ?? null;
}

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

export interface ConversionResult {
  value: number;
  unit: UnitKey;
  approximate: boolean;
  note?: string;
  /** Approximate range when a reference range is available. */
  range?: { min: number; max: number; unit: UnitKey };
}

function densityNote(density: IngredientDensity): string {
  const base = 'تحويل تقديري حسب كثافة المكوّن، وقد يختلف حسب الطحن والضغط وطريقة الرص.';
  return density.note ? `${base} ${density.note}` : base;
}

function rangeForWeight(density: IngredientDensity, from: UnitDefinition, to: UnitDefinition): ConversionResult['range'] {
  if (density.minGramsPerCup === undefined || density.maxGramsPerCup === undefined) return undefined;
  return {
    min: (density.minGramsPerCup * from.factor) / 240 / to.factor,
    max: (density.maxGramsPerCup * from.factor) / 240 / to.factor,
    unit: to.key,
  };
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
      approximate: density.approximate,
      note: densityNote(density),
      range: rangeForWeight(density, fromDef, toDef),
    };
  }
  if (fromDef.dimension === 'weight' && toDef.dimension === 'volume') {
    const density = ingredientName ? getDensity(ingredientName) : null;
    if (!density) return null;
    const ml = (value * fromDef.factor * 240) / density.gramsPerCup;
    const range =
      density.minGramsPerCup !== undefined && density.maxGramsPerCup !== undefined
        ? {
            // Smaller grams per cup means more volume for the same weight.
            min: (value * fromDef.factor * 240) / density.maxGramsPerCup / toDef.factor,
            max: (value * fromDef.factor * 240) / density.minGramsPerCup / toDef.factor,
            unit: to,
          }
        : undefined;
    return {
      value: ml / toDef.factor,
      unit: to,
      approximate: density.approximate,
      note: densityNote(density),
      range,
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

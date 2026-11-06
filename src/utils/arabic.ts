/** Arabic text helpers: normalization, digits, and friendly pluralization. */

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function toWesternDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));
}

export function toArabicDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
}

/**
 * Parses a human-typed cooking quantity without forcing the input itself to be
 * numeric. Accepts Western and Arabic (Indic + Persian) digits, a comma or the
 * Arabic decimal separator, and returns null for empty or invalid text so the
 * form can keep the raw text while the user is still editing.
 *
 * Examples: "٢٫٥" -> 2.5, "1,5" -> 1.5, "-3" -> -3, "" -> null, "1.2.3" -> null.
 */
export function parseNumericInput(value: string): number | null {
  const cleaned = toWesternDigits(value)
    .replace(/[٫,]/g, '.')
    .replace(/[٬\s]/g, '')
    .trim();
  if (!cleaned) return null;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Normalizes Arabic text so users can find "شاي" while typing "شاى",
 * or "كريمه" while the recipe says "كريمة".
 */
export function normalizeArabic(value: string): string {
  return toWesternDigits(value)
    .toLowerCase()
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function includesNormalized(haystack: string, needle: string): boolean {
  const h = normalizeArabic(haystack);
  const n = normalizeArabic(needle);
  if (!n) return true;
  return h.includes(n);
}

const ARABIC_PLURALS: Record<string, [string, string, string]> = {
  دقيقة: ['دقيقة', 'دقيقتان', 'دقائق'],
  ساعة: ['ساعة', 'ساعتان', 'ساعات'],
  يوم: ['يوم', 'يومان', 'أيام'],
  حبة: ['حبة', 'حبتان', 'حبات'],
  كوب: ['كوب', 'كوبان', 'أكواب'],
  ملعقة: ['ملعقة', 'ملعقتان', 'ملاعق'],
  وصفة: ['وصفة', 'وصفتان', 'وصفات'],
  فرد: ['فرد', 'فردان', 'أفراد'],
};

export function arabicPlural(count: number, singular: string): string {
  const forms = ARABIC_PLURALS[singular];
  if (!forms) return singular;
  if (count === 1) return forms[0];
  if (count === 2) return forms[1];
  const n = count % 100;
  if (n >= 3 && n <= 10) return forms[2];
  return forms[0];
}

/** Formats minutes as friendly Arabic, e.g. 90 → "ساعة و٣٠ دقيقة". */
export function formatMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return 'بدون وقت';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  const parts: string[] = [];
  if (h) parts.push(`${h} ${arabicPlural(h, 'ساعة')}`);
  if (m) parts.push(`${m} ${arabicPlural(m, 'دقيقة')}`);
  return parts.join(' و');
}

export function formatDurationShort(minutes: number): string {
  if (minutes < 60) return `${minutes} د`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} س ${m} د` : `${h} س`;
}

const FRACTIONS: Array<[number, string]> = [
  [1 / 8, '⅛'],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [3 / 8, '⅜'],
  [1 / 2, '½'],
  [5 / 8, '⅝'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
  [7 / 8, '⅞'],
];

/** Formats a cooking quantity without ugly long decimals. */
export function formatQuantity(value: number | undefined): string {
  if (value === undefined || value === null || Number.isNaN(value)) return '';
  if (value === 0) return '0';
  const rounded = Math.round(value * 100) / 100;
  const whole = Math.floor(rounded);
  const rest = rounded - whole;
  if (rest < 0.02) return String(whole);
  if (rest > 0.98) return String(whole + 1);
  for (const [fraction, glyph] of FRACTIONS) {
    if (Math.abs(rest - fraction) < 0.035) {
      return whole ? `${whole} ${glyph}` : glyph;
    }
  }
  return String(Number(rounded.toFixed(2)));
}

export function formatAmountWithUnit(amount?: number, unit?: string): string {
  if (amount === undefined) return unit ? unit : '—';
  const q = formatQuantity(amount);
  return unit ? `${q} ${unit}` : q;
}

function parseDisplayDate(iso: string): Date {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }
  return new Date(iso);
}

export function formatDateAr(iso: string): string {
  const date = parseDisplayDate(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ar', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDateShort(iso: string): string {
  const date = parseDisplayDate(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short' }).format(date);
}

export function relativeTimeAr(iso: string): string {
  const date = parseDisplayDate(iso).getTime();
  if (Number.isNaN(date)) return '';
  const diff = Date.now() - date;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'الآن';
  if (minutes < 60) return `قبل ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `قبل ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'أمس';
  if (days < 30) return `قبل ${days} يوم`;
  return formatDateShort(iso);
}

import type { Recipe } from '@/types';
import { formatAmountWithUnit } from '@/utils/arabic';
import { copyText } from '@/utils/helpers';

export type ShareResult = 'opened' | 'copied' | 'failed';

/** The real deployed origin, never a hardcoded placeholder. */
export function getAppUrl(): string {
  if (typeof window === 'undefined') return '';
  return new URL(import.meta.env.BASE_URL || '/', window.location.origin).href.replace(/\/$/, '') || window.location.origin;
}

export function getRecipeUrl(recipeId: string): string {
  return `${getAppUrl()}/recipes/${encodeURIComponent(recipeId)}`;
}

export function getWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildRecipeShareText(recipe: Recipe): string {
  const intro = 'يا احبابي، شوفوا الوصفة الحلوة هذي من فزعة أخوك 🌸';
  const appUrl = getAppUrl();

  if (recipe.isSample) {
    return [intro, recipe.title, recipe.description, getRecipeUrl(recipe.id)].join('\n\n');
  }

  const ingredients = recipe.ingredients.map((ingredient) => {
    const amount = formatAmountWithUnit(ingredient.amount, ingredient.unit);
    const note = ingredient.note ? ` (${ingredient.note})` : '';
    return `• ${ingredient.name}${amount ? ` — ${amount}` : ''}${note}`;
  });

  const steps = recipe.steps.map((step, index) => `${index + 1}. ${step.text}`);

  return [
    intro,
    recipe.title,
    recipe.description,
    'المقادير:',
    ingredients.join('\n'),
    'الخطوات:',
    steps.join('\n'),
    'هذي وصفة خاصة محفوظة عندي على جوالي، مو رابط عام. تقدرون تجربون فزعة أخوك وتضيفون وصفاتكم:',
    appUrl,
  ].join('\n\n');
}

export function buildWebsiteShareText(): string {
  return [
    'يا أهلا باحبابي، هذا موقع فزعة أخوك، عملته عشان يساعدكم في الطبخ والحلويات. فيه وصفات ومؤقتات وحلول للمطبخ. جربوه وقولوا لي رأيكم بالصدق 🌸',
    getAppUrl(),
  ].join('\n\n');
}

/**
 * Opens WhatsApp with a pre-filled message.
 * If the browser blocks the new window, the message is copied instead so nothing is lost.
 */
export async function shareOnWhatsApp(message: string): Promise<ShareResult> {
  try {
    const opened = window.open(getWhatsAppUrl(message), '_blank');
    if (opened) {
      try {
        opened.opener = null;
      } catch {
        // Cross-origin windows may refuse; the share still opened.
      }
      return 'opened';
    }
  } catch {
    // Fall through to copying.
  }

  try {
    await copyText(message);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export function shareRecipeOnWhatsApp(recipe: Recipe): Promise<ShareResult> {
  return shareOnWhatsApp(buildRecipeShareText(recipe));
}

export function shareWebsiteOnWhatsApp(): Promise<ShareResult> {
  return shareOnWhatsApp(buildWebsiteShareText());
}

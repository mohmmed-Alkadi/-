import { expect, test } from '@playwright/test';

const WIDTHS = [320, 360, 375, 390, 414, 768, 1024, 1440];
const ROUTES = [
  '/',
  '/recipes',
  '/recipes/kabsa-dajaj',
  '/recipes/macarona-bechamel',
  '/shopping',
  '/cookbook',
  '/journal',
  '/planner',
  '/pantry',
  '/calculator',
  '/kitchen-sos',
  '/favorites',
  '/settings',
];

for (const width of WIDTHS) {
  test.describe(`viewport ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('pages do not overflow horizontally', async ({ page }) => {
      for (const route of ROUTES) {
        await page.goto(route, { waitUntil: 'load' });
        // Let live queries and motion settle before measuring.
        await page.waitForTimeout(250);

        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          const vw = window.innerWidth;
          const offenders: string[] = [];
          for (const el of Array.from(document.querySelectorAll('body *'))) {
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden' || style.position === 'fixed') continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) continue;
            if (rect.right <= vw + 1.5 && rect.left >= -1.5) continue;

            let parent = el.parentElement;
            let insideScroller = false;
            while (parent && parent !== document.body) {
              const parentOverflow = getComputedStyle(parent).overflowX;
              if (parentOverflow === 'auto' || parentOverflow === 'scroll' || parentOverflow === 'hidden') {
                insideScroller = true;
                break;
              }
              parent = parent.parentElement;
            }
            if (insideScroller || style.position === 'absolute') continue;
            offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
          }
          return { extra: doc.scrollWidth - vw, offenders: offenders.slice(0, 5) };
        });

        expect(overflow, `horizontal overflow on ${route} at ${width}px`).toEqual({ extra: 0, offenders: [] });
      }
    });

    test('dialogs fit the viewport and focus the main field', async ({ page }) => {
      await page.goto('/shopping', { waitUntil: 'load' });
      await page.getByRole('button', { name: 'قائمة جديدة' }).click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();

      const panel = dialog.locator(':scope > div').first();
      const box = await panel.boundingBox();
      const viewport = page.viewportSize();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width + 1);
      expect(box!.y).toBeGreaterThanOrEqual(0);

      await expect(page.locator('#new-list-name')).toBeFocused();

      // Every visible field must stay inside the viewport.
      const inputBox = await page.locator('#new-list-name').boundingBox();
      expect(inputBox).not.toBeNull();
      expect(inputBox!.x + inputBox!.width).toBeLessThanOrEqual(viewport!.width + 1);

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });
  });
}

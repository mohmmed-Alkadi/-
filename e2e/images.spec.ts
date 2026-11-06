import { expect, test } from '@playwright/test';

/**
 * Keep this list in sync with `public/images` and `SAMPLE_IMAGES` in
 * `src/app/navigation.ts`. The source audit found 25 referenced image files.
 */
const IMAGES = [
  '/images/bread.jpg',
  '/images/breakfast.jpg',
  '/images/brownies.jpg',
  '/images/cheesecake.jpg',
  '/images/chicken.jpg',
  '/images/chocolate-cake.jpg',
  '/images/coffee.jpg',
  '/images/cookies.jpg',
  '/images/cupcake.jpg',
  '/images/curry.jpg',
  '/images/dessert.jpg',
  '/images/fish.jpg',
  '/images/green-salad.jpg',
  '/images/grill.jpg',
  '/images/hummus.jpg',
  '/images/kitchen.jpg',
  '/images/pancakes.jpg',
  '/images/pasta.jpg',
  '/images/pizza.jpg',
  '/images/rice.jpg',
  '/images/salad-bowl.jpg',
  '/images/smoothie.jpg',
  '/images/soup.jpg',
  '/images/tea.jpg',
  '/images/veggies.jpg',
];

test.describe('recipe images', () => {
  test('all referenced image files are served and decode in the browser', async ({ page, request }) => {
    for (const src of IMAGES) {
      const response = await request.get(src);
      expect(response.status(), src).toBe(200);
      expect(response.headers()['content-type'], src).toContain('image/');
    }

    await page.goto('/');
    const decoded = await page.evaluate(
      async (sources) =>
        Promise.all(
          sources.map(
            (src) =>
              new Promise<{ src: string; width: number }>((resolve) => {
                const image = new Image();
                image.onload = () => resolve({ src, width: image.naturalWidth });
                image.onerror = () => resolve({ src, width: 0 });
                image.src = src;
              }),
          ),
        ),
      IMAGES,
    );

    expect(decoded.filter((image) => image.width === 0)).toEqual([]);
  });

  test('recipe pages render their photos instead of the fallback', async ({ page }) => {
    for (const route of ['/recipes/hummus-tahini', '/recipes/baba-ghanoush', '/recipes/arabic-coffee']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(300);

      const broken = await page.evaluate(() =>
        Array.from(document.images)
          .filter((image) => image.complete && image.naturalWidth === 0)
          .map((image) => image.currentSrc || image.src),
      );
      expect(broken, route).toEqual([]);
      await expect(page.locator('[data-image-fallback="true"]'), route).toHaveCount(0);
    }
  });
});

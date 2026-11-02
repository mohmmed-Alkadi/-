import { expect, test } from '@playwright/test';

test.describe('deployment readiness', () => {
  test('deep links survive a direct reload', async ({ page }) => {
    await page.goto('/recipes/macarona-bechamel');
    await expect(page.getByRole('heading', { name: 'مكرونة بالبشاميل', level: 1 })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'مكرونة بالبشاميل', level: 1 })).toBeVisible();
  });

  test('manifest, icons and SPA redirects are served', async ({ page, request }) => {
    await page.goto('/');

    const manifest = await (await request.get('/manifest.webmanifest')).json();
    expect(manifest.name).toContain('فزعة أخوك');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.dir).toBe('rtl');

    for (const icon of manifest.icons as Array<{ src: string }>) {
      expect((await request.get(icon.src)).status(), icon.src).toBe(200);
    }

    const redirects = await (await request.get('/_redirects')).text();
    expect(redirects).toContain('/index.html');
  });

  test('service worker keeps the app usable offline', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect
      .poll(async () => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 15_000 })
      .toBe(true);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('فزعة أخوك');
    await context.setOffline(false);
  });

  test('WhatsApp recipe sharing uses the runtime origin', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __sharedUrl: string | null }).__sharedUrl = null;
      window.open = (url?: string | URL) => {
        (window as unknown as { __sharedUrl: string | null }).__sharedUrl = String(url ?? '');
        return null;
      };
    });

    await page.goto('/recipes/kabsa-dajaj');
    await page.getByRole('button', { name: 'واتساب' }).click();

    const shared = await page.evaluate(
      () => (window as unknown as { __sharedUrl: string | null }).__sharedUrl,
    );
    expect(shared).toBeTruthy();
    expect(shared!).toContain('https://wa.me/?text=');

    const message = decodeURIComponent(shared!.replace('https://wa.me/?text=', ''));
    expect(message).toContain('كبسة الدجاج');
    expect(message).toContain(`${new URL(page.url()).origin}/recipes/kabsa-dajaj`);
  });
});

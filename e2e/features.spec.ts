import { expect, test } from '@playwright/test';

test.describe('live search', () => {
  test('finds recipes instantly with normalized Arabic and clears cleanly', async ({ page }) => {
    await page.goto('/search');

    const input = page.getByLabel('البحث الشامل');
    // No hamza: the stored title is "كبسة الدجاج", the user typed "كبسه".
    await input.fill('كبسه');

    await expect(page.getByText(/نتيجة لـ/)).toBeVisible();
    await expect(page.getByRole('link', { name: /كبسة الدجاج/ })).toBeVisible();

    // The search runs live, without submitting the form or reloading the page.
    await expect(page).toHaveURL(/\/search/);

    await page.getByRole('button', { name: 'مسح البحث' }).click();
    await expect(input).toHaveValue('');
    await expect(page.getByText('وش تقدر تبحث عنه؟')).toBeVisible();

    await input.fill('ززززززززز');
    await expect(page.getByText('ما لقينا نتيجة مطابقة')).toBeVisible();
  });

  test('matches ingredient synonyms and keeps the original recipe title', async ({ page }) => {
    await page.goto('/search');
    await page.getByLabel('البحث الشامل').fill('باستا');
    // "باستا" is a synonym of معكرونة: both pasta recipes must appear with their stored titles.
    await expect(page.getByRole('link', { name: /باستا ألفريدو/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /مكرونة بالبشاميل/ })).toBeVisible();
  });
});

test.describe('ingredient calculator', () => {
  test('converts volume without a density and explains incompatible units', async ({ page }) => {
    await page.goto('/calculator');

    const converter = page.locator('section').filter({ has: page.getByRole('heading', { name: 'المحول' }) });
    await expect(converter.getByText('240 ملليلتر', { exact: true })).toBeVisible();

    await page.selectOption('#calc-to', 'g');
    await expect(converter.getByText(/التحويل بين الحجم والوزن يعتمد على المكوّن/)).toBeVisible();

    await page.locator('#calc-ingredient').fill('مكوّن غامض تماماً');
    await expect(converter.getByText(/ما عندنا كثافة مسجلة لهذا المكوّن/)).toBeVisible();
  });

  test('uses approximate density ranges and distinguishes ground from whole spices', async ({ page }) => {
    await page.goto('/calculator');

    const converter = page.locator('section').filter({ has: page.getByRole('heading', { name: 'المحول' }) });
    await page.locator('#calc-ingredient').fill('دقيق');
    await page.selectOption('#calc-to', 'g');

    await expect(converter.getByText('120 جرام', { exact: true })).toBeVisible();
    await expect(converter.getByText(/النطاق التقديري/)).toBeVisible();
    await expect(converter.getByText(/تحويل تقديري/).first()).toBeVisible();

    await page.locator('#calc-ingredient').fill('فلفل أسود');
    await expect(converter.getByRole('button', { name: 'فلفل أسود مطحون', exact: true })).toBeVisible();
    await expect(converter.getByRole('button', { name: /^فلفل أسود حب/ })).toBeVisible();
    await expect(converter.getByText(/في أكثر من شكل/)).toBeVisible();

    // Whole peppercorns are lighter per cup than ground pepper.
    await converter.getByRole('button', { name: /^فلفل أسود حب/ }).click();
    await expect(page.locator('#calc-ingredient')).toHaveValue('فلفل أسود حب');
  });

  test('finds substitution alternatives with Arabic synonyms', async ({ page }) => {
    await page.goto('/calculator?tab=substitutions');
    const search = page.getByLabel('ابحث عن بديل مكوّن');
    await search.fill('زبده');
    await expect(page.getByText(/زبدة|زبده/).first()).toBeVisible();
  });
});

test.describe('recipe video field', () => {
  test('rejects unsafe links, accepts YouTube, and never autoplays', async ({ page }) => {
    await page.goto('/recipes/new');
    await page.getByLabel(/اسم الوصفة/).fill('وصفة الفيديو');
    await page.getByLabel(/وصف قصير/).fill('اختبار رابط الفيديو.');
    await page.getByLabel('اسم المكوّن 1').fill('أرز');
    await page.getByLabel('نص الخطوة 1').fill('اغسل الأرز.');

    const videoUrl = page.locator('#recipe-video-url');

    await videoUrl.fill('ftp://example.com/clip.mp4');
    await videoUrl.blur();
    await expect(page.getByText('الروابط المسموحة تبدأ بـ https:// فقط.')).toBeVisible();

    await videoUrl.fill('https://youtube.com/watch?v=short');
    await videoUrl.blur();
    await expect(page.getByText(/رابط يوتيوب غير واضح/)).toBeVisible();

    await page.getByRole('button', { name: 'احفظ الوصفة' }).click();
    await expect(page).toHaveURL(/\/recipes\/new/);
    await expect(page.getByText(/رابط يوتيوب غير واضح/)).toBeVisible();

    await videoUrl.fill('https://youtu.be/dQw4w9WgXcQ');
    await videoUrl.blur();
    await expect(page.getByRole('button', { name: 'شغّل فيديو وصفة الفيديو' })).toBeVisible();
    // No iframe exists until the user explicitly presses play.
    expect(await page.locator('iframe').count()).toBe(0);

    await page.getByRole('button', { name: 'شغّل فيديو وصفة الفيديو' }).click();
    await expect(page.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
    await expect(page.locator('iframe')).not.toHaveAttribute('src', /autoplay=1/);
  });
});

test.describe('mobile 375px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('live search results and the calculator stay touch-friendly', async ({ page }) => {
    await page.goto('/search');
    await page.getByLabel('البحث الشامل').fill('كبسه');
    const result = page.getByRole('link', { name: /كبسة الدجاج/ });
    await expect(result).toBeVisible();

    const box = await result.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);

    await page.goto('/calculator');
    await expect(page.locator('#calc-amount')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

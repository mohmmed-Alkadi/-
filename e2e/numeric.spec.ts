import { expect, test } from '@playwright/test';

test.describe('numeric inputs', () => {
  test('quantity fields allow clearing, mid-string editing, Arabic digits and decimals', async ({ page }) => {
    await page.goto('/recipes/new');

    const prep = page.locator('#prep');
    await prep.click();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Backspace');
    await expect(prep).toHaveValue('');

    await page.keyboard.type('٢٠');
    await expect(prep).toHaveValue('٢٠');
    await expect(prep).toBeFocused();

    await page.keyboard.press('Control+a');
    await page.keyboard.type('125');
    await expect(prep).toHaveValue('125');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.type('0');
    await expect(prep).toHaveValue('1205');
    await expect(prep).toBeFocused();

    const amount = page.getByLabel('كمية المكوّن 1');
    await amount.click();
    await page.keyboard.type('١٫٥');
    await expect(amount).toHaveValue('١٫٥');
    await expect(amount).toBeFocused();
  });

  test('saves Arabic-digit quantities and reopens them without losing focus or data', async ({ page }) => {
    await page.goto('/recipes/new');

    await page.getByLabel(/اسم الوصفة/).fill('وصفة أرقام عربية');
    await page.getByLabel(/وصف قصير/).fill('اختبار إدخال المقادير بالأرقام العربية.');

    const prep = page.locator('#prep');
    await prep.fill('٢٠');
    const cook = page.locator('#cook');
    await cook.fill('٣٥');
    const servings = page.locator('#servings');
    await servings.fill('٦');

    await page.getByLabel('اسم المكوّن 1').fill('أرز');
    const amount = page.getByLabel('كمية المكوّن 1');
    await amount.fill('١٫٥');
    await expect(amount).toHaveValue('١٫٥');

    await page.getByLabel('نص الخطوة 1').fill('اغسل الأرز ثم اطبخه على نار هادئة.');
    await page.getByRole('button', { name: 'احفظ الوصفة' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'وصفة أرقام عربية' })).toBeVisible();

    await page.goto(page.url());
    await expect(page.getByRole('heading', { level: 1, name: 'وصفة أرقام عربية' })).toBeVisible();

    await page.getByRole('button', { name: 'تعديل الوصفة' }).click();
    await expect(page.locator('#prep')).toHaveValue('20');
    await expect(page.locator('#cook')).toHaveValue('35');
    await expect(page.locator('#servings')).toHaveValue('6');
    await expect(page.getByLabel('كمية المكوّن 1')).toHaveValue('1.5');
  });
});

import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RecipeFormPage } from './RecipeFormPage';
import { clearAllData, db } from '@/database/db';

async function typeWithFocusCheck(user: ReturnType<typeof userEvent.setup>, input: HTMLElement, text: string) {
  for (const character of text) {
    await user.type(input, character);
    expect(input).toHaveFocus();
  }
}

function renderNewRecipe() {
  return render(
    <MemoryRouter initialEntries={['/recipes/new']}>
      <Routes>
        <Route path="/recipes/new" element={<RecipeFormPage />} />
        <Route path="/recipes/:id" element={<div data-testid="recipe-saved" />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillRequiredBasics(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/اسم الوصفة/), 'كبسة العائلة');
  await user.type(screen.getByLabelText(/وصف قصير/), 'أرز دافئ بطعم البهارات.');
  await user.type(screen.getByLabelText('اسم المكوّن 1'), 'أرز');
  await user.type(screen.getByLabelText('نص الخطوة 1'), 'اغسل الأرز وانقعه.');
}

describe('recipe form quantities', () => {
  beforeEach(async () => {
    await clearAllData();
  });

  it('keeps focus while typing a long Arabic title and description', async () => {
    // delay: null keeps userEvent's per-character key events but skips its
    // artificial wait, which otherwise pushes this long Arabic text past the
    // default 5s test timeout in jsdom.
    const user = userEvent.setup({ delay: null });
    renderNewRecipe();

    const title = screen.getByLabelText(/اسم الوصفة/);
    await user.click(title);
    await typeWithFocusCheck(user, title, 'كبسة دجاج على طريقة أمي في العزائم');
    expect(title).toHaveFocus();

    const description = screen.getByLabelText(/وصف قصير/);
    await user.click(description);
    await typeWithFocusCheck(user, description, 'طبق دافئ فيه أرز وبهارات ودجاج طري، يناسب العزائم واللمة.');
    expect(description).toHaveFocus();
  });

  it('allows clearing and retyping numeric fields, including Arabic digits and decimals', async () => {
    const user = userEvent.setup();
    renderNewRecipe();

    await fillRequiredBasics(user);

    const amount = screen.getByLabelText('كمية المكوّن 1');
    await user.clear(amount);
    expect(amount).toHaveValue('');
    await user.type(amount, '٢٫٥');
    expect(amount).toHaveValue('٢٫٥');
    expect(amount).toHaveFocus();

    const prep = screen.getByLabelText('وقت التحضير (دقيقة)');
    await user.clear(prep);
    await user.type(prep, '١٠');
    expect(prep).toHaveValue('١٠');

    const cook = screen.getByLabelText('وقت الطبخ (دقيقة)');
    await user.clear(cook);
    await user.type(cook, '20');
    expect(cook).toHaveValue('20');

    const servings = screen.getByLabelText('عدد الأفراد');
    await user.clear(servings);
    await user.type(servings, '٦');
    expect(servings).toHaveValue('٦');

    const timer = screen.getByLabelText('مؤقت الخطوة 1');
    await user.type(timer, '١٢');
    expect(timer).toHaveValue('١٢');

    await user.click(screen.getByRole('button', { name: 'احفظ الوصفة' }));

    await waitFor(async () => {
      const recipes = await db.recipes.toArray();
      expect(recipes).toHaveLength(1);
      expect(recipes[0].title).toBe('كبسة العائلة');
      expect(recipes[0].prepMinutes).toBe(10);
      expect(recipes[0].cookMinutes).toBe(20);
      expect(recipes[0].servings).toBe(6);
      expect(recipes[0].ingredients[0].amount).toBe(2.5);
      expect(recipes[0].steps[0].timerMinutes).toBe(12);
    });
  });

  it('blocks saving an invalid ingredient amount with a clear error', async () => {
    const user = userEvent.setup();
    renderNewRecipe();

    await fillRequiredBasics(user);

    const amount = screen.getByLabelText('كمية المكوّن 1');
    await user.clear(amount);
    await user.type(amount, '1.2.3');

    await user.click(screen.getByRole('button', { name: 'احفظ الوصفة' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/الكمية غير صحيحة/);
    expect(amount).toHaveValue('1.2.3');

    const recipes = await db.recipes.toArray();
    expect(recipes).toHaveLength(0);
  });
});

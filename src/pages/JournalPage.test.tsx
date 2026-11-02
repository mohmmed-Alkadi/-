import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { JournalPage } from './JournalPage';
import { clearAllData, db } from '@/database/db';

async function typeWithFocusCheck(
  user: ReturnType<typeof userEvent.setup>,
  input: HTMLElement,
  text: string,
) {
  for (const character of text) {
    await user.type(input, character);
    expect(input).toHaveFocus();
  }
}

describe('journal entry dialog', () => {
  beforeEach(async () => {
    await clearAllData();
  });

  it('keeps the title and notes fields focused while typing', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <JournalPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'سجّل تجربة' }));

    const title = screen.getByLabelText(/اسم الطبق/);
    await waitFor(() => expect(title).toHaveFocus());

    const recipeTitle = 'كبسة الدجاج';
    await typeWithFocusCheck(user, title, recipeTitle);
    expect(title).toHaveFocus();

    await user.click(screen.getByRole('button', { name: '5 نجوم' }));

    const notes = screen.getByLabelText('ملاحظات عامة');
    await user.click(notes);
    await typeWithFocusCheck(user, notes, 'الطعم ممتاز والأرز احتاج ماء أكثر.');
    expect(notes).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'احفظ التجربة' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () => {
      const entries = await db.journal.toArray();
      expect(entries).toHaveLength(1);
      expect(entries[0].recipeTitle).toBe(recipeTitle);
      expect(entries[0].rating).toBe(5);
      expect(entries[0].notes).toBe('الطعم ممتاز والأرز احتاج ماء أكثر.');
    });
    expect(await screen.findByRole('heading', { name: recipeTitle })).toBeInTheDocument();
  });
});

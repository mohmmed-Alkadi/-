import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CookbookPage } from './CookbookPage';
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

describe('cookbook collection dialog', () => {
  beforeEach(async () => {
    await clearAllData();
  });

  it('creates a collection without losing focus while typing its title', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/cookbook']}>
        <CookbookPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'فصل جديد' }));

    const title = screen.getByLabelText(/اسم الفصل/);
    await waitFor(() => expect(title).toHaveFocus());

    const collectionTitle = 'أكلات أمي';
    await typeWithFocusCheck(user, title, collectionTitle);
    expect(title).toHaveFocus();

    const description = screen.getByLabelText('وصف الفصل');
    await user.type(description, 'وصفات أمي اللي ما تننسى.');
    expect(description).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'أنشئ الفصل' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () => {
      const collections = await db.collections.toArray();
      expect(collections).toHaveLength(1);
      expect(collections[0].title).toBe(collectionTitle);
      expect(collections[0].description).toBe('وصفات أمي اللي ما تننسى.');
    });
    expect(await screen.findByRole('heading', { name: collectionTitle })).toBeInTheDocument();
  });
});

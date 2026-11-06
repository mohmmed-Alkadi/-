import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ShoppingPage } from './ShoppingPage';
import { clearAllData, db } from '@/database/db';
import { createShoppingList } from '@/services/repository';
import { useUiStore } from '@/store/uiStore';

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

function renderPage() {
  return render(
    <MemoryRouter>
      <ShoppingPage />
    </MemoryRouter>,
  );
}

describe('shopping list dialogs', () => {
  beforeEach(async () => {
    await clearAllData();
    useUiStore.setState({ activeShoppingListId: null });
  });

  it('keeps the create-list input focused for every Arabic character', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'قائمة جديدة' }));

    const input = screen.getByLabelText('اسم القائمة');
    await waitFor(() => expect(input).toHaveFocus());
    await user.clear(input);

    const listName = 'قائمة العزيمة';
    await typeWithFocusCheck(user, input, listName);
    expect(input).toHaveValue(listName);
    expect(input).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'أنشئ القائمة' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () => {
      const lists = await db.shoppingLists.toArray();
      expect(lists).toHaveLength(1);
      expect(lists[0].name).toBe(listName);
    });
    expect(await screen.findByRole('heading', { name: listName })).toBeInTheDocument();
  });

  it('renames an existing list without losing focus while typing', async () => {
    await createShoppingList('قائمة السوق');
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('heading', { name: 'قائمة السوق' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'تعديل الاسم' }));

    const input = screen.getByLabelText('اسم القائمة');
    await waitFor(() => expect(input).toHaveFocus());
    await user.clear(input);

    const nextName = 'سوق نهاية الأسبوع';
    await typeWithFocusCheck(user, input, nextName);
    expect(input).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'احفظ الاسم' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () => {
      const lists = await db.shoppingLists.toArray();
      expect(lists[0].name).toBe(nextName);
    });
    expect(await screen.findByRole('heading', { name: nextName })).toBeInTheDocument();
  });

  it('adds a shopping item while the name field keeps focus', async () => {
    await createShoppingList('قائمة السوق');
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('heading', { name: 'قائمة السوق' })).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'أضف مكوّن' })[0]);

    const nameInput = screen.getByLabelText(/اسم المكوّن/);
    await waitFor(() => expect(nameInput).toHaveFocus());

    await typeWithFocusCheck(user, nameInput, 'طماطم');
    expect(nameInput).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'أضف للقائمة' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () => {
      const lists = await db.shoppingLists.toArray();
      expect(lists[0].items).toHaveLength(1);
      expect(lists[0].items[0].name).toBe('طماطم');
    });
    expect(await screen.findByRole('button', { name: 'تعديل طماطم' })).toBeInTheDocument();
  });

  it('edits an existing shopping item without interrupting typing', async () => {
    await createShoppingList('قائمة السوق', [
      {
        id: 'item-1',
        name: 'طماطم',
        amount: 2,
        unit: 'حبة',
        category: 'produce',
        checked: false,
      },
    ]);
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('heading', { name: 'قائمة السوق' })).toBeInTheDocument();

    const itemButton = await screen.findByRole('button', { name: 'تعديل طماطم' });
    await user.click(itemButton);

    const nameInput = screen.getByLabelText(/اسم المكوّن/);
    await waitFor(() => expect(nameInput).toHaveFocus());
    await user.clear(nameInput);

    await typeWithFocusCheck(user, nameInput, 'بصل');
    expect(nameInput).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'احفظ التعديل' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () => {
      const lists = await db.shoppingLists.toArray();
      expect(lists[0].items[0].name).toBe('بصل');
    });
  });

  it('accepts Arabic digits, clears the amount, and keeps decimals', async () => {
    await createShoppingList('قائمة السوق', [
      {
        id: 'item-1',
        name: 'طماطم',
        amount: 2,
        unit: 'حبة',
        category: 'produce',
        checked: false,
      },
    ]);
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('heading', { name: 'قائمة السوق' })).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'تعديل طماطم' }));

    const amount = screen.getByLabelText('الكمية');
    expect(amount).toHaveValue('2');

    await user.clear(amount);
    expect(amount).toHaveValue('');
    expect(amount).toHaveFocus();

    await user.type(amount, '٢٫٥');
    expect(amount).toHaveValue('٢٫٥');
    expect(amount).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'احفظ التعديل' }));

    await waitFor(async () => {
      const lists = await db.shoppingLists.toArray();
      expect(lists[0].items[0].amount).toBe(2.5);
    });
  });

  it('rejects an invalid amount on save without losing the typed value', async () => {
    await createShoppingList('قائمة السوق');
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('heading', { name: 'قائمة السوق' })).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'أضف مكوّن' })[0]);

    const nameInput = screen.getByLabelText(/اسم المكوّن/);
    await user.type(nameInput, 'طماطم');
    const amount = screen.getByLabelText('الكمية');
    await user.type(amount, '1.2.3');

    await user.click(screen.getByRole('button', { name: 'أضف للقائمة' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/الكمية غير صحيحة/);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(amount).toHaveValue('1.2.3');
    await waitFor(async () => {
      const lists = await db.shoppingLists.toArray();
      expect(lists[0].items).toHaveLength(0);
    });
  });
});

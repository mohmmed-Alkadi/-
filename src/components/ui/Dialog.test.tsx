import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dialog } from './Dialog';
import { TextInput } from './Form';

/**
 * The dialog gets an inline onClose callback on purpose. Before the fix, every
 * keystroke re-created that callback, re-ran the focus effect, and restored
 * focus to the trigger while the user was still typing.
 */
function DialogHarness() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        افتح النافذة
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="قائمة تسوق جديدة">
        <label htmlFor="dialog-name">اسم القائمة</label>
        <TextInput id="dialog-name" value={value} onChange={(event) => setValue(event.target.value)} />
      </Dialog>
    </div>
  );
}

function NestedDialogHarness() {
  const [outerOpen, setOuterOpen] = useState(false);
  const [innerOpen, setInnerOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setOuterOpen(true)}>
        افتح الخارجية
      </button>
      <Dialog open={outerOpen} onClose={() => setOuterOpen(false)} title="النافذة الخارجية">
        <button type="button" onClick={() => setInnerOpen(true)}>
          افتح الداخلية
        </button>
      </Dialog>
      <Dialog open={innerOpen} onClose={() => setInnerOpen(false)} title="النافذة الداخلية">
        <label htmlFor="inner-name">اسم داخلي</label>
        <TextInput id="inner-name" />
      </Dialog>
    </div>
  );
}

describe('Dialog focus lifecycle', () => {
  it('keeps a controlled input focused while its parent re-renders on every keystroke', async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);

    await user.click(screen.getByRole('button', { name: 'افتح النافذة' }));

    const input = await screen.findByLabelText('اسم القائمة');
    await waitFor(() => expect(input).toHaveFocus());

    const text = 'سوق الأسبوع';
    await user.type(input, text);

    expect(input).toHaveValue(text);
    expect(input).toHaveFocus();
  });

  it('restores focus to the trigger only after the dialog closes', async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);

    const trigger = screen.getByRole('button', { name: 'افتح النافذة' });
    await user.click(trigger);

    const input = await screen.findByLabelText('اسم القائمة');
    await waitFor(() => expect(input).toHaveFocus());

    await user.type(input, 'قائمة العزيمة');
    expect(input).toHaveFocus();

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('lets only the topmost nested dialog handle Escape', async () => {
    const user = userEvent.setup();
    render(<NestedDialogHarness />);

    const trigger = screen.getByRole('button', { name: 'افتح الخارجية' });
    await user.click(trigger);
    expect(await screen.findByRole('dialog', { name: 'النافذة الخارجية' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'افتح الداخلية' }));
    expect(await screen.findByRole('dialog', { name: 'النافذة الداخلية' })).toBeInTheDocument();

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'النافذة الداخلية' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('dialog', { name: 'النافذة الخارجية' })).toBeInTheDocument();

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'النافذة الخارجية' })).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});

import { useState } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DictationButton } from '@/components/voice/DictationButton';

class MockRecognition {
  static instances: MockRecognition[] = [];
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  onstart: (() => void) | null = null;
  start = vi.fn(() => this.onstart?.());
  stop = vi.fn(() => this.onend?.());
  abort = vi.fn(() => this.onend?.());

  constructor() {
    MockRecognition.instances.push(this);
  }

  emit(text: string, final: boolean, index = 0) {
    const results = Object.assign([], { length: index + 1 }) as unknown as Record<
      number,
      { 0: { transcript: string; confidence: number }; isFinal: boolean; length: number }
    >;
    results[index] = { 0: { transcript: text, confidence: 0.9 }, isFinal: final, length: 1 };
    this.onresult?.({ resultIndex: index, results });
  }
}

function Harness({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <div>
      <textarea aria-label="النص" value={value} onChange={(event) => setValue(event.target.value)} />
      <DictationButton value={value} onChange={setValue} />
      <output aria-label="القيمة الحالية">{value}</output>
    </div>
  );
}

beforeEach(() => {
  MockRecognition.instances = [];
});

afterEach(() => {
  delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
  delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
  vi.restoreAllMocks();
});

describe('DictationButton', () => {
  it('does not show a red error before the user tries dictation', () => {
    render(<Harness />);
    expect(screen.getByRole('button', { name: 'إملاء صوتي' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText(/غير مدعوم/)).toBeInTheDocument();
  });

  it('explains unsupported browsers on demand without touching the text', async () => {
    const user = userEvent.setup();
    render(<Harness initial="نص موجود" />);

    await user.click(screen.getByRole('button', { name: 'إملاء صوتي' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/غير مدعوم/);
    expect(screen.getByLabelText('القيمة الحالية')).toHaveTextContent('نص موجود');
  });

  it('inserts final text once, keeps existing text and never inserts interim text', async () => {
    (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = MockRecognition;
    const user = userEvent.setup();
    render(<Harness initial="أرز" />);

    await user.click(screen.getByRole('button', { name: 'إملاء صوتي' }));
    const recognition = MockRecognition.instances[0];
    expect(recognition).toBeDefined();

    act(() => {
      recognition.emit('بسمتي', false);
    });
    // Interim text is only a preview; it must not reach the field.
    expect(screen.getByLabelText('القيمة الحالية')).toHaveTextContent(/^أرز$/);
    expect(screen.getByText(/سمعت:/)).toBeInTheDocument();

    act(() => {
      recognition.emit('بسمتي', true);
    });
    expect(screen.getByLabelText('القيمة الحالية')).toHaveTextContent('أرز بسمتي');

    // A browser replaying the same final result must not duplicate the word.
    act(() => {
      recognition.emit('بسمتي', true);
    });
    expect(screen.getByLabelText('القيمة الحالية')).toHaveTextContent(/^أرز بسمتي$/);

    await user.click(screen.getByRole('button', { name: 'إيقاف الإملاء الصوتي' }));
    await waitFor(() => expect(recognition.stop).toHaveBeenCalled());
  });

  it('appends each subsequent final chunk with a single space', async () => {
    (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = MockRecognition;
    const user = userEvent.setup();
    render(<Harness initial="نضع الدجاج" />);

    await user.click(screen.getByRole('button', { name: 'إملاء صوتي' }));
    const recognition = MockRecognition.instances[0];

    act(() => {
      recognition.emit('في القدر', true, 0);
    });
    act(() => {
      recognition.emit('ونتركه ينضج', true, 1);
    });

    expect(screen.getByLabelText('القيمة الحالية')).toHaveTextContent(
      /^نضع الدجاج في القدر ونتركه ينضج$/,
    );
  });
});

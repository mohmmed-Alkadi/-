import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  splitSpeechText,
  useSpeechRecognition,
  useSpeechSynthesis,
} from '@/features/voice-assistant/useSpeech';

interface EmittedResult {
  text: string;
  final: boolean;
}

class MockRecognition {
  static instances: MockRecognition[] = [];
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: { error: string; message?: string }) => void) | null = null;
  onend: (() => void) | null = null;
  onstart: (() => void) | null = null;
  start = vi.fn(() => {
    this.onstart?.();
  });
  stop = vi.fn(() => {
    this.onend?.();
  });
  abort = vi.fn(() => {
    this.onend?.();
  });

  constructor() {
    MockRecognition.instances.push(this);
  }

  emit(results: EmittedResult[], resultIndex = 0) {
    const list = Object.assign([], { length: results.length }) as unknown as {
      length: number;
      [index: number]: { 0: { transcript: string; confidence: number }; isFinal: boolean; length: number };
    };
    results.forEach((result, index) => {
      list[index] = {
        0: { transcript: result.text, confidence: 0.9 },
        isFinal: result.final,
        length: 1,
      };
    });
    this.onresult?.({ resultIndex, results: list });
  }

  fail(error: string) {
    this.onerror?.({ error });
  }
}

function enableRecognition() {
  (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = MockRecognition;
}

function disableRecognition() {
  delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
  delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
}

function stubPermissions(state: PermissionState = 'prompt') {
  const status = {
    state,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  Object.defineProperty(navigator, 'permissions', {
    configurable: true,
    value: { query: vi.fn(async () => status) },
  });
}

afterEach(() => {
  disableRecognition();
  delete (navigator as unknown as { permissions?: unknown }).permissions;
  MockRecognition.instances = [];
  vi.restoreAllMocks();
});

describe('useSpeechRecognition', () => {
  it('reports unsupported browsers clearly', () => {
    const { result } = renderHook(() => useSpeechRecognition());
    expect(result.current.supported).toBe(false);
    expect(result.current.permission).toBe('unsupported');
    // No red error before the user asks for dictation.
    expect(result.current.error).toBeNull();

    let started = true;
    act(() => {
      started = result.current.start();
    });
    expect(started).toBe(false);
    expect(result.current.error).toContain('غير مدعوم');
  });

  it('emits each final chunk once and never publishes interim text as final', () => {
    enableRecognition();
    const onFinal = vi.fn();
    const onInterim = vi.fn();
    const { result } = renderHook(() => useSpeechRecognition({ onFinal, onInterim }));

    act(() => {
      result.current.start();
    });
    expect(result.current.listening).toBe(true);
    const recognition = MockRecognition.instances[0];

    act(() => {
      recognition.emit([{ text: 'الخطوة', final: false }]);
    });
    expect(onInterim).toHaveBeenLastCalledWith('الخطوة');
    expect(onFinal).not.toHaveBeenCalled();

    act(() => {
      recognition.emit([{ text: 'الخطوة التالية', final: true }]);
    });
    expect(onFinal).toHaveBeenCalledTimes(1);
    expect(onFinal).toHaveBeenCalledWith('الخطوة التالية');

    // Some browsers replay older results; the hook must ignore duplicates.
    act(() => {
      recognition.emit([{ text: 'الخطوة التالية', final: true }]);
    });
    expect(onFinal).toHaveBeenCalledTimes(1);
  });

  it('keeps a single global recognition session', () => {
    enableRecognition();
    const first = renderHook(() => useSpeechRecognition());
    const second = renderHook(() => useSpeechRecognition());

    act(() => {
      first.result.current.start();
    });
    expect(first.result.current.listening).toBe(true);

    act(() => {
      second.result.current.start();
    });

    expect(MockRecognition.instances[0].abort).toHaveBeenCalled();
    expect(first.result.current.listening).toBe(false);
    expect(second.result.current.listening).toBe(true);
  });

  it('reads the microphone permission state when the browser exposes it', async () => {
    enableRecognition();
    stubPermissions('denied');
    const { result } = renderHook(() => useSpeechRecognition());
    await waitFor(() => expect(result.current.permission).toBe('denied'));
  });

  it('maps permission errors to an honest Arabic message', () => {
    enableRecognition();
    const { result } = renderHook(() => useSpeechRecognition());
    act(() => {
      result.current.start();
    });

    act(() => {
      MockRecognition.instances[0].fail('not-allowed');
    });

    expect(result.current.listening).toBe(false);
    expect(result.current.permission).toBe('denied');
    expect(result.current.error).toContain('الميكروفون مرفوض');
  });

  it('aborts the microphone when unmounted or when the page is hidden', () => {
    enableRecognition();
    const { result, unmount } = renderHook(() => useSpeechRecognition());
    act(() => {
      result.current.start();
    });
    const recognition = MockRecognition.instances[0];

    const original = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState');
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(recognition.abort).toHaveBeenCalled();

    if (original) Object.defineProperty(document, 'visibilityState', original);
    else delete (document as unknown as { visibilityState?: string }).visibilityState;

    unmount();
    expect(recognition.abort.mock.calls.length).toBeGreaterThanOrEqual(1);
  });
});

class MockUtterance {
  static instances: MockUtterance[] = [];
  text: string;
  lang = '';
  rate = 1;
  pitch = 1;
  voice: SpeechSynthesisVoice | null = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;

  constructor(text: string) {
    this.text = text;
    MockUtterance.instances.push(this);
  }
}

function stubSpeechSynthesis() {
  const voices = [
    { name: 'Arabic voice', lang: 'ar-SA' },
    { name: 'English voice', lang: 'en-US' },
  ] as SpeechSynthesisVoice[];
  const synth = {
    speak: vi.fn(),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    getVoices: vi.fn(() => voices),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
  vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
  return { synth, voices };
}

afterEach(() => {
  delete (window as unknown as { speechSynthesis?: unknown }).speechSynthesis;
  vi.unstubAllGlobals();
  MockUtterance.instances = [];
});

describe('splitSpeechText', () => {
  it('splits long text into speakable chunks without losing words', () => {
    const chunks = splitSpeechText(
      'نضع الدجاج في القدر. نضيف البهارات والماء ثم نتركه على نار هادئة حتى ينضج تماماً ونغطيه.',
      40,
    );
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join(' ')).toContain('الدجاج');
    expect(chunks.every((chunk) => chunk.length <= 40)).toBe(true);
  });

  it('returns no chunks for blank text', () => {
    expect(splitSpeechText('   ')).toEqual([]);
  });
});

describe('useSpeechSynthesis', () => {
  it('speaks the next chunk after the previous one ends and reports status', () => {
    const { synth } = stubSpeechSynthesis();
    const text = `${'كلمة '.repeat(20)}. ${'جملة '.repeat(20)}.`;
    const { result } = renderHook(() => useSpeechSynthesis());

    act(() => {
      result.current.speak(text);
    });
    expect(result.current.status).toBe('speaking');
    expect(synth.speak).toHaveBeenCalled();
    expect(MockUtterance.instances.length).toBe(1);

    act(() => {
      MockUtterance.instances[0].onstart?.();
    });
    expect(result.current.speaking).toBe(true);

    act(() => {
      MockUtterance.instances[0].onend?.();
    });
    expect(MockUtterance.instances.length).toBeGreaterThan(1);

    act(() => {
      result.current.stop();
    });
    expect(synth.cancel).toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
    expect(result.current.speaking).toBe(false);
  });

  it('pauses, resumes and clamps the speech rate', () => {
    const { synth } = stubSpeechSynthesis();
    const { result } = renderHook(() => useSpeechSynthesis());

    act(() => {
      result.current.speak('نص للقراءة');
    });
    act(() => {
      result.current.pause();
    });
    expect(synth.pause).toHaveBeenCalled();
    expect(result.current.status).toBe('paused');

    act(() => {
      result.current.resume();
    });
    expect(synth.resume).toHaveBeenCalled();
    expect(result.current.status).toBe('speaking');

    act(() => {
      result.current.setRate(9);
    });
    expect(result.current.rate).toBe(1.5);
    act(() => {
      result.current.setRate(0.1);
    });
    expect(result.current.rate).toBe(0.5);
  });

  it('loads available voices and picks an Arabic voice by default', () => {
    const { voices } = stubSpeechSynthesis();
    const { result } = renderHook(() => useSpeechSynthesis());
    expect(result.current.supported).toBe(true);
    expect(result.current.voices).toHaveLength(voices.length);
    expect(result.current.voiceName).toBe('Arabic voice');
  });

  it('cancels queued speech when unmounted and never schedules the next chunk', () => {
    const { synth } = stubSpeechSynthesis();
    const text = `${'كلمة '.repeat(20)}. ${'جملة '.repeat(20)}.`;
    const { result, unmount } = renderHook(() => useSpeechSynthesis());
    act(() => {
      result.current.speak(text);
    });
    const first = MockUtterance.instances[0];
    expect(first).toBeDefined();

    unmount();
    expect(synth.cancel).toHaveBeenCalled();

    // Chrome may fire `onend` for the cancelled utterance after unmount; the
    // stale session guard must not enqueue the rest of the queue.
    act(() => {
      first.onend?.();
    });
    expect(MockUtterance.instances).toHaveLength(1);
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });

  it('reports unsupported browsers instead of pretending', () => {
    const { result } = renderHook(() => useSpeechSynthesis());
    expect(result.current.supported).toBe(false);
    expect(result.current.speak('نص')).toBe(false);
  });
});

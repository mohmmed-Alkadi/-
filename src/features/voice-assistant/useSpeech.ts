import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSettingsStore } from '@/store/settingsStore';

/* ------------------------------------------------------------------ */
/* Shared types and helpers                                           */
/* ------------------------------------------------------------------ */

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  length: number;
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export const SPEECH_LANGUAGES = [
  { value: 'ar-SA', label: 'العربية (السعودية)' },
  { value: 'ar-EG', label: 'العربية (مصر)' },
  { value: 'ar-AE', label: 'العربية (الإمارات)' },
  { value: 'ar-JO', label: 'العربية (الأردن)' },
  { value: 'ar-KW', label: 'العربية (الكويت)' },
  { value: 'ar-MA', label: 'العربية (المغرب)' },
  { value: 'en-US', label: 'English (US)' },
] as const;

export type SpeechPermission = 'unknown' | 'prompt' | 'granted' | 'denied' | 'unsupported';

const UNSUPPORTED_MESSAGE =
  'التعرف على الصوت غير مدعوم في هذا المتصفح. استخدم أزرار التحكم أو اكتب يدوياً.';

function mapSpeechError(code: string): string | null {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'الميكروفون مرفوض. افتح إعدادات الموقع في المتصفح واسمح باستخدام الميكروفون ثم أعد المحاولة.';
    case 'audio-capture':
      return 'ما لقيت ميكروفون متاح. تأكد أنه موصول وما يستخدمه تطبيق ثاني.';
    case 'network':
      return 'التعرف على الصوت يحتاج اتصالاً بالإنترنت في أغلب المتصفحات. تحقق من الاتصال وحاول مرة أخرى.';
    case 'language-not-supported':
      return 'اللغة المختارة غير مدعومة للتعرف على الصوت في هذا المتصفح. جرّب العربية (السعودية).';
    case 'no-speech':
      return 'ما سمعت صوتاً واضحاً. قرّب الجهاز وتكلم مرة ثانية.';
    case 'aborted':
      return null;
    default:
      return 'ما قدرت أسمعك. جرّب مرة ثانية أو استخدم الأزرار.';
  }
}

/** There must never be two recognition sessions at the same time. */
let activeRecognitionSession: { owner: symbol; abort: () => void } | null = null;

export interface SpeechRecognitionOptions {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  /** Receives each new *final* chunk exactly once. */
  onFinal?: (text: string) => void;
  /** Receives the current non-final preview (not persisted). */
  onInterim?: (text: string) => void;
}

/**
 * Arabic-friendly speech recognition with a single global session.
 *
 * Lifecycle rules:
 *  - `start` never creates a second session; a session from another component
 *    is aborted first.
 *  - final chunks are emitted once each, interim text is never emitted as final.
 *  - `stop` lets the browser finish the last phrase, `abort` discards it.
 *  - page hide / unmount always aborts the microphone.
 */
export function useSpeechRecognition(
  input?: SpeechRecognitionOptions | ((text: string) => void),
) {
  const options: SpeechRecognitionOptions =
    typeof input === 'function' ? { onFinal: input } : (input ?? {});
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const preferredLanguage = useSettingsStore((state) => state.speechLanguage);
  const lang = options.lang ?? preferredLanguage ?? 'ar-SA';
  const langRef = useRef(lang);
  langRef.current = lang;

  const supported = useMemo(() => Boolean(getRecognitionConstructor()), []);
  const ownerRef = useRef<symbol>(Symbol('speech-recognition'));
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const listeningRef = useRef(false);
  const startingRef = useRef(false);
  const manualStopRef = useRef(false);
  const lastFinalIndexRef = useRef(-1);
  const generationRef = useRef(0);
  const abortRef = useRef<() => void>(() => undefined);

  const [listening, setListening] = useState(false);
  const [starting, setStarting] = useState(false);
  const [interim, setInterim] = useState('');
  // Unsupported browsers are reported through `supported`/`permission`; the
  // error stays empty until the user actually tries to start dictation, so we
  // never render a red alert on every field just because the API is missing.
  const [error, setError] = useState<string | null>(null);
  const [permission, setPermission] = useState<SpeechPermission>(
    supported ? 'unknown' : 'unsupported',
  );

  const reset = useCallback(() => {
    setError(null);
    setInterim('');
  }, []);

  const finishSession = useCallback(() => {
    listeningRef.current = false;
    startingRef.current = false;
    setListening(false);
    setStarting(false);
    setInterim('');
    recognitionRef.current = null;
    if (activeRecognitionSession?.owner === ownerRef.current) {
      activeRecognitionSession = null;
    }
  }, []);

  const abort = useCallback(() => {
    manualStopRef.current = true;
    // Invalidate every handler from the previous recognition instance.
    generationRef.current += 1;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    listeningRef.current = false;
    startingRef.current = false;
    setListening(false);
    setStarting(false);
    setInterim('');
    if (activeRecognitionSession?.owner === ownerRef.current) {
      activeRecognitionSession = null;
    }
    try {
      recognition?.abort();
    } catch {
      // Already stopped.
    }
  }, []);
  abortRef.current = abort;

  const stop = useCallback(() => {
    manualStopRef.current = true;
    const recognition = recognitionRef.current;
    listeningRef.current = false;
    setListening(false);
    setStarting(false);
    setInterim('');
    if (!recognition) return;
    try {
      // `stop` lets the browser deliver the last final result before onend.
      recognition.stop();
    } catch {
      try {
        recognition.abort();
      } catch {
        // Already stopped.
      }
    }
  }, []);

  const start = useCallback(() => {
    if (!supported) {
      setError(UNSUPPORTED_MESSAGE);
      setPermission('unsupported');
      return false;
    }
    if (listeningRef.current || startingRef.current) return true;

    const Constructor = getRecognitionConstructor();
    if (!Constructor) {
      setError(UNSUPPORTED_MESSAGE);
      setPermission('unsupported');
      return false;
    }

    // Only one recognition session may run in the whole app.
    if (activeRecognitionSession && activeRecognitionSession.owner !== ownerRef.current) {
      activeRecognitionSession.abort();
    }

    manualStopRef.current = false;
    lastFinalIndexRef.current = -1;
    startingRef.current = true;
    setStarting(true);
    setError(null);
    setInterim('');

    const generation = generationRef.current + 1;
    generationRef.current = generation;

    const recognition = new Constructor();
    recognition.lang = langRef.current || 'ar-SA';
    recognition.continuous = optionsRef.current.continuous ?? true;
    recognition.interimResults = optionsRef.current.interimResults ?? true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      if (generationRef.current !== generation) return;
      startingRef.current = false;
      listeningRef.current = true;
      setStarting(false);
      setListening(true);
      setError(null);
      setPermission((current) => (current === 'denied' ? current : 'granted'));
    };

    recognition.onresult = (event) => {
      if (generationRef.current !== generation) return;
      let interimText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript?.trim();
        if (!transcript) continue;
        if (result.isFinal) {
          // Some browsers resend earlier results; only emit each final once.
          if (index <= lastFinalIndexRef.current) continue;
          lastFinalIndexRef.current = index;
          optionsRef.current.onFinal?.(transcript);
        } else {
          interimText = interimText ? `${interimText} ${transcript}` : transcript;
        }
      }
      setInterim(interimText);
      if (interimText) optionsRef.current.onInterim?.(interimText);
    };

    recognition.onerror = (event) => {
      if (generationRef.current !== generation) return;
      if (event.error === 'aborted') {
        finishSession();
        return;
      }
      const message = mapSpeechError(event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setPermission('denied');
      }
      finishSession();
      if (message) setError(message);
    };

    recognition.onend = () => {
      if (generationRef.current !== generation) return;
      // A manual stop is expected; anything else also ends the session.
      finishSession();
      if (manualStopRef.current) manualStopRef.current = false;
    };

    recognitionRef.current = recognition;
    activeRecognitionSession = { owner: ownerRef.current, abort };

    try {
      recognition.start();
      return true;
    } catch {
      finishSession();
      setError('تعذّر تشغيل الميكروفون. تأكد من السماح للموقع باستخدامه وحاول مرة أخرى.');
      return false;
    }
  }, [abort, finishSession, supported]);

  const toggle = useCallback(() => {
    if (listeningRef.current || startingRef.current) stop();
    else start();
  }, [start, stop]);

  // Ask the Permissions API (when available) for an honest permission state.
  useEffect(() => {
    if (!supported) return;
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    let cancelled = false;
    let status: PermissionStatus | null = null;
    const update = () => {
      if (cancelled || !status) return;
      const state = status.state;
      setPermission(state === 'granted' ? 'granted' : state === 'denied' ? 'denied' : 'prompt');
    };
    navigator.permissions
      .query({ name: 'microphone' as PermissionName })
      .then((result) => {
        if (cancelled) return;
        status = result;
        update();
        result.addEventListener?.('change', update);
      })
      .catch(() => {
        // Firefox/Safari may not expose microphone permission; onerror covers it.
      });
    return () => {
      cancelled = true;
      status?.removeEventListener?.('change', update);
    };
  }, [supported]);

  // Stop the microphone as soon as the page is hidden or unloaded.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') abortRef.current();
    };
    const onPageHide = () => abortRef.current();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      abortRef.current();
    };
  }, []);

  return {
    supported,
    listening,
    starting,
    interim,
    error,
    permission,
    lang,
    start,
    stop,
    abort,
    toggle,
    reset,
  };
}

/* ------------------------------------------------------------------ */
/* Text to speech                                                     */
/* ------------------------------------------------------------------ */

export type SpeechSynthesisStatus = 'idle' | 'speaking' | 'paused' | 'error';

/** Only one component may drive the speaker at a time. */
let activeTtsSession: { owner: symbol; stop: () => void } | null = null;

/** Splits long text so Chrome/Safari do not silently cut the end off. */
export function splitSpeechText(text: string, maxLength = 180): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!؟?…])\s+|\n+/).filter(Boolean);
  const chunks: string[] = [];
  let current = '';
  const push = () => {
    if (current.trim()) chunks.push(current.trim());
    current = '';
  };
  for (const sentence of sentences) {
    if (sentence.length > maxLength) {
      push();
      const words = sentence.split(' ');
      for (const word of words) {
        if ((current + ' ' + word).trim().length > maxLength) push();
        current = `${current} ${word}`.trim();
      }
      push();
      continue;
    }
    if ((current + ' ' + sentence).trim().length > maxLength) push();
    current = `${current} ${sentence}`.trim();
  }
  push();
  return chunks;
}

export function useSpeechSynthesis() {
  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const preferredRate = useSettingsStore((state) => state.speechRate);
  const preferredLanguage = useSettingsStore((state) => state.speechLanguage);
  const preferredVoice = useSettingsStore((state) => state.speechVoice);
  const setSpeechRate = useSettingsStore((state) => state.setSpeechRate);
  const setSpeechVoice = useSettingsStore((state) => state.setSpeechVoice);

  const ownerRef = useRef<symbol>(Symbol('speech-synthesis'));
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [status, setStatus] = useState<SpeechSynthesisStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [rate, setRateState] = useState(preferredRate || 0.92);
  const [voiceName, setVoiceNameState] = useState(preferredVoice || '');
  const [lang, setLang] = useState(preferredLanguage || 'ar-SA');

  const sessionRef = useRef(0);
  const chunksRef = useRef<string[]>([]);
  const indexRef = useRef(0);
  const rateRef = useRef(rate);
  const langRef = useRef(lang);
  const voiceNameRef = useRef(voiceName);
  rateRef.current = rate;
  langRef.current = lang;
  voiceNameRef.current = voiceName;

  const clearSession = useCallback(() => {
    chunksRef.current = [];
    indexRef.current = 0;
    sessionRef.current += 1;
    if (activeTtsSession?.owner === ownerRef.current) activeTtsSession = null;
    setSpeaking(false);
    setPaused(false);
    setStatus('idle');
  }, []);

  const stop = useCallback(() => {
    clearSession();
    if (!supported) return;
    try {
      window.speechSynthesis.cancel();
      // Chrome can ignore cancel() while paused; resuming first makes it work.
      window.speechSynthesis.resume();
    } catch {
      // Already stopped.
    }
  }, [clearSession, supported]);

  const stopRef = useRef(stop);
  stopRef.current = stop;

  const resolveVoice = useCallback(
    (name: string, language: string): SpeechSynthesisVoice | null => {
      const list = window.speechSynthesis.getVoices();
      if (name) {
        const exact = list.find((voice) => voice.name === name);
        if (exact) return exact;
      }
      const prefix = language.split('-')[0]?.toLowerCase() ?? 'ar';
      return list.find((voice) => voice.lang.toLowerCase().startsWith(prefix)) ?? null;
    },
    [],
  );

  const speak = useCallback(
    (text: string, options?: { lang?: string; rate?: number; voiceName?: string }) => {
      if (!supported || !text.trim()) return false;
      // Stop any other panel first, then start a fresh session.
      if (activeTtsSession && activeTtsSession.owner !== ownerRef.current) {
        activeTtsSession.stop();
      }
      stopRef.current();

      const session = sessionRef.current;
      if (options?.lang) {
        langRef.current = options.lang;
        setLang(options.lang);
      }
      if (options?.rate !== undefined) {
        const nextRate = Math.min(1.5, Math.max(0.5, options.rate));
        rateRef.current = nextRate;
        setRateState(nextRate);
      }
      if (options?.voiceName !== undefined) {
        voiceNameRef.current = options.voiceName;
        setVoiceNameState(options.voiceName);
      }

      chunksRef.current = splitSpeechText(text);
      indexRef.current = 0;
      if (!chunksRef.current.length) return false;

      const speakNext = () => {
        if (sessionRef.current !== session) return;
        const chunk = chunksRef.current[indexRef.current];
        if (!chunk) {
          clearSession();
          return;
        }
        indexRef.current += 1;

        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = langRef.current || 'ar-SA';
        utterance.rate = rateRef.current || 0.92;
        utterance.pitch = 1;
        const voice = resolveVoice(voiceNameRef.current, langRef.current);
        if (voice) utterance.voice = voice;

        utterance.onstart = () => {
          if (sessionRef.current !== session) return;
          setSpeaking(true);
          setPaused(false);
          setStatus('speaking');
          setError(null);
        };
        utterance.onend = () => {
          if (sessionRef.current !== session) return;
          speakNext();
        };
        utterance.onerror = (event) => {
          if (sessionRef.current !== session) return;
          const code = (event as SpeechSynthesisErrorEvent).error;
          if (code === 'interrupted' || code === 'canceled') return;
          clearSession();
          setError('تعذّر تشغيل القراءة الصوتية. جرّب صوتاً آخر أو تحقق من إعدادات المتصفح.');
          setStatus('error');
        };

        try {
          window.speechSynthesis.speak(utterance);
        } catch {
          clearSession();
          setError('تعذّر تشغيل القراءة الصوتية في هذا المتصفح.');
          setStatus('error');
        }
      };

      activeTtsSession = { owner: ownerRef.current, stop: stopRef.current };
      setSpeaking(true);
      setStatus('speaking');
      setError(null);
      speakNext();
      return true;
    },
    [clearSession, resolveVoice, supported],
  );

  const pause = useCallback(() => {
    if (!supported) return;
    try {
      window.speechSynthesis.pause();
      setPaused(true);
      setStatus('paused');
    } catch {
      // Not supported in this browser.
    }
  }, [supported]);

  const resume = useCallback(() => {
    if (!supported) return;
    try {
      window.speechSynthesis.resume();
      setPaused(false);
      setStatus('speaking');
    } catch {
      // Not supported in this browser.
    }
  }, [supported]);

  const setRate = useCallback(
    (value: number) => {
      const next = Math.min(1.5, Math.max(0.5, Math.round(value * 100) / 100));
      setRateState(next);
      setSpeechRate(next);
    },
    [setSpeechRate],
  );

  const setVoice = useCallback(
    (name: string) => {
      setVoiceNameState(name);
      setSpeechVoice(name);
    },
    [setSpeechVoice],
  );

  const setLanguage = useCallback((value: string) => {
    setLang(value);
    // Keep the hook-local language in sync; the settings screen persists it.
  }, []);

  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const load = () => {
      const list = synth.getVoices();
      setVoices(list);
      // Default to an Arabic voice once the async list arrives.
      if (!voiceNameRef.current) {
        const arabic = list.find((voice) => voice.lang.toLowerCase().startsWith('ar'));
        if (arabic) {
          voiceNameRef.current = arabic.name;
          setVoiceNameState(arabic.name);
        }
      }
    };
    load();
    synth.addEventListener?.('voiceschanged', load);
    return () => {
      synth.removeEventListener?.('voiceschanged', load);
    };
  }, [supported]);

  useEffect(() => {
    // Invalidating the session *before* cancel() matters: Chrome may fire
    // `onend` for the cancelled utterance, and without this guard the queue
    // would happily speak the next chunk after the reader has been closed.
    const cancelEverything = () => {
      sessionRef.current += 1;
      chunksRef.current = [];
      indexRef.current = 0;
      try {
        window.speechSynthesis?.cancel();
        window.speechSynthesis?.resume();
      } catch {
        // ignore
      }
      if (activeTtsSession?.owner === ownerRef.current) activeTtsSession = null;
    };
    window.addEventListener('pagehide', cancelEverything);
    return () => {
      window.removeEventListener('pagehide', cancelEverything);
      // Leaving the page or unmounting the reader must always cancel speech.
      cancelEverything();
    };
  }, []);

  return {
    supported,
    speaking,
    paused,
    status,
    error,
    voices,
    rate,
    voiceName,
    lang,
    speak,
    pause,
    resume,
    stop,
    setRate,
    setVoice,
    setLanguage,
  };
}

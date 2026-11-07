import { useEffect, useState } from 'react';

/**
 * Returns a debounced copy of a value.
 *
 * Typing stays fully responsive because the input is controlled by the raw
 * value; only the expensive search query waits for a short pause. This is
 * important for Arabic IME/keyboard composition, where firing a search on
 * every keystroke can interrupt connected letters.
 */
export function useDebouncedValue<T>(value: T, delayMs = 200): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    if (delayMs <= 0) {
      setDebounced(value);
      return;
    }
    const timeout = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timeout);
  }, [value, delayMs]);

  return debounced;
}

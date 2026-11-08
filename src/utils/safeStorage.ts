/**
 * localStorage access can throw on iOS Safari (private mode, quota pressure,
 * storage eviction, or managed-device policies). A throw while zustand creates
 * its store happens before React renders and leaves the whole app white.
 *
 * This wrapper keeps the app usable: when the real storage is unavailable or
 * rejects a write, values are kept in memory for the current session instead.
 * It never deletes anything the user saved.
 */
export interface SafeStateStorage {
  getItem: (name: string) => string | null;
  setItem: (name: string, value: string) => void;
  removeItem: (name: string) => void;
}

const memoryFallback = new Map<string, string>();

function getBrowserStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    // Reading the property itself throws in some Safari privacy modes.
    const storage = window.localStorage;
    if (!storage) return null;
    // A read catches security errors that only appear when the store is used.
    storage.getItem('__fazat_storage_probe__');
    return storage;
  } catch {
    return null;
  }
}

export const safeStorage: SafeStateStorage = {
  getItem: (name) => {
    const storage = getBrowserStorage();
    if (storage) {
      try {
        return storage.getItem(name);
      } catch {
        // Fall back to the in-memory copy.
      }
    }
    return memoryFallback.get(name) ?? null;
  },
  setItem: (name, value) => {
    // Keep the in-memory copy current even when localStorage works, so a
    // later quota error can still read the latest value this session.
    memoryFallback.set(name, value);
    const storage = getBrowserStorage();
    if (!storage) return;
    try {
      storage.setItem(name, value);
    } catch {
      // Quota exceeded or storage disabled: keep the in-memory value only.
    }
  },
  removeItem: (name) => {
    memoryFallback.delete(name);
    const storage = getBrowserStorage();
    if (!storage) return;
    try {
      storage.removeItem(name);
    } catch {
      // Nothing else we can do safely.
    }
  },
};

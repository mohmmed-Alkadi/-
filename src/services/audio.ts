/**
 * Central audio manager.
 *
 * All short UI sounds and timer chimes go through this module so they never
 * overlap by accident and can always be stopped. It deliberately separates:
 *  - muting UI effects (does not silence timer alerts), and
 *  - stopping everything (used when leaving a player/screen).
 *
 * There is no background music player in the app; if one is added later it
 * should register here with `kind: 'music'`.
 */

type SourceKind = 'effect' | 'alert' | 'music';

interface ActiveSource {
  kind: SourceKind;
  stop: () => void;
}

let audioContext: AudioContext | null = null;
const activeSources = new Set<ActiveSource>();
let effectsMuted = false;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // A broken subscriber must never break audio.
    }
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioContext) {
    try {
      audioContext = new Ctor();
    } catch {
      return null;
    }
  }
  return audioContext;
}

/** Must be called from a user gesture once, so later chimes are allowed. */
export function unlockAudio(): void {
  const ctx = getContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
  }
}

/** True when the browser exposes the Web Audio API at all. */
export function isAudioSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext,
  );
}

export function setAudioMuted(value: boolean): void {
  if (effectsMuted === value) return;
  effectsMuted = value;
  if (value) stopEffects();
  notify();
}

export function isAudioMuted(): boolean {
  return effectsMuted;
}

export function subscribeAudioState(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Stops every tracked source from the given kinds. */
function stopKinds(kinds: SourceKind[]): void {
  for (const source of [...activeSources]) {
    if (!kinds.includes(source.kind)) continue;
    try {
      source.stop();
    } catch {
      // Already stopped.
    }
    activeSources.delete(source);
  }
  notify();
}

/** Stops UI effects and music but leaves essential timer alerts ringing. */
export function stopEffects(): void {
  stopKinds(['effect', 'music']);
}

/** Stops everything, including timer alerts. */
export function stopAllAudio(): void {
  stopKinds(['effect', 'alert', 'music']);
}

export function activeAudioCount(kind?: SourceKind): number {
  if (!kind) return activeSources.size;
  return [...activeSources].filter((source) => source.kind === kind).length;
}

interface ChimeOptions {
  /** Timer alerts are essential and keep ringing even when effects are muted. */
  essential?: boolean;
  kind?: SourceKind;
}

/**
 * A gentle three-note kitchen chime.
 * Only one chime per kind plays at a time, so a burst of timers cannot create
 * a wall of overlapping sound.
 */
export function playChime(volume = 0.16, options: ChimeOptions = {}): boolean {
  const kind: SourceKind = options.kind ?? (options.essential ? 'alert' : 'effect');
  if (effectsMuted && kind === 'effect') return false;
  const ctx = getContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    void ctx
      .resume()
      .then(() => playChime(volume, options))
      .catch(() => undefined);
    return true;
  }

  // Replace any existing source of the same kind before starting a new one.
  stopKinds([kind]);

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(Math.max(0.01, volume), now + 0.02);
  master.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
  master.connect(ctx.destination);

  const oscillators: OscillatorNode[] = [];
  [880, 1174.66, 1567.98].forEach((frequency, index) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.9, now + 0.02 + index * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2 + index * 0.16);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now + index * 0.12);
    oscillator.stop(now + 1.6 + index * 0.16);
    oscillators.push(oscillator);
  });

  const source: ActiveSource = {
    kind,
    stop: () => {
      for (const oscillator of oscillators) {
        try {
          oscillator.stop();
          oscillator.disconnect();
        } catch {
          // Already stopped.
        }
      }
      try {
        master.disconnect();
      } catch {
        // Already disconnected.
      }
    },
  };
  activeSources.add(source);

  // Clean up automatically when the last note ends.
  const last = oscillators[oscillators.length - 1];
  if (last) {
    last.onended = () => {
      activeSources.delete(source);
      try {
        master.disconnect();
      } catch {
        // Already disconnected.
      }
      notify();
    };
  }
  notify();
  return true;
}

/** Plays a short optional preview used by the settings screen. */
export function playPreviewChime(): boolean {
  return playChime(0.12, { kind: 'effect' });
}

export function vibrate(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Vibration is best effort.
    }
  }
}

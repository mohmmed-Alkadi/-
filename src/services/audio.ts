let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioContext) audioContext = new Ctor();
  return audioContext;
}

/** Must be called from a user gesture once, so later chimes are allowed. */
export function unlockAudio(): void {
  const ctx = getContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

/** A gentle two-tone kitchen chime. */
export function playChime(volume = 0.16): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().then(() => playChime(volume));
    return;
  }
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(volume, now + 0.02);
  master.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
  master.connect(ctx.destination);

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
  });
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

import { afterEach, describe, expect, it, vi } from 'vitest';

class FakeParam {
  value = 1;
  setValueAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}

class FakeGain {
  gain = new FakeParam();
  connect = vi.fn();
  disconnect = vi.fn();
}

class FakeOscillator {
  type = 'sine';
  frequency = new FakeParam();
  onended: (() => void) | null = null;
  connect = vi.fn();
  disconnect = vi.fn();
  private stopped = false;
  start = vi.fn();
  stop = vi.fn(() => {
    if (this.stopped) return;
    this.stopped = true;
    this.onended?.();
  });
}

class FakeAudioContext {
  static instances = 0;
  state: 'running' | 'suspended' = 'running';
  currentTime = 0;
  destination = {};
  resume = vi.fn(async () => {
    this.state = 'running';
  });
  constructor() {
    FakeAudioContext.instances += 1;
  }
  createGain() {
    return new FakeGain();
  }
  createOscillator() {
    return new FakeOscillator();
  }
}

async function loadAudio() {
  vi.resetModules();
  return import('@/services/audio');
}

function stubAudioContext() {
  (window as unknown as { AudioContext?: unknown }).AudioContext = FakeAudioContext;
}

afterEach(() => {
  delete (window as unknown as { AudioContext?: unknown }).AudioContext;
  delete (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext;
  FakeAudioContext.instances = 0;
  vi.restoreAllMocks();
});

describe('central audio manager', () => {
  it('tracks a chime and stops it on demand', async () => {
    stubAudioContext();
    const audio = await loadAudio();
    expect(audio.isAudioSupported()).toBe(true);

    expect(audio.playChime()).toBe(true);
    expect(audio.activeAudioCount()).toBe(1);
    expect(audio.activeAudioCount('effect')).toBe(1);

    audio.stopEffects();
    expect(audio.activeAudioCount()).toBe(0);
  });

  it('keeps only one chime per kind to prevent overlap', async () => {
    stubAudioContext();
    const audio = await loadAudio();

    audio.playChime();
    audio.playChime();
    expect(audio.activeAudioCount('effect')).toBe(1);

    audio.playChime(0.16, { essential: true });
    expect(audio.activeAudioCount('alert')).toBe(1);
    expect(audio.activeAudioCount()).toBe(2);
  });

  it('mutes UI effects without silencing the essential timer alert', async () => {
    stubAudioContext();
    const audio = await loadAudio();

    audio.setAudioMuted(true);
    expect(audio.isAudioMuted()).toBe(true);
    expect(audio.playChime()).toBe(false);
    expect(audio.playPreviewChime()).toBe(false);

    expect(audio.playChime(0.16, { essential: true })).toBe(true);
    expect(audio.activeAudioCount('alert')).toBe(1);

    // Muting again must not stop an alert that is already ringing.
    audio.setAudioMuted(true);
    expect(audio.activeAudioCount('alert')).toBe(1);

    audio.stopAllAudio();
    expect(audio.activeAudioCount()).toBe(0);
    audio.setAudioMuted(false);
  });

  it('notifies subscribers when sources start and stop', async () => {
    stubAudioContext();
    const audio = await loadAudio();
    const listener = vi.fn();
    const unsubscribe = audio.subscribeAudioState(listener);

    audio.playChime();
    expect(listener).toHaveBeenCalled();
    const callsAfterStart = listener.mock.calls.length;
    audio.stopAllAudio();
    expect(listener.mock.calls.length).toBeGreaterThan(callsAfterStart);

    unsubscribe();
    const beforeUnsubscribed = listener.mock.calls.length;
    audio.playChime();
    expect(listener.mock.calls.length).toBe(beforeUnsubscribed);
  });

  it('reports unsupported browsers honestly instead of pretending to play', async () => {
    const audio = await loadAudio();
    expect(audio.isAudioSupported()).toBe(false);
    expect(audio.playChime()).toBe(false);
    expect(audio.playPreviewChime()).toBe(false);
    expect(audio.activeAudioCount()).toBe(0);
  });
});

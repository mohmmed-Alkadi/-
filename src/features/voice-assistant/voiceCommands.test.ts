import { describe, expect, it } from 'vitest';
import { parseVoiceCommand } from '@/features/voice-assistant/voiceCommands';

describe('voice commands', () => {
  it('maps Arabic cooking phrases to actions', () => {
    expect(parseVoiceCommand('الخطوة التالية من فضلك')).toBe('next');
    expect(parseVoiceCommand('رجع للخطوة السابقة')).toBe('previous');
    expect(parseVoiceCommand('شغلي المؤقت')).toBe('start-timer');
    expect(parseVoiceCommand('أوقفي المؤقت')).toBe('stop-timer');
    expect(parseVoiceCommand('ورني المقادير')).toBe('ingredients');
    expect(parseVoiceCommand('خلصت')).toBe('done');
  });

  it('matches English fallback commands', () => {
    expect(parseVoiceCommand('next step')).toBe('next');
    expect(parseVoiceCommand('repeat')).toBe('repeat');
  });

  it('returns unknown for unrelated speech', () => {
    expect(parseVoiceCommand('')).toBe('unknown');
    expect(parseVoiceCommand('الجو حلو اليوم')).toBe('unknown');
  });
});

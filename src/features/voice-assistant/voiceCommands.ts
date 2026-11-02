import { normalizeArabic } from '@/utils/arabic';

export type VoiceAction =
  | 'next'
  | 'previous'
  | 'start-timer'
  | 'stop-timer'
  | 'complete-timer'
  | 'repeat'
  | 'ingredients'
  | 'wake-lock'
  | 'done'
  | 'unknown';

const COMMANDS: Array<{ action: VoiceAction; phrases: string[] }> = [
  { action: 'next', phrases: ['الخطوة التالية', 'الخطوه التاليه', 'التالي', 'كمل', 'بعدين', 'next'] },
  { action: 'previous', phrases: ['الخطوة السابقة', 'الخطوه السابقه', 'السابق', 'ارجع', 'رجع', 'previous'] },
  { action: 'start-timer', phrases: ['ابدأ المؤقت', 'ابدئي المؤقت', 'شغل المؤقت', 'شغلي المؤقت', 'ابدأ التايمر', 'start timer'] },
  { action: 'stop-timer', phrases: ['أوقف المؤقت', 'اوقفي المؤقت', 'وقف المؤقت', 'ايقاف المؤقت', 'stop timer'] },
  { action: 'complete-timer', phrases: ['أكمل المؤقت', 'اكمل المؤقت', 'تم المؤقت', 'خلص المؤقت', 'complete timer'] },
  { action: 'repeat', phrases: ['أعد الخطوة', 'اعد الخطوة', 'كرر', 'قولي مرة ثانية', 'repeat'] },
  { action: 'ingredients', phrases: ['المقادير', 'المكونات', 'المكوّنات', 'ورني المقادير', 'ingredients'] },
  { action: 'wake-lock', phrases: ['افتح الشاشة', 'خلي الشاشة مفتوحة', 'اقفل الشاشة', 'wake lock'] },
  { action: 'done', phrases: ['تم', 'خلصت', 'انتهيت', 'done'] },
];

/** Maps a spoken Arabic phrase to a cooking-mode action. */
export function parseVoiceCommand(transcript: string): VoiceAction {
  const text = normalizeArabic(transcript);
  if (!text) return 'unknown';
  for (const command of COMMANDS) {
    if (command.phrases.some((phrase) => text.includes(normalizeArabic(phrase)))) {
      return command.action;
    }
  }
  return 'unknown';
}

export const VOICE_COMMAND_EXAMPLES = [
  'الخطوة التالية',
  'الخطوة السابقة',
  'ابدأ المؤقت',
  'أوقف المؤقت',
  'أعد الخطوة',
  'المقادير',
];

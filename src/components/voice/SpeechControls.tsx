import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, Square, Volume2, VolumeX, X } from 'lucide-react';
import { useSpeechSynthesis, type SpeechSynthesisStatus } from '@/features/voice-assistant/useSpeech';
import { cn } from '@/utils/helpers';

/**
 * Everything the reader panel needs. `SpeechControls` builds it from its own
 * hook instance, but screens that already own a speech session (like cooking
 * mode) can pass theirs so the panel never fights with the page.
 */
export interface SpeechController {
  supported: boolean;
  speaking: boolean;
  paused: boolean;
  status: SpeechSynthesisStatus;
  error: string | null;
  voices: SpeechSynthesisVoice[];
  rate: number;
  voiceName: string;
  lang: string;
  speak: (text: string, options?: { lang?: string; rate?: number; voiceName?: string }) => boolean;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setRate: (value: number) => void;
  setVoice: (name: string) => void;
}

export interface SpeechPanelProps {
  controller: SpeechController;
  /** Text that will be read aloud. */
  text: string;
  title?: string;
  onClose?: () => void;
  className?: string;
}

const STATUS_LABELS: Record<SpeechSynthesisStatus, string> = {
  idle: 'جاهز للقراءة',
  speaking: 'يقرأ الآن',
  paused: 'متوقف مؤقتاً',
  error: 'تعذّر التشغيل',
};

/**
 * Presentational reader panel: play, pause, resume, stop, close, rate and
 * voice selection. Closing always stops speech immediately.
 */
export function SpeechPanel({
  controller,
  text,
  title = 'القراءة الصوتية',
  onClose,
  className,
}: SpeechPanelProps) {
  const {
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
  } = controller;

  const [selectedVoice, setSelectedVoice] = useState(voiceName);
  useEffect(() => setSelectedVoice(voiceName), [voiceName]);

  const sortedVoices = useMemo(() => {
    const prefix = lang.split('-')[0]?.toLowerCase() ?? 'ar';
    return [...voices].sort((a, b) => {
      const aArabic = a.lang.toLowerCase().startsWith(prefix) ? 0 : 1;
      const bArabic = b.lang.toLowerCase().startsWith(prefix) ? 0 : 1;
      if (aArabic !== bArabic) return aArabic - bArabic;
      return a.name.localeCompare(b.name);
    });
  }, [voices, lang]);

  const handleClose = () => {
    stop();
    onClose?.();
  };

  const isActive = status === 'speaking' || status === 'paused';

  return (
    <section
      className={cn('rounded-2xl border border-line bg-surface p-3 shadow-sm', className)}
      aria-label={title}
    >
      <header className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
          <Volume2 className="h-4 w-4 text-brand" aria-hidden />
          {title}
        </h3>
        <button
          type="button"
          onClick={handleClose}
          className="rounded-lg p-1.5 text-muted transition hover:bg-peach/60 hover:text-ink dark:hover:bg-elevated"
          aria-label="إغلاق لوحة القراءة الصوتية"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </header>

      {!supported ? (
        <p className="flex items-start gap-1.5 rounded-lg bg-peach/60 p-2 text-xs leading-relaxed text-ink dark:bg-elevated">
          <VolumeX className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          القراءة الصوتية غير مدعومة في هذا المتصفح. تقدر تقرأ الوصفة بصرياً، وكل الأزرار الأخرى تعمل.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!isActive) {
                  speak(text, { rate, lang, voiceName: selectedVoice });
                } else if (paused) {
                  resume();
                } else {
                  pause();
                }
              }}
              disabled={!text.trim()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand px-3 text-sm font-semibold text-[#fff8ef] transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 dark:text-[#221a13]"
            >
              {status === 'speaking' ? (
                <Pause className="h-4 w-4" aria-hidden />
              ) : (
                <Play className="h-4 w-4" aria-hidden />
              )}
              {status === 'speaking' ? 'إيقاف مؤقت' : paused ? 'متابعة' : 'اقرأ'}
            </button>

            <button
              type="button"
              onClick={stop}
              disabled={!isActive}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold text-ink transition hover:bg-peach/50 disabled:pointer-events-none disabled:opacity-50 dark:hover:bg-elevated"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden />
              إيقاف
            </button>

            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold',
                status === 'speaking'
                  ? 'bg-[#E5EEDC] text-[#48603A] dark:bg-[#2F3B29] dark:text-[#C4D9B4]'
                  : status === 'paused'
                    ? 'bg-[#F7E7CC] text-[#7A5A24] dark:bg-[#3B3221] dark:text-[#E7C98C]'
                    : status === 'error'
                      ? 'bg-danger/10 text-danger'
                      : 'bg-peach/60 text-muted dark:bg-elevated',
              )}
              aria-live="polite"
            >
              {speaking && !paused && (
                <span className="relative flex h-1.5 w-1.5" aria-hidden>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
                </span>
              )}
              {STATUS_LABELS[status]}
            </span>
          </div>

          {error && (
            <p className="mt-2 rounded-lg bg-danger/10 px-2 py-1 text-xs text-danger" role="alert">
              {error}
            </p>
          )}

          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <label className="block text-[11px] font-semibold text-muted">
              السرعة: {rate.toFixed(2)}×
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={rate}
                onChange={(event) => setRate(Number(event.target.value))}
                className="mt-1 w-full accent-brand"
                aria-label="سرعة القراءة"
              />
            </label>
            <label className="block text-[11px] font-semibold text-muted">
              الصوت
              <select
                value={selectedVoice}
                onChange={(event) => {
                  setSelectedVoice(event.target.value);
                  setVoice(event.target.value);
                }}
                className="mt-1 w-full rounded-lg border border-line bg-surface px-2 py-1.5 text-xs text-ink"
                disabled={!sortedVoices.length}
                aria-label="اختيار صوت القراءة"
              >
                {!sortedVoices.length && <option value="">لا توجد أصوات متاحة بعد</option>}
                {sortedVoices.map((voice) => (
                  <option key={`${voice.name}-${voice.lang}`} value={voice.name}>
                    {voice.name} — {voice.lang}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            القراءة تحتاج صوتاً مثبتاً على الجهاز، وقد تختلف الأصوات المتاحة بين المتصفحات. زر الإيقاف يلغي كل
            الجُمل المنتظرة فوراً.
          </p>
        </>
      )}
    </section>
  );
}

export interface SpeechControlsProps {
  /** Text that will be read aloud. */
  text: string;
  title?: string;
  onClose?: () => void;
  className?: string;
}

/** Self-contained panel with its own speech session. */
export function SpeechControls(props: SpeechControlsProps) {
  const controller = useSpeechSynthesis();
  return <SpeechPanel controller={controller} {...props} />;
}

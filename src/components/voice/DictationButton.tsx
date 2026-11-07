import { useRef, useState, type RefObject } from 'react';
import { AlertTriangle, Loader2, Mic, Square } from 'lucide-react';
import { useSpeechRecognition } from '@/features/voice-assistant/useSpeech';
import { cn } from '@/utils/helpers';

export interface DictationButtonProps {
  /** Current field value. */
  value: string;
  /** Called with the complete new value, never with a partial duplicate. */
  onChange: (next: string) => void;
  /** The input/textarea, used to insert at the caret and restore focus. */
  targetRef?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  label?: string;
  className?: string;
  disabled?: boolean;
  compact?: boolean;
}

function joinWithSpace(before: string, addition: string, after: string): string {
  const needsLeadingSpace =
    Boolean(before) && !/\s$/.test(before) && !/^[\s،,.!؟?؛:…]/.test(addition);
  const needsTrailingSpace =
    Boolean(after) && !/^\s/.test(after) && !/[\s،,.!؟?؛:…]$/.test(addition);
  return `${before}${needsLeadingSpace ? ' ' : ''}${addition}${needsTrailingSpace ? ' ' : ''}${after}`;
}

/**
 * Arabic dictation button for any text field.
 *
 * Final chunks are inserted exactly once at the caret; existing text is never
 * replaced. Interim text is shown as a preview chip and only becomes part of
 * the field after the browser marks it final. This avoids the classic
 * duplicated-text bug caused by writing partial results into the input.
 */
export function DictationButton({
  value,
  onChange,
  targetRef,
  label = 'إملاء صوتي',
  className,
  disabled,
  compact,
}: DictationButtonProps) {
  const [interim, setInterim] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const caretRef = useRef<number | null>(null);
  const composedRef = useRef('');

  const { supported, listening, starting, error, permission, start, stop, lang } =
    useSpeechRecognition({
      onInterim: (text) => setInterim(text),
      onFinal: (text) => {
        const addition = text.trim();
        if (!addition) return;
        const current = composedRef.current;
        const caret = caretRef.current ?? current.length;
        const before = current.slice(0, caret);
        const after = current.slice(caret);
        const next = joinWithSpace(before, addition, after);
        composedRef.current = next;
        caretRef.current = next.length - after.length;
        setInterim('');
        onChange(next);
        window.requestAnimationFrame?.(() => {
          const target = targetRef?.current;
          if (!target) return;
          const position = caretRef.current ?? next.length;
          try {
            target.focus({ preventScroll: true });
            target.setSelectionRange(position, position);
          } catch {
            // Input type may not support selection (e.g. email/number).
          }
        });
      },
    });

  const toggle = () => {
    if (listening || starting) {
      stop();
      setInterim('');
      return;
    }
    const target = targetRef?.current;
    const current = target ? target.value : value;
    composedRef.current = current;
    const caret =
      target && typeof target.selectionStart === 'number'
        ? target.selectionStart
        : current.length;
    caretRef.current = caret;
    setNotice(null);
    const started = start();
    if (!started) {
      setNotice(
        supported
          ? 'ما قدرنا نبدأ الميكروفون. تحقق من إذن الميكروفون في المتصفح.'
          : 'الإملاء الصوتي غير مدعوم في هذا المتصفح. استخدم الكتابة اليدوية.',
      );
    }
  };

  const shownError = error || notice;
  const hint = shownError
    ? shownError
    : permission === 'denied'
      ? 'الميكروفون مرفوض من إعدادات الموقع.'
      : listening
        ? 'يسمعك الآن… تكلم بشكل طبيعي وستظهر الكلمات في الحقل عند انتهاء الجملة.'
        : supported
          ? `الإملاء الصوتي (${lang}) — يحتاج اتصالاً بالإنترنت في أغلب المتصفحات.`
          : 'الإملاء الصوتي غير مدعوم في هذا المتصفح؛ الكتابة اليدوية تعمل كالمعتاد.';

  return (
    <div className={cn('space-y-1', className)}>
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        aria-pressed={listening || starting}
        aria-label={listening ? 'إيقاف الإملاء الصوتي' : label}
        className={cn(
          'inline-flex select-none items-center justify-center gap-1.5 rounded-xl border font-semibold transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50',
          compact ? 'h-9 px-2.5 text-xs' : 'h-10 px-3.5 text-sm',
          listening || starting
            ? 'border-danger/40 bg-danger/10 text-danger'
            : 'border-line bg-surface text-ink hover:border-caramel hover:bg-elevated',
        )}
      >
        {starting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : listening ? (
          <Square className="h-3.5 w-3.5 fill-current" aria-hidden />
        ) : (
          <Mic className="h-4 w-4" aria-hidden />
        )}
        <span>{listening ? 'إيقاف' : starting ? 'يجهّز…' : 'إملاء'}</span>
        {(listening || starting) && (
          <span className="relative flex h-2 w-2" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-danger" />
          </span>
        )}
      </button>

      {interim && (
        <p className="rounded-lg bg-peach/60 px-2 py-1 text-xs text-ink dark:bg-elevated" aria-live="polite">
          <span className="font-semibold text-muted">سمعت: </span>
          {interim}
        </p>
      )}

      <p
        className={cn(
          'flex items-start gap-1 text-[11px] leading-relaxed',
          shownError ? 'text-danger' : 'text-muted',
        )}
        role={shownError ? 'alert' : undefined}
      >
        {shownError && <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />}
        <span>{hint}</span>
      </p>
    </div>
  );
}

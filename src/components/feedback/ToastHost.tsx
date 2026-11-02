import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useToastStore } from '@/store/feedbackStore';
import { cn } from '@/utils/helpers';

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: TriangleAlert,
  info: Info,
} as const;

const TONES = {
  success: 'text-[#3f6b34] dark:text-[#a8d29a]',
  error: 'text-danger',
  warning: 'text-[#8b5a16] dark:text-[#e7c98c]',
  info: 'text-[#4b6172] dark:text-[#a9c4d8]',
} as const;

export function ToastHost() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  if (!toasts.length) return null;

  return createPortal(
    <div className="toast-host pointer-events-none fixed inset-x-0 top-3 z-[120] flex flex-col items-center gap-2 px-3 sm:top-4">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone];
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border border-line bg-surface/97 p-3.5 shadow-lift backdrop-blur animate-fade-up"
          >
            <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', TONES[toast.tone])} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug">{toast.title}</p>
              {toast.description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.description}</p>}
              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick();
                    dismiss(toast.id);
                  }}
                  className="mt-2 text-xs font-bold text-brand underline underline-offset-4"
                >
                  {toast.action.label}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-peach/60 dark:hover:bg-elevated"
              aria-label="إغلاق التنبيه"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

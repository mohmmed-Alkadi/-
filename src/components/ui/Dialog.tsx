import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/utils/helpers';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  hideClose?: boolean;
  initialFocusRef?: React.RefObject<HTMLElement>;
}

const SIZES = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
};

// Only the topmost dialog should react to Escape or trap Tab. Nested dialogs
// (for example a confirm dialog opened from another dialog) stay independent.
const dialogStack: string[] = [];

export function Dialog({ open, onClose, title, description, children, footer, size = 'md', hideClose, initialFocusRef }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const onCloseRef = useRef(onClose);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const dialogKey = titleId;
    dialogStack.push(dialogKey);
    const isTopmost = () => dialogStack[dialogStack.length - 1] === dialogKey;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;

    const textFieldSelectors =
      'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])';
    const focusableSelectors = `${textFieldSelectors}, button:not([disabled]), [href], [tabindex]:not([tabindex="-1"]):not([disabled])`;

    const focusFirstElement = () => {
      if (!panelRef.current) return;
      const initial = initialFocusRef?.current;
      if (initial && panelRef.current.contains(initial) && !initial.hasAttribute('disabled')) {
        initial.focus();
        return;
      }
      const textField = panelRef.current.querySelector<HTMLElement>(textFieldSelectors);
      const autofocus = panelRef.current.querySelector<HTMLElement>('[data-autofocus]');
      const focusable = autofocus ?? textField ?? panelRef.current.querySelector<HTMLElement>(focusableSelectors);
      if (focusable && !panelRef.current.contains(document.activeElement)) {
        focusable.focus();
        return;
      }
      if (!panelRef.current.contains(document.activeElement)) {
        panelRef.current.focus();
      }
    };

    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(focusFirstElement, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopmost()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key === 'Tab' && panelRef.current) {
        const elements = Array.from(panelRef.current.querySelectorAll<HTMLElement>(focusableSelectors)).filter(
          (el) => el.offsetParent !== null || el === panelRef.current,
        );
        if (!elements.length) return;
        const first = elements[0];
        const last = elements[elements.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (event.shiftKey) {
          if (!active || active === first || !panelRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !panelRef.current.contains(active)) {
            event.preventDefault();
            first.focus();
          }
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      const stackIndex = dialogStack.lastIndexOf(dialogKey);
      if (stackIndex >= 0) dialogStack.splice(stackIndex, 1);
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      const trigger = previouslyFocusedRef.current;
      previouslyFocusedRef.current = null;
      if (trigger && document.contains(trigger) && typeof trigger.focus === 'function') {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-[#231810]/55 backdrop-blur-[3px] animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[2rem] border border-line bg-surface shadow-lift animate-slide-up sm:rounded-[2rem] sm:animate-scale-in',
          SIZES[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line/80 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-lg font-bold sm:text-xl">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-muted">
                {description}
              </p>
            )}
          </div>
          {!hideClose && (
            <button
              type="button"
              onClick={onClose}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted transition hover:bg-peach/60 hover:text-ink dark:hover:bg-elevated"
              aria-label="إغلاق"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="border-t border-line bg-elevated/60 px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Sheet(props: Omit<DialogProps, 'size'>) {
  return <Dialog {...props} size="md" />;
}

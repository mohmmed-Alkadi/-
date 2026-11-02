import { useConfirmStore } from '@/store/feedbackStore';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';

export function ConfirmHost() {
  const current = useConfirmStore((state) => state.current);
  const settle = useConfirmStore((state) => state.settle);

  if (!current) return null;
  const { options } = current;

  return (
    <Dialog
      open
      onClose={() => settle(false)}
      title={options.title}
      description={options.description}
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-start">
          <Button variant={options.tone === 'danger' ? 'danger' : 'primary'} onClick={() => settle(true)}>
            {options.confirmLabel ?? 'تأكيد'}
          </Button>
          <Button variant="secondary" onClick={() => settle(false)}>
            {options.cancelLabel ?? 'إلغاء'}
          </Button>
        </div>
      }
    >
      <p className="text-sm leading-relaxed text-muted">
        {options.tone === 'danger'
          ? 'هذا الإجراء ما ينفع التراجع عنه. تأكد قبل المتابعة.'
          : 'راجع اختيارك قبل المتابعة.'}
      </p>
    </Dialog>
  );
}

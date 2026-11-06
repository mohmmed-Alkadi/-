import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, Pause, Play, Plus, RotateCcw, Timer, Trash2, X } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Stepper';
import { NumberInput, TextInput } from '@/components/ui/Form';
import { useTimers, formatTimerDisplay } from '@/features/timer/TimerProvider';
import { useUiStore } from '@/store/uiStore';
import { useToastStore } from '@/store/feedbackStore';
import { parseNumericInput } from '@/utils/arabic';
import { cn } from '@/utils/helpers';
import type { PersistentTimer } from '@/types';

function remaining(timer: PersistentTimer, now: number): number {
  if (timer.status === 'running' && timer.targetEnd) return Math.max(0, Math.ceil((timer.targetEnd - now) / 1000));
  return Math.max(0, timer.remainingSeconds);
}

export function TimerDock() {
  const location = useLocation();
  const { timers, nextTimer } = useTimers();
  const open = useUiStore((state) => state.timersOpen);
  const setOpen = useUiStore((state) => state.setTimersOpen);
  const [now, setNow] = useState(Date.now());
  const hidden = location.pathname.startsWith('/cook/');

  useEffect(() => {
    if (!timers.some((timer) => timer.status === 'running')) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [timers]);

  useEffect(() => {
    if (open) setNow(Date.now());
  }, [open]);

  if (hidden) {
    return <TimerPanel open={open} onClose={() => setOpen(false)} />;
  }

  return (
    <>
      {nextTimer && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="no-print fixed bottom-[86px] end-3 z-40 flex items-center gap-2.5 rounded-2xl border border-line bg-surface/97 px-3 py-2.5 text-start shadow-lift backdrop-blur transition hover:border-caramel lg:bottom-6 lg:end-6"
          aria-label={`فتح المؤقتات، أقرب مؤقت ${nextTimer.name}`}
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-[#fff8ef] dark:text-[#221a13]">
            <Timer className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0">
            <span className="block max-w-[9rem] truncate text-[0.72rem] font-semibold text-muted">{nextTimer.name}</span>
            <span className="block text-base font-extrabold tabular-nums" dir="ltr">
              {formatTimerDisplay(remaining(nextTimer, now))}
            </span>
          </span>
        </button>
      )}
      {!nextTimer && timers.some((timer) => timer.status === 'done') && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="no-print fixed bottom-[86px] end-3 z-40 flex items-center gap-2 rounded-2xl bg-[#48603A] px-3 py-2.5 text-sm font-bold text-white shadow-lift lg:bottom-6 lg:end-6"
        >
          <Bell className="h-4 w-4" />
          مؤقت خلص
        </button>
      )}
      <TimerPanel open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function TimerPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { timers, createTimer, start, pause, reset, addTime, remove, clearDone, requestNotificationPermission, notificationState } =
    useTimers();
  const push = useToastStore((state) => state.push);
  const [now, setNow] = useState(Date.now());
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('10');

  useEffect(() => {
    if (!open || !timers.some((timer) => timer.status === 'running')) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [open, timers]);

  const hasTimers = timers.length > 0;
  const doneCount = useMemo(() => timers.filter((timer) => timer.status === 'done').length, [timers]);

  const addTimer = (durationMinutes: number) => {
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      push({ title: 'حدد مدة صحيحة للمؤقت', tone: 'warning' });
      return;
    }
    if (durationMinutes > 600) {
      push({ title: 'أقصى مدة للمؤقت ٦٠٠ دقيقة', tone: 'warning' });
      return;
    }
    createTimer({ name: name.trim() || `مؤقت ${durationMinutes} دقيقة`, durationSeconds: Math.round(durationMinutes * 60) });
    setName('');
  };

  const addTypedTimer = () => {
    const parsed = parseNumericInput(minutes);
    if (parsed === null) {
      push({ title: 'اكتب عدد الدقائق بالأرقام', description: 'تقدر تستخدم الأرقام العربية مثل ٢٥ أو الإنجليزية مثل 25.', tone: 'warning' });
      return;
    }
    addTimer(parsed);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="مؤقتات المطبخ"
      description="تشتغل بدقة حتى لو قفلت الجوال أو انقطعت الصفحة، لأن الوقت محفوظ على جهازك."
      size="md"
    >
      <div className="rounded-2xl border border-line bg-elevated/60 p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {[1, 3, 5, 10, 15, 30].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => addTimer(preset)}
              className="chip min-h-9 px-3 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> {preset} د
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <TextInput
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="اسم المؤقت (اختياري)"
            aria-label="اسم المؤقت"
            className="min-h-11 flex-1 py-2"
          />
          <div className="flex w-24 items-center gap-1">
            <NumberInput
              inputMode="numeric"
              value={minutes}
              onValueChange={setMinutes}
              aria-label="عدد الدقائق"
              className="min-h-11 py-2"
            />
          </div>
          <Button
            size="sm"
            onClick={addTypedTimer}
            className="shrink-0"
            icon={<Plus className="h-4 w-4" />}
          >
            أضف
          </Button>
        </div>
      </div>

      {!hasTimers ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-5 py-9 text-center">
          <Timer className="h-9 w-9 text-caramel" />
          <div>
            <p className="font-bold">ما فيه مؤقت شغّال</p>
            <p className="mt-1 text-sm text-muted">اختر مدة جاهزة فوق، أو اكتب الدقائق اللي تبيها.</p>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {timers.map((timer) => {
            const left = remaining(timer, now);
            const progress = timer.durationSeconds ? ((timer.durationSeconds - left) / timer.durationSeconds) * 100 : 0;
            const isDone = timer.status === 'done' || left <= 0;
            return (
              <div
                key={timer.id}
                className={cn(
                  'rounded-2xl border p-3.5 transition',
                  isDone ? 'border-[#9DB98E] bg-[#EEF4E8] dark:border-[#4d6642] dark:bg-[#2a3424]' : 'border-line bg-surface',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{timer.name}</p>
                    <p className="mt-0.5 text-[0.7rem] font-medium text-muted">
                      {isDone
                        ? 'خلص الوقت — الله يعطيك العافية'
                        : timer.status === 'paused'
                          ? 'متوقف مؤقتاً'
                          : timer.status === 'idle'
                            ? 'جاهز للتشغيل'
                            : 'شغّال'}
                    </p>
                  </div>
                  <span className={cn('text-2xl font-extrabold tabular-nums', isDone ? 'text-[#48603A] dark:text-[#C4D9B4]' : '')} dir="ltr">
                    {formatTimerDisplay(left)}
                  </span>
                </div>
                <ProgressBar value={progress} className="mt-2.5 h-1.5" tone={isDone ? 'sage' : 'brand'} label="تقدم المؤقت" />
                <div className="mt-2.5 flex flex-wrap items-center gap-1">
                  {timer.status === 'running' ? (
                    <Button size="sm" variant="soft" onClick={() => pause(timer.id)} icon={<Pause className="h-3.5 w-3.5" />}>
                      إيقاف
                    </Button>
                  ) : (
                    <Button size="sm" variant="soft" onClick={() => start(timer.id)} icon={<Play className="h-3.5 w-3.5" />}>
                      {timer.status === 'done' ? 'من جديد' : 'تشغيل'}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => addTime(timer.id, 60)} aria-label="إضافة دقيقة">
                    +١ د
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => addTime(timer.id, 300)} aria-label="إضافة خمس دقائق">
                    +٥ د
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => reset(timer.id)} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                    تصفير
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => remove(timer.id)}
                    className="ms-auto text-danger"
                    aria-label="حذف المؤقت"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => void requestNotificationPermission()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand"
        >
          <Bell className="h-4 w-4" />
          {notificationState === 'granted' ? 'الإشعارات مفعّلة' : 'فعّل إشعارات المؤقت'}
        </button>
        {doneCount > 0 && (
          <Button size="sm" variant="ghost" onClick={clearDone} icon={<X className="h-3.5 w-3.5" />}>
            إزالة المنتهية
          </Button>
        )}
      </div>
    </Dialog>
  );
}

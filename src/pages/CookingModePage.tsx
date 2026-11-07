import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flame,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Timer,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useProgress, useRecipe } from '@/hooks/useLibrary';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { useTimers, formatTimerDisplay } from '@/features/timer/TimerProvider';
import { useSpeechRecognition, useSpeechSynthesis } from '@/features/voice-assistant/useSpeech';
import { parseVoiceCommand, VOICE_COMMAND_EXAMPLES, type VoiceAction } from '@/features/voice-assistant/voiceCommands';
import { useWakeLock } from '@/hooks/useWakeLock';
import { stopAllAudio } from '@/services/audio';
import { clearProgress, saveProgress, addJournalEntry } from '@/services/repository';
import { toastError, toastInfo, toastSuccess, toastWarning } from '@/store/feedbackStore';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ProgressBar } from '@/components/ui/Stepper';
import { StarRating } from '@/components/ui/StarRating';
import { ImageWithFallback, EmptyState } from '@/components/ui/Feedback';
import { SpeechPanel } from '@/components/voice/SpeechControls';
import { formatAmountWithUnit, formatMinutes } from '@/utils/arabic';
import { cn, nowIso, toDateKey } from '@/utils/helpers';

export function CookingModePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { recipe, loading } = useRecipe(id);
  const savedProgress = useProgress(id);
  const { timers, createTimer, start, pause, complete, remove, runningCount } = useTimers();
  const speech = useSpeechSynthesis();
  const { speak, speaking, supported: ttsSupported } = speech;
  const wakeLock = useWakeLock();

  const [stepIndex, setStepIndex] = useState(0);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [readAloud, setReadAloud] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [ingredientsOpen, setIngredientsOpen] = useState(false);
  const [voiceHelpOpen, setVoiceHelpOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState('');
  const [now, setNow] = useState(Date.now());
  const hydrated = useRef(false);

  useDocumentTitle(recipe ? `طبخ: ${recipe.title}` : 'وضع الطبخ');

  useEffect(() => {
    if (!savedProgress || hydrated.current) return;
    hydrated.current = true;
    setStepIndex(Math.min(savedProgress.stepIndex, Math.max(0, (recipe?.steps.length ?? 1) - 1)));
    setCompleted(new Set(savedProgress.completedStepIds));
  }, [savedProgress, recipe]);

  useEffect(() => {
    if (!timers.some((timer) => timer.status === 'running')) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [timers]);

  const step = recipe?.steps[stepIndex];
  const stepTimers = useMemo(
    () => (step ? timers.filter((timer) => timer.stepId === step.id) : []),
    [timers, step],
  );
  const activeStepTimer = stepTimers.find((timer) => timer.status === 'running' || timer.status === 'paused');
  const percent = recipe?.steps.length ? ((stepIndex + 1) / recipe.steps.length) * 100 : 0;

  const persist = (index: number, done: Set<string>) => {
    if (!recipe) return;
    void saveProgress({
      recipeId: recipe.id,
      stepIndex: index,
      completedStepIds: Array.from(done),
      updatedAt: nowIso(),
    }).catch(() => undefined);
  };

  const goTo = (index: number, done = completed) => {
    if (!recipe) return;
    const next = Math.max(0, Math.min(recipe.steps.length - 1, index));
    setStepIndex(next);
    persist(next, done);
    if (readAloud) window.setTimeout(() => speak(recipe.steps[next].text), 120);
  };

  const markAndNext = () => {
    if (!recipe || !step) return;
    const nextDone = new Set(completed).add(step.id);
    setCompleted(nextDone);
    if (stepIndex >= recipe.steps.length - 1) {
      persist(stepIndex, nextDone);
      setFinishOpen(true);
    } else {
      goTo(stepIndex + 1, nextDone);
    }
  };

  const startStepTimer = () => {
    if (!recipe || !step) return;
    if (!step.timerMinutes) {
      toastInfo('هذه الخطوة ما فيها مؤقت', 'تقدر تفتح مؤقتات المطبخ من الصفحة الرئيسية.');
      return;
    }
    if (activeStepTimer) {
      toastInfo('المؤقت شغّال', 'تقدر توقفه أو تضيف دقيقة من هنا.');
      return;
    }
    createTimer({
      name: `${recipe.title} — الخطوة ${stepIndex + 1}`,
      durationSeconds: step.timerMinutes * 60,
      recipeId: recipe.id,
      stepId: step.id,
    });
    toastSuccess('بدأ المؤقت', `${step.timerMinutes} دقيقة.`);
  };

  const toggleWakeLock = async () => {
    if (wakeLock.active) {
      await wakeLock.release();
      toastInfo('تم إلغاء إبقاء الشاشة مفتوحة');
      return;
    }
    const ok = await wakeLock.request();
    if (ok) toastSuccess('الشاشة بتظل مفتوحة', 'حتى لو تأخرت يدك عن الجوال.');
    else if (wakeLock.status === 'unsupported') {
      toastWarning('متصفحك ما يدعم إبقاء الشاشة مفتوحة', 'تقدر تمنع القفل من إعدادات شاشة الجوال.');
    } else {
      toastWarning('ما قدرنا نفعّل إبقاء الشاشة', 'جرّب مرة ثانية، أو عدّل إعدادات الشاشة من جوالك.');
    }
  };

  const toggleReadAloud = () => {
    if (readAloud) speech.stop();
    setReadAloud(!readAloud);
  };

  const handleVoiceAction = (action: VoiceAction) => {
    switch (action) {
      case 'next':
        markAndNext();
        toastInfo('تم', 'الخطوة التالية');
        break;
      case 'previous':
        goTo(stepIndex - 1);
        toastInfo('تم', 'الخطوة السابقة');
        break;
      case 'start-timer':
        startStepTimer();
        break;
      case 'stop-timer':
        if (activeStepTimer) {
          const running = activeStepTimer.status === 'running';
          if (running) pause(activeStepTimer.id);
          else start(activeStepTimer.id);
          toastInfo(running ? 'تم إيقاف المؤقت' : 'تم تشغيل المؤقت');
        } else {
          toastInfo('ما فيه مؤقت شغّال لهذه الخطوة');
        }
        break;
      case 'complete-timer':
        if (activeStepTimer) {
          complete(activeStepTimer.id);
          toastSuccess('تم إنهاء المؤقت');
        } else toastInfo('ما فيه مؤقت شغّال');
        break;
      case 'repeat':
        if (step) speak(step.text);
        break;
      case 'ingredients':
        setIngredientsOpen(true);
        break;
      case 'wake-lock':
        void toggleWakeLock();
        break;
      case 'done':
        setFinishOpen(true);
        break;
      default:
        toastInfo('ما فهمت الأمر', 'قل: الخطوة التالية، ابدأ المؤقت، أو المقادير.');
        break;
    }
  };

  const recognition = useSpeechRecognition((transcript) => {
    const action = parseVoiceCommand(transcript);
    handleVoiceAction(action);
  });

  const toggleListening = () => {
    if (recognition.listening || recognition.starting) {
      recognition.stop();
      return;
    }
    if (!recognition.supported) {
      toastWarning('التعرف على الصوت غير مدعوم', 'استخدم أزرار التحكم، وكل شي يشتغل عادي.');
      return;
    }
    if (recognition.permission === 'denied') {
      toastWarning(
        'الميكروفون مرفوض',
        'افتح إعدادات الموقع في المتصفح واسمح بالميكروفون، ثم جرّب مرة ثانية.',
      );
      return;
    }
    recognition.start();
  };

  useEffect(() => {
    if (recognition.error) toastWarning('تعذّر الاستماع', recognition.error);
  }, [recognition.error]);

  const closeCooking = () => {
    // Leaving the cooking screen must silence every session immediately, even
    // before the route unmounts.
    recognition.abort();
    speech.stop();
    stopAllAudio();
    void wakeLock.release();
    navigate(`/recipes/${recipe?.id ?? ''}`);
  };

  const finishCooking = async (saveJournal: boolean) => {
    if (!recipe) return;
    setFinishing(true);
    try {
      if (saveJournal) {
        await addJournalEntry({
          recipeId: recipe.id,
          recipeTitle: recipe.title,
          date: toDateKey(new Date()),
          rating,
          notes,
          whatWorked: '',
          whatFailed: '',
          modifications: '',
        });
        toastSuccess('انحفظت تجربتك في دفتر الطبخ', 'تقدر ترجع لها في أي وقت.');
      }
      await clearProgress(recipe.id);
      // Stop dictation, speech, wake lock and any ringing timer before leaving.
      recognition.abort();
      speech.stop();
      stopAllAudio();
      void wakeLock.release();
      toastSuccess('بالعافية! خلصت الطبخ', 'لا تنسى تشارك الطبق مع العائلة.');
      navigate(`/recipes/${recipe.id}`);
    } catch {
      toastError('تعذّر إنهاء الطبخ', 'جرب مرة ثانية.');
    } finally {
      setFinishing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-line border-t-caramel" />
      </div>
    );
  }

  if (!recipe || !step) {
    return (
      <div className="page-container">
        <EmptyState
          icon={<UtensilsCrossed className="h-7 w-7" />}
          title="ما لقينا الوصفة"
          description="ارجع للوصفات واختر وصفة موجودة."
          action={
            <Link to="/recipes" className="text-sm font-bold text-brand">
              كل الوصفات
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-cream">
      {/* Top bar */}
      <header className="glass-header sticky top-0 z-40 border-b border-line/70">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-3 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={closeCooking}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-ink transition hover:bg-peach/60 dark:hover:bg-elevated"
            aria-label="إغلاق وضع الطبخ"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-bold">{recipe.title}</h1>
            <p className="text-[0.68rem] text-muted">
              خطوة {stepIndex + 1} من {recipe.steps.length}
              {runningCount > 0 ? ` · ${runningCount} مؤقت شغّال` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleReadAloud}
            className={cn(
              'grid h-10 w-10 place-items-center rounded-2xl transition',
              readAloud ? 'bg-peach text-brand dark:bg-elevated' : 'text-muted hover:bg-peach/60 dark:hover:bg-elevated',
            )}
            aria-label={readAloud ? 'إيقاف القراءة التلقائية' : 'تشغيل القراءة التلقائية'}
            aria-pressed={readAloud}
          >
            {readAloud ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={toggleListening}
            className={cn(
              'relative grid h-10 w-10 place-items-center rounded-2xl transition',
              recognition.listening
                ? 'bg-[#B3413A] text-white'
                : recognition.starting
                  ? 'bg-peach text-brand dark:bg-elevated'
                  : 'text-muted hover:bg-peach/60 dark:hover:bg-elevated',
            )}
            aria-label={
              recognition.listening
                ? 'إيقاف الاستماع'
                : recognition.starting
                  ? 'جاري تشغيل الميكروفون'
                  : 'تشغيل المساعد الصوتي'
            }
            aria-pressed={recognition.listening || recognition.starting}
          >
            {recognition.starting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : recognition.listening ? (
              <MicOff className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
            {recognition.listening && (
              <span className="absolute inset-0 animate-ping rounded-2xl border-2 border-[#B3413A]/50" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleListening}
            className="hidden h-10 items-center gap-1.5 rounded-2xl px-2 text-xs font-bold text-muted transition hover:bg-peach/60 sm:flex dark:hover:bg-elevated"
          >
            مساعد
          </button>
        </div>
        <ProgressBar value={percent} className="h-1 rounded-none" label="تقدم خطوات الطبخ" />
        {(recognition.listening || recognition.starting) && (
          <div
            className="mx-auto flex w-full max-w-5xl items-start gap-2 px-3 pb-2 pt-1.5 text-xs sm:px-6"
            aria-live="polite"
          >
            <span className="relative mt-1 flex h-2 w-2 shrink-0" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#B3413A] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#B3413A]" />
            </span>
            <p className="min-w-0 leading-relaxed text-muted">
              <span className="font-bold text-ink">
                {recognition.starting ? 'جاري تشغيل الميكروفون…' : 'يسمعك الآن…'}
              </span>{' '}
              {recognition.interim ? (
                <span className="text-ink">سمعت: {recognition.interim}</span>
              ) : (
                'قل: الخطوة التالية، ابدأ المؤقت، أو المقادير.'
              )}
            </p>
          </div>
        )}
      </header>

      <div className="mx-auto grid w-full max-w-5xl gap-4 px-3 pb-28 pt-4 sm:px-6 lg:grid-cols-[1fr_280px] lg:pb-8">
        <div>
          {/* Step card */}
          <section className="surface-card relative overflow-hidden p-5 sm:p-8">
            <div className="absolute -end-10 -top-10 h-36 w-36 rounded-full bg-peach/40 blur-2xl dark:bg-[#4a3628]/30" />
            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-peach/70 px-3 py-1 text-xs font-bold text-brand dark:bg-elevated dark:text-brand">
                  <Flame className="h-3.5 w-3.5" /> الخطوة {stepIndex + 1}
                </span>
                <div className="flex items-center gap-1">
                  {recipe.steps.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => goTo(index)}
                      className="grid h-6 w-6 place-items-center rounded-full"
                      aria-label={`الانتقال للخطوة ${index + 1}`}
                      aria-current={index === stepIndex ? 'step' : undefined}
                    >
                      <span
                        className={cn(
                          'h-2 rounded-full transition-all',
                          index === stepIndex ? 'w-6 bg-caramel' : completed.has(item.id) ? 'w-2 bg-[#9DB98E]' : 'w-2 bg-line',
                        )}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <p className="cooking-text mt-5 text-ink">{step.text}</p>

              {step.tip && (
                <div className="mt-5 rounded-2xl border border-[#E6D3B3] bg-[#F8EACB]/80 p-3.5 text-sm leading-relaxed text-[#7C5C1E] dark:border-[#4a3d27] dark:bg-[#332b1f] dark:text-[#E7C98C]">
                  💡 {step.tip}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-2">
                {step.timerMinutes ? (
                  activeStepTimer ? (
                    <TimerCard
                      timer={activeStepTimer}
                      now={now}
                      onPause={() => pause(activeStepTimer.id)}
                      onResume={() => start(activeStepTimer.id)}
                      onComplete={() => complete(activeStepTimer.id)}
                      onRemove={() => remove(activeStepTimer.id)}
                    />
                  ) : (
                    <Button onClick={startStepTimer} icon={<Timer className="h-5 w-5" />}>
                      ابدأ مؤقت {step.timerMinutes} دقيقة
                    </Button>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-elevated px-3 py-2 text-xs font-medium text-muted">
                    <Clock3 className="h-4 w-4" /> هذه الخطوة بدون مؤقت
                  </span>
                )}
                <Button
                  variant="secondary"
                  onClick={() => {
                    if (speech.status === 'speaking' || speech.status === 'paused') speech.stop();
                    else speak(step.text);
                  }}
                  disabled={!ttsSupported}
                  icon={speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                >
                  {speaking ? 'إيقاف القراءة' : 'اقرأ الخطوة'}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setReaderOpen(true)}
                  disabled={!ttsSupported}
                  icon={<Volume2 className="h-4 w-4" />}
                >
                  قارئ الخطوة
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setIngredientsOpen(true)}
                  icon={<UtensilsCrossed className="h-4 w-4" />}
                >
                  المقادير
                </Button>
              </div>

              {stepTimers.filter((timer) => timer.id !== activeStepTimer?.id).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {stepTimers
                    .filter((timer) => timer.id !== activeStepTimer?.id)
                    .map((timer) => (
                      <span
                        key={timer.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold"
                      >
                        <Timer className="h-3.5 w-3.5" />
                        {timer.status === 'done' ? 'خلص' : formatTimerDisplay(timer.remainingSeconds)}
                      </span>
                    ))}
                </div>
              )}
            </div>
          </section>

          {/* Navigation */}
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button
              variant="secondary"
              onClick={() => goTo(stepIndex - 1)}
              disabled={stepIndex === 0}
              icon={<ChevronRight className="h-4 w-4" />}
              className="sm:flex-1"
            >
              السابق
            </Button>
            <Button
              onClick={markAndNext}
              icon={stepIndex === recipe.steps.length - 1 ? <CheckCircle2 className="h-5 w-5" /> : <Check className="h-5 w-5" />}
              className="sm:flex-[1.4]"
              size="lg"
            >
              {stepIndex === recipe.steps.length - 1 ? 'خلصت الطبخ' : 'تممت الخطوة، التالي'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => goTo(stepIndex + 1)}
              disabled={stepIndex === recipe.steps.length - 1}
              className="sm:hidden"
            >
              تجاوز
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setVoiceHelpOpen(true)}
            className="mx-auto mt-3 flex items-center gap-1.5 text-xs font-semibold text-muted underline underline-offset-4"
          >
            <Mic className="h-3.5 w-3.5" /> وش أوامر المساعد الصوتي؟
          </button>
        </div>

        {/* Side panel */}
        <aside className="space-y-3">
          <div className="surface-card p-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Sun className="h-4 w-4 text-caramel" /> أدوات الطبخ
            </h2>
            <div className="mt-3 grid gap-2">
              <button
                type="button"
                onClick={() => void toggleWakeLock()}
                disabled={!wakeLock.supported || wakeLock.status === 'requesting'}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-60',
                  wakeLock.active
                    ? 'border-[#9DB98E] bg-[#EEF4E8] text-[#48603A] dark:border-[#4d6642] dark:bg-[#2a3424] dark:text-[#C4D9B4]'
                    : 'border-line hover:border-caramel',
                )}
                aria-pressed={wakeLock.active}
              >
                <span>
                  {wakeLock.status === 'requesting'
                    ? 'جاري تفعيل الشاشة…'
                    : wakeLock.active
                      ? 'الشاشة مفتوحة'
                      : wakeLock.supported
                        ? 'خلّ الشاشة مفتوحة'
                        : 'إبقاء الشاشة غير مدعوم'}
                </span>
                {wakeLock.status === 'requesting' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>
              {!wakeLock.supported && (
                <p className="rounded-lg bg-peach/50 px-2 py-1 text-[0.68rem] leading-relaxed text-muted dark:bg-elevated">
                  متصفحك ما يدعم إبقاء الشاشة مفتوحة. تقدر تمنع القفل من إعدادات الشاشة أو تخلي الجهاز على
                  الشاحن.
                </p>
              )}
              {wakeLock.supported && wakeLock.error && (
                <p className="rounded-lg bg-danger/10 px-2 py-1 text-[0.68rem] leading-relaxed text-danger" role="alert">
                  {wakeLock.error}
                </p>
              )}
              <button
                type="button"
                onClick={() => setIngredientsOpen(true)}
                className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5 text-sm font-semibold transition hover:border-caramel"
              >
                <span>عرض المقادير ({recipe.ingredients.length})</span>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAllAudio();
                  toastInfo('تم إسكات الأصوات', 'تقدر تشغّل المؤقتات من جديد.');
                }}
                className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5 text-sm font-semibold transition hover:border-caramel"
              >
                <span>إسكات كل الأصوات</span>
                <VolumeX className="h-4 w-4" />
              </button>
              <Link
                to={`/recipes/${recipe.id}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5 text-sm font-semibold transition hover:border-caramel"
              >
                <span>تفاصيل الوصفة</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-3 border-t border-line pt-3 text-[0.7rem] leading-relaxed text-muted">
              <p className="flex items-center gap-1.5 font-semibold text-ink">
                <Clock3 className="h-3.5 w-3.5" /> الوقت الكلي
              </p>
              <p className="mt-1">{formatMinutes(recipe.prepMinutes + recipe.cookMinutes)} · {recipe.servings} أفراد</p>
            </div>
          </div>

          <div className="surface-card overflow-hidden">
            <ImageWithFallback src={recipe.image} alt={recipe.title} className="aspect-[4/3] w-full" />
            <div className="p-3">
              <p className="text-xs font-bold">{recipe.title}</p>
              <p className="mt-0.5 line-clamp-2 text-[0.7rem] leading-relaxed text-muted">{recipe.description}</p>
            </div>
          </div>

          {completed.size > 0 && (
            <div className="surface-card p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>الخطوات المكتملة</span>
                <span>{completed.size} / {recipe.steps.length}</span>
              </div>
              <ProgressBar value={(completed.size / recipe.steps.length) * 100} className="mt-2" tone="sage" label="نسبة إنجاز الوصفة" />
            </div>
          )}
        </aside>
      </div>

      {/* Sticky mobile nav */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/97 px-3 pb-[max(env(safe-area-inset-bottom),0.6rem)] pt-2 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(stepIndex - 1)}
            disabled={stepIndex === 0}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-line text-ink disabled:opacity-35"
            aria-label="الخطوة السابقة"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={markAndNext}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-[#fff8ef] dark:text-[#221a13]"
          >
            {stepIndex === recipe.steps.length - 1 ? <CheckCircle2 className="h-5 w-5" /> : <Check className="h-5 w-5" />}
            {stepIndex === recipe.steps.length - 1 ? 'خلصت الطبخ' : 'تممت الخطوة'}
          </button>
          <button
            type="button"
            onClick={toggleListening}
            className={cn(
              'grid h-12 w-12 shrink-0 place-items-center rounded-2xl border transition',
              recognition.listening
                ? 'border-[#B3413A] bg-[#B3413A] text-white'
                : recognition.starting
                  ? 'border-caramel bg-peach text-brand dark:bg-elevated'
                  : 'border-line text-ink',
            )}
            aria-label={recognition.listening ? 'إيقاف المساعد الصوتي' : 'المساعد الصوتي'}
            aria-pressed={recognition.listening || recognition.starting}
          >
            {recognition.starting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : recognition.listening ? (
              <MicOff className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Step reader */}
      <Dialog
        open={readerOpen}
        onClose={() => {
          speech.stop();
          setReaderOpen(false);
        }}
        title={`قارئ الخطوة ${stepIndex + 1}`}
        description="تحكم كامل في القراءة الصوتية: تشغيل، إيقاف مؤقت، متابعة، إيقاف فوري، السرعة والصوت."
        size="md"
      >
        <SpeechPanel
          controller={speech}
          text={[step.text, step.tip].filter(Boolean).join('. ')}
          title={`الخطوة ${stepIndex + 1}`}
          onClose={() => {
            speech.stop();
            setReaderOpen(false);
          }}
        />
      </Dialog>

      {/* Ingredients dialog */}
      <Dialog open={ingredientsOpen} onClose={() => setIngredientsOpen(false)} title="مقادير الوصفة" description={`${recipe.servings} أفراد · ${recipe.ingredients.length} مكوّن`} size="md">
        <ul className="space-y-1">
          {recipe.ingredients.map((ingredient) => (
            <li key={ingredient.id} className="flex items-start gap-2 rounded-xl px-2 py-2 even:bg-elevated/40">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-caramel" />
              <span className="text-sm leading-relaxed">
                <span className="font-bold">{formatAmountWithUnit(ingredient.amount, ingredient.unit)}</span> {ingredient.name}
                {ingredient.note && <span className="block text-[0.7rem] text-muted">{ingredient.note}</span>}
              </span>
            </li>
          ))}
        </ul>
        <Link to={`/recipes/${recipe.id}`} onClick={() => setIngredientsOpen(false)} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-brand">
          <ArrowRight className="h-4 w-4" /> صفحة الوصفة كاملة
        </Link>
      </Dialog>

      {/* Voice help */}
      <Dialog open={voiceHelpOpen} onClose={() => setVoiceHelpOpen(false)} title="المساعد الصوتي" description="اضغط المايك وقل الأمر. يشتغل في المتصفحات اللي تدعم التعرف على الصوت، وبدون إرسال التسجيل لخدماتنا.">
        <div className="rounded-2xl border border-line bg-elevated/50 p-3 text-xs leading-relaxed text-muted">
          ملاحظة: بعض المتصفحات ترسل الصوت لخدمة التعرف التابعة لها. إذا ما تبي هذا، استخدم الأزرار — كل الوظائف متاحة بدون صوت.
        </div>
        <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
          {VOICE_COMMAND_EXAMPLES.map((example) => (
            <li key={example} className="rounded-xl border border-line px-3 py-2 text-sm">
              «{example}»
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center gap-2 text-sm text-muted">
          <Mic className="h-4 w-4" /> {recognition.supported ? 'المتصفح يدعم التعرف على الصوت.' : 'المتصفح لا يدعم التعرف على الصوت — استخدم الأزرار.'}
        </div>
      </Dialog>

      {/* Finish */}
      <Dialog
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        title="خلصت الطبخ؟ بالعافية!"
        description="سجّل تجربتك في دفتر العائلة قبل ما تنسى التفاصيل."
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button onClick={() => void finishCooking(true)} loading={finishing} icon={<CheckCircle2 className="h-4 w-4" />}>
              احفظ التجربة وأنهِ
            </Button>
            <Button variant="secondary" onClick={() => void finishCooking(false)} disabled={finishing}>
              إنهاء بدون تسجيل
            </Button>
            <Button variant="ghost" onClick={() => setFinishOpen(false)} disabled={finishing}>
              رجوع
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-elevated/60 p-3">
            <p className="text-sm font-bold">{recipe.title}</p>
            <p className="mt-0.5 text-xs text-muted">أكملت {completed.size} من {recipe.steps.length} خطوة</p>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">كيف طلعت النتيجة؟</p>
            <StarRating value={rating} onChange={setRating} size="lg" />
          </div>
          <div>
            <label htmlFor="finish-notes" className="mb-1.5 block text-sm font-semibold">
              ملاحظات سريعة (اختياري)
            </label>
            <textarea
              id="finish-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              className="field-base resize-y"
              placeholder="زيدت البهار شوي، والمرق كان كافي…"
            />
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function TimerCard({
  timer,
  now,
  onPause,
  onResume,
  onComplete,
  onRemove,
}: {
  timer: { id: string; status: string; targetEnd: number | null; remainingSeconds: number; durationSeconds: number; name: string };
  now: number;
  onPause: () => void;
  onResume: () => void;
  onComplete: () => void;
  onRemove: () => void;
}) {
  const left =
    timer.status === 'running' && timer.targetEnd
      ? Math.max(0, Math.ceil((timer.targetEnd - now) / 1000))
      : Math.max(0, timer.remainingSeconds);
  const done = timer.status === 'done' || left <= 0;
  const progress = timer.durationSeconds ? ((timer.durationSeconds - left) / timer.durationSeconds) * 100 : 0;

  return (
    <div
      className={cn(
        'flex min-w-[240px] flex-1 items-center gap-3 rounded-2xl border p-3',
        done ? 'border-[#9DB98E] bg-[#EEF4E8] dark:border-[#4d6642] dark:bg-[#2a3424]' : 'border-line bg-surface',
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[0.7rem] font-semibold text-muted">{done ? 'خلص المؤقت' : timer.status === 'paused' ? 'متوقف' : 'مؤقت الخطوة'}</p>
        <p className={cn('text-2xl font-extrabold tabular-nums', done && 'text-[#48603A] dark:text-[#C4D9B4]')} dir="ltr">
          {formatTimerDisplay(left)}
        </p>
        <ProgressBar value={progress} className="mt-1 h-1.5" tone={done ? 'sage' : 'brand'} label="تقدم المؤقت" />
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {done ? (
          <button type="button" onClick={onRemove} className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-peach/50 dark:hover:bg-elevated" aria-label="إزالة المؤقت">
            <X className="h-4 w-4" />
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={timer.status === 'running' ? onPause : onResume}
              className="grid h-9 w-9 place-items-center rounded-xl text-brand hover:bg-peach/50 dark:hover:bg-elevated"
              aria-label={timer.status === 'running' ? 'إيقاف المؤقت' : 'تشغيل المؤقت'}
            >
              {timer.status === 'running' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button type="button" onClick={onComplete} className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-peach/50 dark:hover:bg-elevated" aria-label="إنهاء المؤقت">
              <Check className="h-4 w-4" />
            </button>
            <button type="button" onClick={onRemove} className="grid h-9 w-9 place-items-center rounded-xl text-danger hover:bg-[#F5DBD6]/50 dark:hover:bg-[#3D2825]" aria-label="حذف المؤقت">
              <RotateCcw className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

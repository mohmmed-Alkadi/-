import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  FileJson,
  HardDrive,
  Heart,
  Info,
  Laptop,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
  Users,
  Vibrate,
  Volume2,
  Waves,
} from 'lucide-react';
import { useSettingsStore } from '@/store/settingsStore';import {
  useCollections,
  useJournalEntries,
  useMealPlans,
  useRecipes,
  useShoppingLists,
} from '@/hooks/useLibrary';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { useTimers } from '@/features/timer/TimerProvider';
import { SPEECH_LANGUAGES } from '@/features/voice-assistant/useSpeech';
import {
  isAudioMuted,
  isAudioSupported,
  playPreviewChime,
  setAudioMuted,
} from '@/services/audio';
import { clearAllData } from '@/database/db';
import {
  countBackup,
  createBackup,
  estimateStorage,
  formatBytes,
  parseBackup,
  restoreBackup,
  serializeBackup,
  type StorageEstimate,
} from '@/services/backup';
import { sampleRecipes } from '@/data/recipes';
import type { Preferences, ThemePreference } from '@/types';
import { confirmDialog, toast, toastError, toastInfo, toastSuccess } from '@/store/feedbackStore';
import { downloadBlob, toDateKey, cn } from '@/utils/helpers';
import { normalizeArabic } from '@/utils/arabic';
import { Button } from '@/components/ui/Button';
import { Select, TextInput } from '@/components/ui/Form';
import { Stepper } from '@/components/ui/Stepper';
import { Tabs } from '@/components/ui/Tabs';
import { Badge } from '@/components/ui/Badge';
import { ImageWithFallback } from '@/components/ui/Feedback';

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; description: string; icon: typeof Sun }> = [
  { value: 'light', label: 'فاتح', description: 'نهاري ودافئ', icon: Sun },
  { value: 'dark', label: 'داكن', description: 'مريح للعين ليلاً', icon: Moon },
  { value: 'system', label: 'حسب الجهاز', description: 'يتبع إعداد جهازك', icon: Monitor },
];

const SETTINGS_TABS = [
  { id: 'general', label: 'العام', icon: <Palette className="h-4 w-4" /> },
  { id: 'data', label: 'البيانات والنسخ', icon: <Database className="h-4 w-4" /> },
  { id: 'about', label: 'عن التطبيق', icon: <Info className="h-4 w-4" /> },
];

function SettingsSection({
  icon,
  title,
  description,
  children,
  tone = 'default',
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
  tone?: 'default' | 'danger';
}) {
  return (
    <section
      className={cn(
        'surface-card overflow-hidden',
        tone === 'danger' && 'border-danger/30 dark:border-danger/25',
      )}
    >
      <div className="flex items-start gap-3 border-b border-line/70 p-4 sm:p-5">
        <span
          className={cn(
            'grid h-10 w-10 shrink-0 place-items-center rounded-2xl',
            tone === 'danger'
              ? 'bg-[#F5DBD6] text-[#864036] dark:bg-[#3D2825] dark:text-[#EEB8AD]'
              : 'bg-peach/60 text-brand dark:bg-elevated',
          )}
        >
          {icon}
        </span>
        <div>
          <h2 className="font-display text-lg font-bold">{title}</h2>
          {description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>}
        </div>
      </div>
      <div className="space-y-3 p-4 sm:p-5">{children}</div>
    </section>
  );
}

function ToggleRow({
  icon,
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-line bg-elevated/35 px-3.5 py-3">
      <div className="flex min-w-0 gap-2.5">
        <span className="mt-0.5 text-caramel">{icon}</span>
        <div className="min-w-0">
          <p className="text-sm font-bold">{title}</p>
          <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-1 h-7 w-12 shrink-0 rounded-full border transition',
          checked
            ? 'border-brand bg-brand dark:border-caramel dark:bg-caramel'
            : 'border-line bg-line/70 dark:bg-elevated',
          disabled && 'opacity-50',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
            checked ? 'start-[1.55rem]' : 'start-0.5',
          )}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  useDocumentTitle('الإعدادات');
  const [tab, setTab] = useState('general');

  const theme = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const fontScale = useSettingsStore((state) => state.fontScale);
  const setFontScale = useSettingsStore((state) => state.setFontScale);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const setReducedMotion = useSettingsStore((state) => state.setReducedMotion);
  const sound = useSettingsStore((state) => state.sound);
  const setSound = useSettingsStore((state) => state.setSound);
  const vibration = useSettingsStore((state) => state.vibration);
  const setVibration = useSettingsStore((state) => state.setVibration);
  const defaultServings = useSettingsStore((state) => state.defaultServings);
  const setDefaultServings = useSettingsStore((state) => state.setDefaultServings);
  const hiddenSamples = useSettingsStore((state) => state.hideSampleRecipes);
  const hideSampleRecipe = useSettingsStore((state) => state.hideSampleRecipe);
  const showSampleRecipe = useSettingsStore((state) => state.showSampleRecipe);
  const restoreSampleRecipes = useSettingsStore((state) => state.restoreSampleRecipes);
  const recentlyViewed = useSettingsStore((state) => state.recentlyViewed);
  const pantry = useSettingsStore((state) => state.pantry);
  const onboarded = useSettingsStore((state) => state.onboarded);
  const resetPreferences = useSettingsStore((state) => state.resetPreferences);
  const applyPreferences = useSettingsStore((state) => state.applyPreferences);
  const speechLanguage = useSettingsStore((state) => state.speechLanguage);
  const setSpeechLanguage = useSettingsStore((state) => state.setSpeechLanguage);
  const speechRate = useSettingsStore((state) => state.speechRate);
  const setSpeechRate = useSettingsStore((state) => state.setSpeechRate);
  const speechVoice = useSettingsStore((state) => state.speechVoice);
  const setSpeechVoice = useSettingsStore((state) => state.setSpeechVoice);

  const recipes = useRecipes();
  const journal = useJournalEntries();
  const shoppingLists = useShoppingLists();
  const mealPlans = useMealPlans();
  const collections = useCollections();

  const { notificationState: timerNotificationState, requestNotificationPermission } = useTimers();
  const [permission, setPermission] = useState(timerNotificationState);
  const { canInstall, installed, installing, install, isIos } = useInstallPrompt();

  const [storage, setStorage] = useState<StorageEstimate | null>(null);
  const [storageLoading, setStorageLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [clearingData, setClearingData] = useState(false);
  const [sampleQuery, setSampleQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [ttsVoices, setTtsVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [effectsMuted, setEffectsMutedState] = useState(false);
  const [audioSupported, setAudioSupported] = useState(false);
  const [sttSupported, setSttSupported] = useState(false);

  useEffect(() => {
    setEffectsMutedState(isAudioMuted());
    setAudioSupported(isAudioSupported());
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    setSttSupported(Boolean(win.SpeechRecognition ?? win.webkitSpeechRecognition));
  }, []);

  // Voice lists load asynchronously in Chrome/Edge; listen for `voiceschanged`.
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    setTtsSupported(true);
    const synth = window.speechSynthesis;
    const load = () => setTtsVoices(synth.getVoices());
    load();
    synth.addEventListener?.('voiceschanged', load);
    return () => synth.removeEventListener?.('voiceschanged', load);
  }, []);

  const familyRecipes = useMemo(() => recipes.filter((recipe) => !recipe.isSample), [recipes]);

  const filteredSamples = useMemo(() => {
    const q = normalizeArabic(sampleQuery);
    if (!q) return sampleRecipes;
    return sampleRecipes.filter(
      (recipe) =>
        normalizeArabic(recipe.title).includes(q) || normalizeArabic(recipe.description).includes(q),
    );
  }, [sampleQuery]);

  const refreshStorage = async () => {
    setStorageLoading(true);
    try {
      setStorage(await estimateStorage());
    } finally {
      setStorageLoading(false);
    }
  };

  useEffect(() => {
    void refreshStorage();
  }, []);

  const preferencesSnapshot = (): Partial<Preferences> => ({
    theme,
    fontScale,
    reducedMotion,
    sound,
    vibration,
    defaultServings,
    hideSampleRecipes: hiddenSamples,
    recentlyViewed,
    pantry,
    onboarded,
    speechLanguage,
    speechRate,
    speechVoice,
  });

  const handleExport = async () => {
    setExporting(true);
    try {
      const backup = await createBackup(preferencesSnapshot());
      const counts = countBackup(backup);
      downloadBlob(
        new Blob([serializeBackup(backup)], { type: 'application/json' }),
        `fazat-akhook-backup-${toDateKey(new Date())}.json`,
      );
      toastSuccess(
        'جهّزنا النسخة الاحتياطية',
        `${counts.recipes} وصفة عائلية، ${counts.journal} تدوينة، و${counts.shoppingLists} قائمة تسوق.`,
      );
    } catch {
      toastError('تعذّر إنشاء النسخة الاحتياطية');
    } finally {
      setExporting(false);
    }
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      toastError('الملف كبير جداً', 'الحد الأقصى ٢٥ ميجابايت. تأكد أنه ملف النسخة الاحتياطية الصحيح.');
      return;
    }
    setImporting(true);
    try {
      const parsed = parseBackup(await file.text());
      if (!parsed.ok || !parsed.backup) {
        toastError('الملف غير صالح', parsed.error ?? 'تأكد أن الملف نسخة احتياطية من فزعة أخوك.');
        return;
      }
      const counts = countBackup(parsed.backup);
      const ok = await confirmDialog({
        title: 'استعادة النسخة الاحتياطية؟',
        description: `بنستبدل كل بيانات العائلة الحالية بـ: ${counts.recipes} وصفة، ${counts.journal} تدوينة، ${counts.shoppingLists} قائمة تسوق، ${counts.mealPlans} خطة أسبوع، و${counts.collections} كتاب. العملية ما تنفع التراجع عنها.`,
        confirmLabel: 'استعادة النسخة',
        tone: 'danger',
      });
      if (!ok) return;
      await restoreBackup(parsed.backup);
      if (parsed.backup.preferences) applyPreferences(parsed.backup.preferences);
      toastSuccess('رجعت البيانات', 'كل الوصفات والتدوينات والقوائم صارت من النسخة الاحتياطية.');
      await refreshStorage();
    } catch {
      toastError('تعذّرت الاستعادة', 'تأكد أن الملف سليم وجرّب مرة ثانية.');
    } finally {
      setImporting(false);
    }
  };

  const handleClearData = async () => {
    const ok = await confirmDialog({
      title: 'حذف كل بيانات العائلة؟',
      description:
        'بنحذف الوصفات العائلية، المفضلة، دفتر الطبخ، الملاحظات، قوائم التسوق، خطط الأسبوع، والكتب. الوصفات الأساسية تبقى. ما ينفع التراجع — سوّ نسخة احتياطية أولاً إذا تحتاجها.',
      confirmLabel: 'احذف كل البيانات',
      tone: 'danger',
    });
    if (!ok) return;
    setClearingData(true);
    try {
      await clearAllData();
      toastSuccess('انحذفت بيانات العائلة', 'المطبخ رجع نظيف، والوصفات الأساسية ما زالت موجودة.');
      await refreshStorage();
    } catch {
      toastError('تعذّر حذف البيانات');
    } finally {
      setClearingData(false);
    }
  };

  const handleResetPreferences = async () => {
    const ok = await confirmDialog({
      title: 'إعادة ضبط التفضيلات؟',
      description:
        'بنرجع المظهر والخط والأصوات والحجم الافتراضي، وبنمسح مطبخك وقائمة «شفتها قريب» والوصفات المخفية. بيانات الوصفات والدفتر ما تتأثر.',
      confirmLabel: 'أعد الضبط',
    });
    if (!ok) return;
    resetPreferences();
    toastSuccess('رجعت التفضيلات الافتراضية');
  };

  const toggleSample = (id: string, visible: boolean) => {
    if (visible) {
      showSampleRecipe(id);
      toastSuccess('رجعت الوصفة للتصفح');
      return;
    }
    hideSampleRecipe(id);
    toast('أخفينا الوصفة', {
      tone: 'info',
      description: 'تقدر ترجعها من نفس المكان في أي وقت.',
      action: { label: 'تراجع', onClick: () => showSampleRecipe(id) },
    });
  };

  const handleInstall = async () => {
    const accepted = await install();
    if (accepted) toastSuccess('تم تثبيت التطبيق', 'بتلاقي فزعة أخوك مع تطبيقاتك.');
    else if (!canInstall) {
      toastInfo('التثبيت من المتصفح', 'من قائمة المتصفح اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».');
    }
  };

  const permissionLabel =
    permission === 'granted'
      ? 'مفعّلة'
      : permission === 'denied'
        ? 'مرفوضة من المتصفح'
        : permission === 'unsupported'
          ? 'غير مدعومة'
          : 'غير مفعّلة بعد';

  return (
    <div className="page-container max-w-5xl">
      <div className="rounded-[2rem] border border-line bg-[linear-gradient(135deg,#EEE5CF,#FFF8EF_55%,#E3EBD8)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#34301f,#191714_55%,#23271f)]">
        <Badge tone="brand" className="gap-1.5">
          <Sparkles className="h-3.5 w-3.5" /> على ذوقك
        </Badge>
        <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">إعدادات فزعة أخوك</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          خلك مرتاح: ظبّط المظهر والصوت، احفظ نسخة من بيانات العائلة، وتعرّف على كيفية حماية خصوصيتك.
        </p>
      </div>

      <div className="mt-5">
        <Tabs items={SETTINGS_TABS} value={tab} onChange={setTab} variant="pills" ariaLabel="أقسام الإعدادات" />
      </div>

      {tab === 'general' && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <SettingsSection
            icon={<Palette className="h-5 w-5" />}
            title="المظهر"
            description="اختر الوضع اللي يريحك. التغيير يطبق فوراً على كل الصفحات."
          >
            <div className="grid grid-cols-3 gap-2">
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = theme === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setTheme(option.value)}
                    aria-pressed={active}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition',
                      active
                        ? 'border-brand bg-peach/50 text-brand dark:border-caramel dark:bg-elevated'
                        : 'border-line bg-elevated/30 text-ink hover:border-caramel',
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-xs font-bold">{option.label}</span>
                    <span className="text-[0.62rem] leading-tight text-muted">{option.description}</span>
                    {active && <Check className="h-3.5 w-3.5 text-brand dark:text-caramel" />}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-line bg-elevated/35 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-bold">
                  <Type className="h-4 w-4 text-caramel" /> حجم الخط
                </p>
                <span className="text-xs font-bold text-caramel">{Math.round(fontScale * 100)}٪</span>
              </div>
              <input
                type="range"
                min={0.85}
                max={1.25}
                step={0.05}
                value={fontScale}
                onChange={(event) => setFontScale(Number(event.target.value))}
                className="mt-3 w-full accent-[#70452E] dark:accent-[#d3a77b]"
                aria-label="حجم الخط"
              />
              <div className="mt-2 flex items-center justify-between text-[0.65rem] text-muted">
                <span>أصغر</span>
                <span className="rounded-lg border border-line bg-surface px-2 py-0.5 text-ink">أبغى وصفة سريعة اليوم</span>
                <span>أكبر</span>
              </div>
            </div>
          </SettingsSection>

          <SettingsSection
            icon={<Bell className="h-5 w-5" />}
            title="التنبيهات والحركة"
            description="هذي الإعدادات تتحكم في صوت المؤقت واهتزاز الجوال."
          >
            <ToggleRow
              icon={<Volume2 className="h-4 w-4" />}
              title="صوت المؤقت"
              description="نغمة لطيفة لما يخلص المؤقت."
              checked={sound}
              onChange={setSound}
            />
            <ToggleRow
              icon={<Vibrate className="h-4 w-4" />}
              title="الاهتزاز"
              description="اهتزاز قصير مع انتهاء المؤقت، إذا كان جهازك يدعمه."
              checked={vibration}
              onChange={setVibration}
            />
            <ToggleRow
              icon={<Waves className="h-4 w-4" />}
              title="تقليل الحركة"
              description="يوقف الانتقالات والحركات الزائدة. مناسب إذا كنت حساس للحركة."
              checked={reducedMotion}
              onChange={setReducedMotion}
            />

            <div className="rounded-2xl border border-line bg-elevated/35 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="flex items-center gap-2 text-sm font-bold">
                    <Bell className="h-4 w-4 text-caramel" /> إشعارات المتصفح
                  </p>
                  <p className="mt-0.5 text-[0.72rem] text-muted">تنبيه لما يخلص المؤقت حتى لو كنت في تبويب ثاني.</p>
                </div>
                <Badge tone={permission === 'granted' ? 'success' : permission === 'denied' ? 'danger' : 'neutral'}>
                  {permissionLabel}
                </Badge>
              </div>
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                disabled={permission === 'granted' || permission === 'unsupported' || permission === 'denied'}
                onClick={async () => {
                  await requestNotificationPermission();
                  if (typeof window !== 'undefined' && 'Notification' in window) setPermission(Notification.permission);
                }}
              >
                {permission === 'granted' ? 'الإشعارات مفعّلة' : 'فعّل الإشعارات'}
              </Button>
              <p className="mt-2 text-[0.65rem] leading-relaxed text-muted">
                إذا كانت مرفوضة، افتح إعدادات الموقع في المتصفح واسمح بالإشعارات. التطبيق لا يرسل أي إشعارات تسويقية.
              </p>
            </div>
          </SettingsSection>

          <SettingsSection
            icon={<Volume2 className="h-5 w-5" />}
            title="الصوت والقراءة"
            description="كتم أصوات الواجهة، وضبط لغة الإملاء وسرعة القراءة الصوتية. نغمة المؤقت تبقى تعمل حتى لو كتمت أصوات الواجهة."
          >
            <ToggleRow
              icon={<Volume2 className="h-4 w-4" />}
              title="كتم أصوات الواجهة"
              description="يوقف نغمات الأزرار والمعاينة فقط. تنبيه المؤقت ضروري ويظل مسموعاً."
              checked={effectsMuted}
              onChange={(value) => {
                setAudioMuted(value);
                setEffectsMutedState(value);
              }}
              disabled={!audioSupported}
            />
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-elevated/35 px-3.5 py-3">
              <Button
                size="sm"
                variant="secondary"
                disabled={!audioSupported || effectsMuted}
                onClick={() => {
                  const played = playPreviewChime();
                  if (played) toastSuccess('نغمة المعاينة', 'هذا مستوى الصوت التقريبي.');
                  else toastInfo('ما قدرنا تشغيل الصوت', 'تأكد أن المتصفح يسمح بالصوت.');
                }}
                icon={<Volume2 className="h-3.5 w-3.5" />}
              >
                جرّب نغمة
              </Button>
              <p className="text-[0.7rem] text-muted">
                {!audioSupported
                  ? 'متصفحك ما يدعم Web Audio، فما فيه نغمات.'
                  : effectsMuted
                    ? 'أصوات الواجهة مكتومة حالياً.'
                    : 'الصوت يشتغل بعد أول لمسة على الصفحة حسب سياسة المتصفح.'}
              </p>
            </div>

            <div className="grid gap-3 rounded-2xl border border-line bg-elevated/35 p-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="speech-language" className="mb-1.5 block text-sm font-bold">
                  لغة الإملاء والقراءة
                </label>
                <Select
                  id="speech-language"
                  value={speechLanguage}
                  onChange={(event) => setSpeechLanguage(event.target.value)}
                >
                  {SPEECH_LANGUAGES.map((language) => (
                    <option key={language.value} value={language.value}>
                      {language.label}
                    </option>
                  ))}
                </Select>
                <p className="mt-1 text-[0.65rem] leading-relaxed text-muted">
                  {sttSupported
                    ? 'الإملاء الصوتي متاح في هذا المتصفح، ويحتاج اتصالاً بالإنترنت في أغلب المتصفحات.'
                    : 'الإملاء الصوتي غير مدعوم في هذا المتصفح؛ الكتابة اليدوية تعمل كالمعتاد.'}
                </p>
              </div>
              <div>
                <label htmlFor="speech-rate" className="mb-1.5 block text-sm font-bold">
                  سرعة القراءة: {speechRate.toFixed(2)}×
                </label>
                <input
                  id="speech-rate"
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.05}
                  value={speechRate}
                  onChange={(event) => setSpeechRate(Number(event.target.value))}
                  className="w-full accent-brand"
                />
                <p className="mt-1 text-[0.65rem] text-muted">من ٠٫٥× (بطيء) إلى ١٫٥× (سريع).</p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="speech-voice" className="mb-1.5 block text-sm font-bold">
                  صوت القراءة
                </label>
                <Select
                  id="speech-voice"
                  value={speechVoice}
                  onChange={(event) => setSpeechVoice(event.target.value)}
                  disabled={!ttsSupported}
                >
                  <option value="">
                    {ttsSupported ? 'تلقائي — أفضل صوت للغة المختارة' : 'القراءة الصوتية غير مدعومة'}
                  </option>
                  {ttsVoices.map((voice) => (
                    <option key={`${voice.name}-${voice.lang}`} value={voice.name}>
                      {voice.name} — {voice.lang}
                    </option>
                  ))}
                </Select>
                <p className="mt-1 text-[0.65rem] leading-relaxed text-muted">
                  {ttsSupported
                    ? 'الأصوات تأتي من نظام جهازك وتختلف بين المتصفحات. إذا ما سمعت صوتاً، جرّب صوتاً آخر أو ثبّت حزمة اللغة من إعدادات النظام.'
                    : 'القراءة الصوتية غير مدعومة في هذا المتصفح. باقي الميزات تعمل بدونها.'}
                </p>
              </div>
            </div>
          </SettingsSection>

          <SettingsSection
            icon={<Users className="h-5 w-5" />}
            title="الكمية الافتراضية"
            description="نستخدم هذا العدد لما تفتح وصفة جديدة وتضبط مقياس المقادير."
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-elevated/35 p-3.5">
              <div>
                <p className="text-sm font-bold">عدد الأفراد</p>
                <p className="mt-0.5 text-[0.72rem] text-muted">من ١ إلى ٢٤ فرد. تقدر تغيره داخل أي وصفة.</p>
              </div>
              <Stepper
                value={defaultServings}
                onChange={setDefaultServings}
                min={1}
                max={24}
                suffix="أفراد"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[2, 4, 6, 8].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDefaultServings(value)}
                  className="chip min-h-9 px-3 py-1 text-xs"
                  data-active={defaultServings === value}
                >
                  {value} أفراد
                </button>
              ))}
            </div>
          </SettingsSection>

          <SettingsSection
            icon={<Smartphone className="h-5 w-5" />}
            title="تثبيت التطبيق"
            description="ثبّت فزعة أخوك على شاشتك الرئيسية، واشتغل بدون إنترنت."
          >
            <div className="rounded-2xl border border-line bg-elevated/35 p-3.5">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 text-caramel">
                  <Laptop className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold">{installed ? 'التطبيق مثبّت' : 'تثبيت سريع'}</p>
                  <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted">
                    {installed
                      ? 'تفتحه من شاشتك الرئيسية مثل أي تطبيق، وتقدر تتصفح وصفاتك بدون إنترنت.'
                      : isIos
                        ? 'على الآيفون: افتح Safari، اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».'
                        : 'من قائمة المتصفح، اختار «تثبيت التطبيق» أو «تثبيت فزعة أخوك». إذا ما ظهر الخيار، جرّب Chrome أو Edge.'}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                className="mt-3"
                loading={installing}
                disabled={installed || !canInstall}
                onClick={() => void handleInstall()}
                icon={<Download className="h-4 w-4" />}
              >
                {installed ? 'مثبّت بالفعل' : canInstall ? 'ثبّت التطبيق' : 'التثبيت من قائمة المتصفح'}
              </Button>
            </div>
            <div className="rounded-xl bg-peach/35 px-3 py-2 text-[0.66rem] leading-relaxed text-muted dark:bg-elevated">
              التثبيت لا يرفع بياناتك لأي مكان. كل شي يبقى في ذاكرة جهازك.
            </div>
          </SettingsSection>

          <SettingsSection
            icon={<EyeOff className="h-5 w-5" />}
            title="إدارة الوصفات الأساسية"
            description={`عندك ${sampleRecipes.length} وصفة أساسية، منها ${hiddenSamples.length} مخفية. الإخفاء ما يحذف الوصفة.`}
            tone="default"
          >
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[10rem] flex-1">
                <Type className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <TextInput
                  value={sampleQuery}
                  onChange={(event) => setSampleQuery(event.target.value)}
                  placeholder="ابحث في الوصفات الأساسية…"
                  className="h-10 min-h-10 ps-9 py-1 text-sm"
                  aria-label="البحث في الوصفات الأساسية"
                />
              </div>
              <Button
                size="sm"
                variant="secondary"
                disabled={hiddenSamples.length === 0}
                onClick={() => {
                  restoreSampleRecipes();
                  toastSuccess('رجعت كل الوصفات الأساسية');
                }}
                icon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                إرجاع الكل
              </Button>
            </div>

            <div className="max-h-72 space-y-1.5 overflow-y-auto pe-1">
              {filteredSamples.map((recipe) => {
                const visible = !hiddenSamples.includes(recipe.id);
                return (
                  <div
                    key={recipe.id}
                    className="flex items-center gap-2.5 rounded-xl border border-line/70 bg-elevated/30 p-2"
                  >
                    <ImageWithFallback
                      src={recipe.image}
                      alt={recipe.title}
                      className="h-11 w-11 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className={cn('truncate text-sm font-semibold', !visible && 'text-muted line-through')}>
                        {recipe.title}
                      </p>
                      <p className="text-[0.65rem] text-muted">{visible ? 'ظاهرة في التصفح والبحث' : 'مخفية'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSample(recipe.id, !visible)}
                      aria-pressed={!visible}
                      aria-label={visible ? `إخفاء ${recipe.title}` : `إرجاع ${recipe.title}`}
                      className={cn(
                        'inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[0.68rem] font-bold transition',
                        visible
                          ? 'bg-surface text-muted hover:text-danger'
                          : 'bg-peach/60 text-brand hover:bg-peach dark:bg-elevated dark:text-brand',
                      )}
                    >
                      {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {visible ? 'إخفاء' : 'إرجاع'}
                    </button>
                  </div>
                );
              })}
              {filteredSamples.length === 0 && (
                <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
                  ما فيه وصفة أساسية بهذا البحث.
                </p>
              )}
            </div>
          </SettingsSection>
        </div>
      )}

      {tab === 'data' && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="surface-card p-3.5">
              <p className="text-[0.7rem] text-muted">وصفات العائلة</p>
              <p className="mt-0.5 text-2xl font-extrabold">{familyRecipes.length}</p>
            </div>
            <div className="surface-card p-3.5">
              <p className="text-[0.7rem] text-muted">تدوينات الدفتر</p>
              <p className="mt-0.5 text-2xl font-extrabold">{journal?.length ?? 0}</p>
            </div>
            <div className="surface-card p-3.5">
              <p className="text-[0.7rem] text-muted">قوائم التسوق</p>
              <p className="mt-0.5 text-2xl font-extrabold">{shoppingLists?.length ?? 0}</p>
            </div>
            <div className="surface-card p-3.5">
              <p className="text-[0.7rem] text-muted">خطط وكتب</p>
              <p className="mt-0.5 text-2xl font-extrabold">
                {(mealPlans?.length ?? 0) + (collections?.length ?? 0)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <SettingsSection
              icon={<Download className="h-5 w-5" />}
              title="نسخة احتياطية كاملة"
              description="ملف JSON واحد فيه وصفاتك، مفضلتك، دفترك، قوائمك، خططك، وكتبك — مع تفضيلاتك."
            >
              <div className="rounded-2xl border border-[#C8D7BE] bg-[#F1F6EC] p-3.5 text-xs leading-relaxed text-[#4c5c44] dark:border-[#41543a] dark:bg-[#293326] dark:text-[#c4d3bc]">
                <p className="flex items-center gap-1.5 font-bold">
                  <ShieldCheck className="h-4 w-4" /> نصيحة مهمة
                </p>
                <p className="mt-1">
                  نزّل نسخة قبل ما تغيّر الجهاز أو تمسح بيانات المتصفح. الملف ينفتح في أي محرر نصوص، وبياناتك ما ترفع لأي سيرفر.
                </p>
              </div>
              <Button
                fullWidth
                loading={exporting}
                onClick={() => void handleExport()}
                icon={<Download className="h-4 w-4" />}
              >
                نزّل النسخة الاحتياطية
              </Button>
              <p className="text-[0.68rem] leading-relaxed text-muted">
                الصور المرفوعة في الدفتر أو الوصفات تكون داخل الملف. إذا كان عندك صور كثيرة، الملف يكبر — احفظه في مكان آمن.
              </p>
            </SettingsSection>

            <SettingsSection
              icon={<Upload className="h-5 w-5" />}
              title="استعادة نسخة"
              description="اختر ملف النسخة الاحتياطية. بنتحقق منه قبل ما نلمس بياناتك الحالية."
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(event) => void handleFile(event)}
                className="hidden"
                aria-label="اختيار ملف النسخة الاحتياطية"
              />
              <div className="rounded-2xl border border-dashed border-line bg-elevated/30 p-4 text-center">
                <FileJson className="mx-auto h-8 w-8 text-caramel" />
                <p className="mt-2 text-sm font-bold">ملف JSON من فزعة أخوك</p>
                <p className="mt-0.5 text-[0.7rem] text-muted">الحد الأقصى ٢٥ ميجابايت</p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-3"
                  loading={importing}
                  onClick={() => fileInputRef.current?.click()}
                  icon={<Upload className="h-3.5 w-3.5" />}
                >
                  اختر ملف النسخة
                </Button>
              </div>
              <p className="text-[0.68rem] leading-relaxed text-muted">
                الاستعادة تستبدل كل بيانات العائلة الحالية. الوصفات الأساسية نفسها ما تتأثر. بنسألك تأكيد قبل التنفيذ.
              </p>
            </SettingsSection>
          </div>

          <SettingsSection
            icon={<HardDrive className="h-5 w-5" />}
            title="مساحة التخزين"
            description="التقدير من المتصفح، وقد يختلف عن المساحة الفعلية على القرص."
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-elevated/35 p-3.5">
              <div>
                <p className="text-sm font-bold">{storage ? `${formatBytes(storage.usage)} مستخدمة` : 'جاري الحساب…'}</p>
                <p className="mt-0.5 text-[0.72rem] text-muted">
                  {storage?.supported
                    ? `من أصل ${formatBytes(storage.quota)} متاحة لهذا الموقع تقريباً.`
                    : 'المتصفح ما يعطينا تقدير المساحة. بياناتك محفوظة محلياً على أي حال.'}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                loading={storageLoading}
                onClick={() => void refreshStorage()}
                icon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                حدّث التقدير
              </Button>
            </div>
            {storage?.supported && (
              <div className="h-2 overflow-hidden rounded-full bg-line/70">
                <div
                  className="h-full rounded-full bg-caramel transition-[width] duration-500"
                  style={{ width: `${Math.max(2, storage.percent)}%` }}
                />
              </div>
            )}
            {storage?.supported && (
              <p className="text-[0.68rem] text-muted">
                حوالي {Math.round(storage.percent)}٪ من المساحة المتاحة. الصور المرفوعة هي أكبر مستهلك عادةً.
              </p>
            )}
          </SettingsSection>

          <SettingsSection
            icon={<AlertTriangle className="h-5 w-5" />}
            title="منطقة الخطر"
            description="هذي العمليات ما تنفع التراجع. سوّ نسخة احتياطية قبلها."
            tone="danger"
          >
            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-elevated/35 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold">حذف بيانات العائلة</p>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted">
                  الوصفات العائلية، الدفتر، المفضلة، التسوق، الخطط، والكتب. الوصفات الأساسية تبقى.
                </p>
              </div>
              <Button
                size="sm"
                variant="danger"
                loading={clearingData}
                onClick={() => void handleClearData()}
                icon={<Trash2 className="h-3.5 w-3.5" />}
                className="shrink-0"
              >
                احذف البيانات
              </Button>
            </div>
            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-elevated/35 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold">إعادة ضبط التفضيلات</p>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted">
                  المظهر، الخط، الصوت، الاهتزاز، مطبخك، والوصفات المخفية — بدون المساس بوصفاتك وتدويناتك.
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void handleResetPreferences()}
                icon={<RotateCcw className="h-3.5 w-3.5" />}
                className="shrink-0"
              >
                أعد الضبط
              </Button>
            </div>
          </SettingsSection>
        </div>
      )}

      {tab === 'about' && (
        <div className="mt-4 space-y-4">
          <div className="surface-card overflow-hidden">
            <div className="bg-[linear-gradient(135deg,#FBEADB,#FFF8EF_55%,#E3EBD8)] p-5 dark:bg-[linear-gradient(135deg,#2c231d,#191714_55%,#23271f)]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand text-[#fff8ef] dark:bg-[#d3a77b] dark:text-[#221a13]">
                  <BookOpen className="h-7 w-7" />
                </span>
                <div>
                  <h2 className="font-display text-2xl font-extrabold">فزعة أخوك</h2>
                  <p className="text-sm text-muted">مساعد الطبخ العائلي — الإصدار ١.٠.٠</p>
                </div>
              </div>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
                صُنع عشان يجمع وصفات العائلة في مكان واحد، ويعطيك فزعة وقت الحاجة: مؤقتات، حلول مطبخية،
                بدائل مكوّنات، دفتر تجارب، وخطة أسبوع. كل شي يشتغل على جهازك.
              </p>
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-5">
              <div className="rounded-2xl border border-line bg-elevated/35 p-3.5">
                <ShieldCheck className="h-5 w-5 text-[#48603A] dark:text-[#C4D9B4]" />
                <p className="mt-2 text-sm font-bold">خصوصية كاملة</p>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted">
                  لا حسابات، لا سحابة، ولا تحليلات. بياناتك في IndexedDB على جهازك، والتفضيلات في المتصفح.
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-elevated/35 p-3.5">
                <WifiOffIcon />
                <p className="mt-2 text-sm font-bold">يشتغل بدون إنترنت</p>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted">
                  بعد أول زيارة، التطبيق ووصفاته وصوره المحفوظة تبقى متاحة حتى لو انقطع الاتصال.
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-elevated/35 p-3.5">
                <Heart className="h-5 w-5 text-[#B3413A] dark:text-[#EEB8AD]" />
                <p className="mt-2 text-sm font-bold">مصنوع للعائلة</p>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted">
                  المشاركة والطباعة والنسخ الاحتياطي كلها متاحة بدون اشتراك أو خدمات مدفوعة.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <SettingsSection
              icon={<Camera className="h-5 w-5" />}
              title="الصور والحقوق"
              description="شفافية كاملة عن المحتوى البصري."
            >
              <ul className="space-y-2 text-xs leading-relaxed text-muted">
                <li className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#48603A] dark:text-[#C4D9B4]" />
                  <span>
                    صور الأطباق في الوصفات الأساسية صور توضيحية من Unsplash، وليست صوراً فعلية للأطباق. نستخدمها
                    لتوضيح شكل الطبق، وقد تختلف عن النتيجة النهائية.
                  </span>
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#48603A] dark:text-[#C4D9B4]" />
                  <span>
                    خطوط Cairo و Tajawal مستضافة محلياً ومرخّصة بترخيص SIL Open Font License.
                  </span>
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#48603A] dark:text-[#C4D9B4]" />
                  <span>
                    الوصفات الأساسية وحلول فزعة المطبخ محتوى تحريري أُعد لهذا التطبيق، والإرشادات الغذائية أو
                    المطابقة تقريبية وليست استشارة طبية.
                  </span>
                </li>
              </ul>
            </SettingsSection>

            <SettingsSection
              icon={<Type className="h-5 w-5" />}
              title="اختصارات ونصائح"
              description="حركات صغيرة توفّر وقتك في المطبخ."
            >
              <ul className="space-y-2 text-xs leading-relaxed text-muted">
                <li className="flex items-center justify-between gap-3 rounded-xl bg-elevated/35 px-3 py-2">
                  <span>البحث السريع من أي صفحة</span>
                  <span className="whitespace-nowrap rounded border border-line bg-surface px-1.5 py-0.5 font-sans text-[0.65rem]">
                    Ctrl + K
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3 rounded-xl bg-elevated/35 px-3 py-2">
                  <span>إضافة مكوّنات مطبخك</span>
                  <Link to="/pantry" className="inline-flex items-center gap-1 font-bold text-brand">
                    مطبخي <ArrowLeft className="h-3 w-3" />
                  </Link>
                </li>
                <li className="flex items-center justify-between gap-3 rounded-xl bg-elevated/35 px-3 py-2">
                  <span>تصدير كتاب العائلة PDF</span>
                  <Link to="/cookbook" className="inline-flex items-center gap-1 font-bold text-brand">
                    الكتاب <ArrowLeft className="h-3 w-3" />
                  </Link>
                </li>
                <li className="flex items-center justify-between gap-3 rounded-xl bg-elevated/35 px-3 py-2">
                  <span>مراجعة تجارب العائلة</span>
                  <Link to="/journal" className="inline-flex items-center gap-1 font-bold text-brand">
                    الدفتر <ArrowLeft className="h-3 w-3" />
                  </Link>
                </li>
              </ul>
            </SettingsSection>
          </div>

          <SettingsSection
            icon={<Info className="h-5 w-5" />}
            title="تنبيهات مهمة"
            description="اقرأها قبل الاعتماد على التطبيق في أمور حساسة."
          >
            <ul className="space-y-2 text-xs leading-relaxed text-muted">
              <li className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#A66A1F] dark:text-[#E0B46F]" />
                <span>
                  حلول فزعة المطبخ إرشادات عامة، وليست ضماناً. أي طعام فيه شك في النضج أو التخزين أو السلامة،
                  التخلص منه هو الخيار الآمن.
                </span>
              </li>
              <li className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#A66A1F] dark:text-[#E0B46F]" />
                <span>
                  تحويلات الوزن والحجم تقديرية وتعتمد على كثافة المكوّن وطريقة القياس. استخدم ميزان مطبخ عند
                  الدقة، خصوصاً في المخبوزات.
                </span>
              </li>
              <li className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#A66A1F] dark:text-[#E0B46F]" />
                <span>
                  إشعارات المتصفح قد تتأخر أو ما تظهر إذا كان التطبيق مغلقاً تماماً. المؤقت داخل التطبيق
                  يعتمد على وقت الجهاز.
                </span>
              </li>
            </ul>
          </SettingsSection>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-elevated/40 px-4 py-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[#48603A] dark:text-[#C4D9B4]" />
          بياناتك تبقى عندك — تقدر تطلب من المتصفح حذفها في أي وقت.
        </span>
        <Link to="/" className="inline-flex items-center gap-1 font-bold text-brand">
          الرئيسية <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function WifiOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#48603A] dark:text-[#C4D9B4]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M2 8.82a15 15 0 0 1 20 0" />
      <path d="M5 12.86a10 10 0 0 1 14 0" />
      <path d="M8.5 16.9a5 5 0 0 1 7 0" />
      <line x1="12" y1="20" x2="12.01" y2="20" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

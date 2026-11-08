import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Preferences, ThemePreference } from '@/types';
import { unique } from '@/utils/helpers';
import { safeStorage } from '@/utils/safeStorage';

const DEFAULT_PREFERENCES: Preferences = {
  theme: 'system',
  fontScale: 1,
  reducedMotion: false,
  sound: true,
  vibration: true,
  defaultServings: 4,
  hideSampleRecipes: [],
  recentlyViewed: [],
  pantry: [],
  onboarded: false,
  speechLanguage: 'ar-SA',
  speechRate: 0.92,
  speechVoice: '',
};

interface SettingsStore extends Preferences {
  setTheme: (theme: ThemePreference) => void;
  setFontScale: (scale: number) => void;
  setReducedMotion: (value: boolean) => void;
  setSound: (value: boolean) => void;
  setVibration: (value: boolean) => void;
  setDefaultServings: (value: number) => void;
  hideSampleRecipe: (id: string) => void;
  showSampleRecipe: (id: string) => void;
  restoreSampleRecipes: () => void;
  setPantry: (items: string[]) => void;
  addPantryItem: (item: string) => void;
  removePantryItem: (item: string) => void;
  recordRecipeView: (id: string) => void;
  setOnboarded: (value: boolean) => void;
  setSpeechLanguage: (value: string) => void;
  setSpeechRate: (value: number) => void;
  setSpeechVoice: (value: string) => void;
  resetPreferences: () => void;
  applyPreferences: (prefs: Partial<Preferences>) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      setTheme: (theme) => set({ theme }),
      setFontScale: (fontScale) => set({ fontScale: Math.min(1.25, Math.max(0.85, fontScale)) }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setSound: (sound) => set({ sound }),
      setVibration: (vibration) => set({ vibration }),
      setDefaultServings: (defaultServings) => set({ defaultServings: Math.min(24, Math.max(1, defaultServings)) }),
      hideSampleRecipe: (id) =>
        set((state) => ({ hideSampleRecipes: unique([...state.hideSampleRecipes, id]) })),
      showSampleRecipe: (id) =>
        set((state) => ({ hideSampleRecipes: state.hideSampleRecipes.filter((entry) => entry !== id) })),
      restoreSampleRecipes: () => set({ hideSampleRecipes: [] }),
      setPantry: (pantry) => set({ pantry: unique(pantry.map((item) => item.trim()).filter(Boolean)) }),
      addPantryItem: (item) =>
        set((state) => {
          const trimmed = item.trim();
          if (!trimmed) return state;
          return { pantry: unique([...state.pantry, trimmed]) };
        }),
      removePantryItem: (item) =>
        set((state) => ({ pantry: state.pantry.filter((entry) => entry !== item) })),
      recordRecipeView: (id) =>
        set((state) => ({ recentlyViewed: unique([id, ...state.recentlyViewed.filter((r) => r !== id)]).slice(0, 12) })),
      setOnboarded: (onboarded) => set({ onboarded }),
      setSpeechLanguage: (speechLanguage) => set({ speechLanguage: speechLanguage || 'ar-SA' }),
      setSpeechRate: (speechRate) => set({ speechRate: Math.min(1.5, Math.max(0.5, speechRate)) }),
      setSpeechVoice: (speechVoice) => set({ speechVoice }),
      resetPreferences: () => set({ ...DEFAULT_PREFERENCES, hideSampleRecipes: [], recentlyViewed: [], pantry: [] }),
      applyPreferences: (prefs) => set((state) => ({ ...state, ...prefs })),
    }),
    {
      name: 'fazat-preferences-v1',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        theme: state.theme,
        fontScale: state.fontScale,
        reducedMotion: state.reducedMotion,
        sound: state.sound,
        vibration: state.vibration,
        defaultServings: state.defaultServings,
        hideSampleRecipes: state.hideSampleRecipes,
        recentlyViewed: state.recentlyViewed,
        pantry: state.pantry,
        onboarded: state.onboarded,
        speechLanguage: state.speechLanguage,
        speechRate: state.speechRate,
        speechVoice: state.speechVoice,
      }),
      merge: (persisted, current) => ({
        ...current,
        ...(persisted as Partial<SettingsStore>),
      }),
    },
  ),
);

export { DEFAULT_PREFERENCES };

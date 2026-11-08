import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/utils/safeStorage';

interface UiStore {
  searchOpen: boolean;
  moreOpen: boolean;
  timersOpen: boolean;
  activeShoppingListId: string | null;
  setSearchOpen: (open: boolean) => void;
  setMoreOpen: (open: boolean) => void;
  setTimersOpen: (open: boolean) => void;
  setActiveShoppingListId: (id: string | null) => void;
}

export const useUiStore = create<UiStore>()(
  persist(
    (set) => ({
      searchOpen: false,
      moreOpen: false,
      timersOpen: false,
      activeShoppingListId: null,
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setMoreOpen: (moreOpen) => set({ moreOpen }),
      setTimersOpen: (timersOpen) => set({ timersOpen }),
      setActiveShoppingListId: (activeShoppingListId) => set({ activeShoppingListId }),
    }),
    {
      name: 'fazat-ui-v1',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({ activeShoppingListId: state.activeShoppingListId }),
    },
  ),
);

import { create } from 'zustand';
import { uid } from '@/utils/helpers';

export type ToastTone = 'success' | 'error' | 'info' | 'warning';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  action?: ToastAction;
  duration: number;
}

interface ToastStore {
  toasts: ToastItem[];
  push: (toast: Omit<ToastItem, 'id' | 'duration'> & { duration?: number }) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  push: (toast) => {
    const id = uid('toast');
    const item: ToastItem = { ...toast, id, duration: toast.duration ?? 4200 };
    set((state) => ({ toasts: [...state.toasts.slice(-3), item] }));
    if (item.duration > 0) {
      window.setTimeout(() => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      }, item.duration);
    }
    return id;
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
  clear: () => set({ toasts: [] }),
}));

export function toast(title: string, options: Partial<Omit<ToastItem, 'id' | 'title'>> = {}) {
  return useToastStore.getState().push({ title, tone: 'info', ...options });
}

export const toastSuccess = (title: string, description?: string) =>
  toast(title, { tone: 'success', description });
export const toastError = (title: string, description?: string) =>
  toast(title, { tone: 'error', description });
export const toastInfo = (title: string, description?: string) =>
  toast(title, { tone: 'info', description });
export const toastWarning = (title: string, description?: string) =>
  toast(title, { tone: 'warning', description, duration: 6000 });

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
}

interface ConfirmStore {
  current: { options: ConfirmOptions; resolve: (value: boolean) => void } | null;
  request: (options: ConfirmOptions) => Promise<boolean>;
  settle: (value: boolean) => void;
}

export const useConfirmStore = create<ConfirmStore>((set, get) => ({
  current: null,
  request: (options) =>
    new Promise<boolean>((resolve) => {
      const existing = get().current;
      if (existing) existing.resolve(false);
      set({ current: { options, resolve } });
    }),
  settle: (value) => {
    const current = get().current;
    set({ current: null });
    current?.resolve(value);
  },
}));

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return useConfirmStore.getState().request(options);
}

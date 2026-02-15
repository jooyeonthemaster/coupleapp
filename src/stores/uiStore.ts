import { create } from 'zustand';

type ThemeMode = 'light' | 'dark' | 'system';
type ToastType = 'success' | 'error' | 'info' | 'warning';

interface UIState {
  theme: ThemeMode;
  activeModal: string | null;
  isBottomSheetOpen: boolean;
  toastMessage: string | null;
  toastType: ToastType;
}

interface UIActions {
  setTheme: (theme: ThemeMode) => void;
  openModal: (modalId: string) => void;
  closeModal: () => void;
  setBottomSheet: (isOpen: boolean) => void;
  showToast: (message: string, type?: ToastType) => void;
  hideToast: () => void;
}

type UIStore = UIState & UIActions;

const initialState: UIState = {
  theme: 'system',
  activeModal: null,
  isBottomSheetOpen: false,
  toastMessage: null,
  toastType: 'info',
};

export const useUIStore = create<UIStore>()((set) => ({
  ...initialState,

  setTheme: (theme) => set({ theme }),

  openModal: (modalId) => set({ activeModal: modalId }),

  closeModal: () => set({ activeModal: null }),

  setBottomSheet: (isBottomSheetOpen) => set({ isBottomSheetOpen }),

  showToast: (toastMessage, toastType = 'info') =>
    set({ toastMessage, toastType }),

  hideToast: () => set({ toastMessage: null }),
}));

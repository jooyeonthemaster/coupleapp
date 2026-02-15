import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type SupportedLanguage = 'ko' | 'en' | 'ja';

interface SettingsState {
  language: SupportedLanguage;
  notificationsEnabled: boolean;
  pushToken: string | null;
  hapticEnabled: boolean;
  soundEnabled: boolean;
}

interface SettingsActions {
  setLanguage: (language: SupportedLanguage) => void;
  setNotifications: (enabled: boolean) => void;
  setPushToken: (token: string | null) => void;
  setHaptic: (enabled: boolean) => void;
  setSound: (enabled: boolean) => void;
}

type SettingsStore = SettingsState & SettingsActions;

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      language: 'ko',
      notificationsEnabled: true,
      pushToken: null,
      hapticEnabled: true,
      soundEnabled: true,

      setLanguage: (language) => set({ language }),

      setNotifications: (notificationsEnabled) =>
        set({ notificationsEnabled }),

      setPushToken: (pushToken) => set({ pushToken }),

      setHaptic: (hapticEnabled) => set({ hapticEnabled }),

      setSound: (soundEnabled) => set({ soundEnabled }),
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

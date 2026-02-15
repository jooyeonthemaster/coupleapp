import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ProfileData {
  name: string;
  nickname: string;
  gender: 'male' | 'female' | 'other' | null;
  avatarUri: string | null;
}

interface BirthData {
  birthDate: string | null;
  birthTime: string | null;
  birthLocation: string | null;
  lunarBirth: boolean;
}

interface OnboardingState {
  isOnboarded: boolean;
  currentStep: number;
  totalSteps: number;
  profileData: ProfileData;
  birthData: BirthData;
}

interface OnboardingActions {
  setOnboarded: (isOnboarded: boolean) => void;
  setStep: (step: number) => void;
  setProfileData: (data: Partial<ProfileData>) => void;
  setBirthData: (data: Partial<BirthData>) => void;
  reset: () => void;
}

type OnboardingStore = OnboardingState & OnboardingActions;

const initialProfileData: ProfileData = {
  name: '',
  nickname: '',
  gender: null,
  avatarUri: null,
};

const initialBirthData: BirthData = {
  birthDate: null,
  birthTime: null,
  birthLocation: null,
  lunarBirth: false,
};

const initialState: OnboardingState = {
  isOnboarded: false,
  currentStep: 0,
  totalSteps: 4,
  profileData: initialProfileData,
  birthData: initialBirthData,
};

export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set) => ({
      ...initialState,

      setOnboarded: (isOnboarded) => set({ isOnboarded }),

      setStep: (currentStep) => set({ currentStep }),

      setProfileData: (data) =>
        set((state) => ({
          profileData: { ...state.profileData, ...data },
        })),

      setBirthData: (data) =>
        set((state) => ({
          birthData: { ...state.birthData, ...data },
        })),

      reset: () => set(initialState),
    }),
    {
      name: 'onboarding-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

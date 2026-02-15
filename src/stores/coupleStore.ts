import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Couple, PartnerProfile } from '@lib/types/couple';

interface CoupleState {
  couple: Couple | null;
  partner: PartnerProfile | null;
  inviteCode: string | null;
}

interface CoupleActions {
  setCouple: (couple: Couple | null) => void;
  setPartner: (partner: PartnerProfile | null) => void;
  setInviteCode: (code: string | null) => void;
  reset: () => void;
}

type CoupleStore = CoupleState & CoupleActions;

const initialState: CoupleState = {
  couple: null,
  partner: null,
  inviteCode: null,
};

export const useCoupleStore = create<CoupleStore>()(
  persist(
    (set) => ({
      ...initialState,

      setCouple: (couple) => set({ couple }),

      setPartner: (partner) => set({ partner }),

      setInviteCode: (inviteCode) => set({ inviteCode }),

      reset: () => set(initialState),
    }),
    {
      name: 'couple-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { createPet, feedPet, purchaseItem, equipItem } from '@services/api/petApi';

export function useCreatePetMutation(coupleId: string | null | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, species }: { name: string; species: string }) => {
      if (!coupleId) throw new Error('No couple ID');
      const { data, error } = await createPet(coupleId, name, species);
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      if (coupleId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.pet.detail(coupleId) });
      }
    },
  });
}

export function useFeedPetMutation(coupleId: string | null | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ petId, itemId }: { petId: string; itemId?: string }) => {
      const { data, error } = await feedPet(petId, itemId ?? null);
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      if (coupleId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.pet.detail(coupleId) });
      }
    },
  });
}

export function usePurchaseItemMutation(userId: string | null | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId }: { itemId: string }) => {
      if (!userId) throw new Error('Not authenticated');
      const { data, error } = await purchaseItem(userId, itemId);
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.pet.userItems(userId) });
      }
    },
  });
}

export function useEquipItemMutation(coupleId: string | null | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      petId,
      userItemId,
      equip,
    }: {
      petId: string;
      userItemId: string;
      equip: boolean;
    }) => {
      const { data, error } = await equipItem(petId, userItemId, equip);
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      if (coupleId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.pet.detail(coupleId) });
      }
    },
  });
}

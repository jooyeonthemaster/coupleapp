import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getShopItems, getUserItems } from '@services/api/petApi';
import type { PetItem } from '@lib/types/pet';

export function useShopItemsQuery(category?: PetItem['category']) {
  return useQuery({
    queryKey: queryKeys.pet.shop(category),
    queryFn: async () => {
      const { data, error } = await getShopItems(category);
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
}

export function useUserItemsQuery(userId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.pet.userItems(userId ?? ''),
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await getUserItems(userId);
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getShopItems } from '@services/api/petApi';
import type { PetItem } from '@lib/types/pet';

export function usePetShopQuery(category?: PetItem['category']) {
  return useQuery({
    queryKey: queryKeys.pet.shop(category),
    queryFn: async () => {
      const { data, error } = await getShopItems(category);
      if (error) {
        throw new Error(error.message);
      }
      return data;
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });
}

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getCouple } from '@services/api/coupleApi';

export function useCoupleQuery(coupleId: string | undefined | null) {
  return useQuery({
    queryKey: queryKeys.couple.detail(coupleId ?? ''),
    queryFn: async () => {
      if (!coupleId) {
        return null;
      }
      const { data, error } = await getCouple(coupleId);
      if (error) {
        throw new Error(error.message);
      }
      return data;
    },
    enabled: !!coupleId,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
}

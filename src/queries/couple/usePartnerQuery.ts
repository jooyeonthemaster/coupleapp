import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getPartner } from '@services/api/coupleApi';

export function usePartnerQuery(
  coupleId: string | undefined | null,
  currentUserId: string | undefined,
) {
  return useQuery({
    queryKey: queryKeys.couple.partner(coupleId ?? ''),
    queryFn: async () => {
      if (!coupleId || !currentUserId) {
        return null;
      }
      const { data, error } = await getPartner(coupleId, currentUserId);
      if (error) {
        throw new Error(error.message);
      }
      return data;
    },
    enabled: !!coupleId && !!currentUserId,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
}

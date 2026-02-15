import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getPet } from '@services/api/petApi';
import { usePetStore } from '@stores/petStore';

export function usePetQuery(coupleId: string | undefined | null) {
  const { setPetId, setMood, addExp } = usePetStore();

  return useQuery({
    queryKey: queryKeys.pet.detail(coupleId ?? ''),
    queryFn: async () => {
      if (!coupleId) {
        return null;
      }
      const { data, error } = await getPet(coupleId);
      if (error) {
        throw new Error(error.message);
      }
      if (data) {
        setPetId(data.id);
        setMood(data.mood);
      }
      return data;
    },
    enabled: !!coupleId,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
}

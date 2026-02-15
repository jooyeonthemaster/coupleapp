import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getDailyFortune } from '@services/api/mysticApi';
import { format } from 'date-fns';

export function useDailyFortuneQuery(coupleId: string | null | undefined) {
  const today = format(new Date(), 'yyyy-MM-dd');

  return useQuery({
    queryKey: queryKeys.mystic.dailyFortune(coupleId ?? '', today),
    queryFn: async () => {
      if (!coupleId) return null;
      const { data, error } = await getDailyFortune(coupleId, today);
      if (error) throw new Error(error.message);
      return data;
    },
    enabled: !!coupleId,
    staleTime: 30 * 60 * 1000, // fortune is daily, cache longer
  });
}

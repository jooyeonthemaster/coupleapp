import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getDailyMissions } from '@services/api/reportsApi';
import { format } from 'date-fns';

export function useDailyMissionsQuery(
  coupleId: string | null | undefined,
  userId: string | null | undefined,
) {
  const today = format(new Date(), 'yyyy-MM-dd');

  return useQuery({
    queryKey: queryKeys.reports.dailyMissions(coupleId ?? '', userId ?? '', today),
    queryFn: async () => {
      if (!coupleId || !userId) return null;
      const { data, error } = await getDailyMissions(coupleId, userId, today);
      if (error) throw new Error(error.message);
      return data;
    },
    enabled: !!coupleId && !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

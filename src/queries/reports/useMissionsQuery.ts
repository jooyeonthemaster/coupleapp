import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getDailyMissions, completeMission } from '@services/api/reportsApi';
import { format } from 'date-fns';

export function useMissionsQuery(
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

export function useCompleteMissionMutation(
  coupleId: string | null | undefined,
  userId: string | null | undefined,
) {
  const queryClient = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');
  return useMutation({
    mutationFn: async (missionId: string) => {
      const { data, error } = await completeMission(missionId);
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      if (coupleId && userId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.reports.dailyMissions(coupleId, userId, today),
        });
      }
    },
  });
}

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getProfile } from '@services/api/authApi';

export function useProfileQuery(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.auth.profile(userId ?? ''),
    queryFn: async () => {
      if (!userId) {
        return null;
      }
      const { data, error } = await getProfile(userId);
      if (error) {
        throw new Error(error.message);
      }
      return data;
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });
}

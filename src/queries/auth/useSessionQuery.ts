import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getCurrentSession } from '@services/supabase/auth';

export function useSessionQuery() {
  return useQuery({
    queryKey: queryKeys.auth.session(),
    queryFn: async () => {
      const { session, error } = await getCurrentSession();
      if (error) {
        throw error;
      }
      return session;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  });
}

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { updateProfile } from '@services/api/authApi';
import { useAuthStore } from '@stores/authStore';
import type { ProfileUpdatePayload } from '@lib/types/user';

export function useProfileMutation() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: async ({
      userId,
      payload,
    }: {
      userId: string;
      payload: ProfileUpdatePayload;
    }) => {
      const { data, error } = await updateProfile(userId, payload);
      if (error) {
        throw new Error(error.message);
      }
      return data;
    },
    onSuccess: (data, variables) => {
      if (data) {
        setUser(data);
        queryClient.setQueryData(
          queryKeys.auth.profile(variables.userId),
          data,
        );
      }
    },
    onError: (_error) => {
      // Error is propagated to the component via the mutation result
    },
  });
}

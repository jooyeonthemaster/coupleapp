import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { createCouple, joinCouple } from '@services/api/coupleApi';
import { useCoupleStore } from '@stores/coupleStore';

export function useCreateCoupleMutation() {
  const queryClient = useQueryClient();
  const { setCouple, setInviteCode } = useCoupleStore();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await createCouple(userId);
      if (error) {
        throw new Error(error.message);
      }
      return data;
    },
    onSuccess: (data) => {
      if (data) {
        setCouple(data.couple);
        setInviteCode(data.inviteCode.code);
        queryClient.setQueryData(
          queryKeys.couple.detail(data.couple.id),
          data.couple,
        );
      }
    },
  });
}

export function useJoinCoupleMutation() {
  const queryClient = useQueryClient();
  const setCouple = useCoupleStore((state) => state.setCouple);

  return useMutation({
    mutationFn: async ({
      userId,
      code,
    }: {
      userId: string;
      code: string;
    }) => {
      const { data, error } = await joinCouple(userId, code);
      if (error) {
        throw new Error(error.message);
      }
      return data;
    },
    onSuccess: (data) => {
      if (data) {
        setCouple(data);
        queryClient.invalidateQueries({ queryKey: queryKeys.couple.all });
      }
    },
  });
}

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { $QueryKeys, NO_SESSION } from '@/modules/core/api';
import { closeSession } from '../services';

export const useCloseSession = () => {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation<void, Error, void>({
    mutationFn: closeSession,
    onSuccess: () => queryClient.setQueryData($QueryKeys.session, NO_SESSION),
  });

  return { closeSession: mutate, isClosingSession: isPending, closeSessionError: error };
};

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ISessionResponse } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import type { ICredentials } from '../interfaces';
import { openSession } from '../services';

export const useOpenSession = () => {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation<ISessionResponse, Error, ICredentials>({
    mutationFn: openSession,
    onSuccess: (session) => queryClient.setQueryData($QueryKeys.session, session),
  });

  return { openSession: mutate, isOpeningSession: isPending, openSessionError: error };
};

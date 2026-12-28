import { useQuery } from '@tanstack/react-query';
import type { ISessionResponse } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { getSession } from '../services';

export const useSession = () => {
  const { data, isPending } = useQuery<ISessionResponse>({ queryKey: $QueryKeys.session, queryFn: getSession });

  return {
    isGettingSession: isPending,
    sessionUsername: data?.username ?? null,
  };
};

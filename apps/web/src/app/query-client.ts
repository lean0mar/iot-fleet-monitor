import { type DefaultOptions, QueryClient } from '@tanstack/react-query';

const QUERY_RETRY_COUNT = 1;

export const createQueryClient = (queries: DefaultOptions['queries'] = {}): QueryClient =>
  new QueryClient({
    defaultOptions: { queries: { retry: QUERY_RETRY_COUNT, refetchOnWindowFocus: false, ...queries } },
  });

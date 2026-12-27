import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { LiveProvider } from '@/modules/live/context/live.provider';

interface IAppProvidersProps {
  queryClient: QueryClient;
  children: ReactNode;
}

export const AppProviders = ({ queryClient, children }: IAppProvidersProps) => (
  <QueryClientProvider client={queryClient}>
    <LiveProvider>{children}</LiveProvider>
  </QueryClientProvider>
);

import { useState } from 'react';
import { RouterProvider } from 'react-router';
import { AppProviders } from './AppProviders';
import { createAppRouter } from '@/routes';
import { createQueryClient } from './query-client';

export const App = () => {
  const [queryClient] = useState(() => createQueryClient());
  const [router] = useState(() => createAppRouter());

  return (
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  );
};

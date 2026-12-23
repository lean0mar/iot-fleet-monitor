import type { QueryClient } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AppProviders, createQueryClient } from '@/app';
import { APP_ROUTES } from '@/routes';

type MemoryRouter = ReturnType<typeof createMemoryRouter>;

interface IRenderedDashboard extends RenderResult {
  router: MemoryRouter;
  queryClient: QueryClient;
}

export const renderDashboard = (path = '/'): IRenderedDashboard => {
  const router = createMemoryRouter(APP_ROUTES, { initialEntries: [path] });
  const queryClient = createQueryClient({ retry: false });
  const result = render(
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...result, router, queryClient };
};

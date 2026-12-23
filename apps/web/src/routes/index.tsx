import { createBrowserRouter, type RouteObject } from 'react-router';
import { DashboardLayout } from '@/layout/dashboard.layout';

export const APP_ROUTES: RouteObject[] = [
  {
    path: '/',
    element: <DashboardLayout />,
    children: [{ index: true, lazy: () => import('@/screens/DashboardPage') }],
  },
];

export const createAppRouter = () => createBrowserRouter(APP_ROUTES);

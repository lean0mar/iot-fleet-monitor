import { Outlet } from 'react-router';
import { ApiDocsLink } from './ApiDocsLink';
import { AppHeader } from './AppHeader';

export const DashboardLayout = () => (
  <div className="mx-auto flex min-h-screen max-w-dashboard flex-col gap-8 px-4 py-8 sm:px-8">
    <AppHeader actions={<ApiDocsLink />} />
    <Outlet />
  </div>
);

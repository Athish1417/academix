import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute';
import { FullScreenLoader } from '@/components/FullScreenLoader';
import { PATHS } from './paths';
import { PERMISSIONS } from '@/constants/roles';

/** Wrap a named lazy import in a Suspense boundary. */
function lazyPage(
  loader: () => Promise<Record<string, ComponentType>>,
  name: string,
) {
  const Component = lazy(() =>
    loader().then((mod) => ({ default: mod[name] })),
  );
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Component />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    element: <PublicOnlyRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          {
            path: PATHS.login,
            element: lazyPage(
              () => import('@/modules/auth/LoginPage'),
              'LoginPage',
            ),
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            index: true,
            element: lazyPage(
              () => import('@/modules/dashboard/DashboardPage'),
              'DashboardPage',
            ),
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute permission={PERMISSIONS.userRead} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            path: PATHS.users,
            element: lazyPage(
              () => import('@/modules/users/UsersListPage'),
              'UsersListPage',
            ),
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute permission={PERMISSIONS.roleRead} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            path: PATHS.roles,
            element: lazyPage(
              () => import('@/modules/users/RolesListPage'),
              'RolesListPage',
            ),
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute permission={PERMISSIONS.settingRead} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            path: PATHS.settings,
            element: lazyPage(
              () => import('@/modules/settings/SettingsPage'),
              'SettingsPage',
            ),
          },
        ],
      },
    ],
  },
  {
    path: PATHS.forbidden,
    element: lazyPage(() => import('@/pages/Forbidden'), 'Forbidden'),
  },
  {
    path: PATHS.notFound,
    element: lazyPage(() => import('@/pages/NotFound'), 'NotFound'),
  },
  { path: '*', element: <Navigate to={PATHS.notFound} replace /> },
]);

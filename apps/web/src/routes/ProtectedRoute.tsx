import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { FullScreenLoader } from '@/components/FullScreenLoader';
import { PATHS } from './paths';

/**
 * Guards authenticated routes. Optionally requires a permission code; a
 * missing permission renders the Forbidden page instead of leaking content.
 */
export function ProtectedRoute({ permission }: { permission?: string }) {
  const { status, isAuthenticated } = useAuth();
  const { has } = usePermissions();
  const location = useLocation();

  if (status === 'idle' || status === 'loading') {
    return <FullScreenLoader />;
  }

  if (!isAuthenticated) {
    const from = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`${PATHS.login}?from=${from}`} replace />;
  }

  if (permission && !has(permission)) {
    return <Navigate to={PATHS.forbidden} replace />;
  }

  return <Outlet />;
}

/** Inverse guard: keeps authenticated users out of /login. */
export function PublicOnlyRoute() {
  const { status, isAuthenticated } = useAuth();

  if (status === 'idle' || status === 'loading') {
    return <FullScreenLoader />;
  }
  if (isAuthenticated) {
    return <Navigate to={PATHS.dashboard} replace />;
  }
  return <Outlet />;
}

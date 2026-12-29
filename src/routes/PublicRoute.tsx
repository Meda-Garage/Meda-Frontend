import { Navigate, Outlet, useLocation } from 'react-router-dom';
import PageLoader from '@/components/common/PageLoader';
import { ROUTES } from '@/constants';
import { useSession } from '@/hooks/useSession';
import { safeRedirectPath } from '@/utils/redirect';

/** Pages for signed-out users only (sign-in). A signed-in user goes back to where they were. */
export default function PublicRoute() {
  const location = useLocation();
  const { data: user, isPending } = useSession();

  if (isPending) return <PageLoader />;
  if (user) return <Navigate to={safeRedirectPath(location.state, ROUTES.HOME)} replace />;

  return <Outlet />;
}

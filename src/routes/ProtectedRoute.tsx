import { Navigate, Outlet, useLocation } from 'react-router-dom';
import PageLoader from '@/components/common/PageLoader';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants';
import { useSession } from '@/hooks/useSession';

/**
 * Hides pages from signed-out users. This is only for the UI: the server checks
 * the session, role and ownership on every request (docs/05-api-spec.md 5.1.1).
 */
export default function ProtectedRoute() {
  const location = useLocation();
  const { data: user, isPending, isError, refetch } = useSession();

  if (isPending) return <PageLoader />;

  if (isError) {
    return (
      <div
        role="alert"
        className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background"
      >
        <p className="text-foreground">We could not check your session. Try again.</p>
        <Button onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  }

  if (!user) return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;

  return <Outlet />;
}

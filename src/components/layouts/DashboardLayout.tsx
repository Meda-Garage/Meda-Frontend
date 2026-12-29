import { Outlet } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { env } from '@/config/env';
import { useLogout } from '@/hooks/useAuth';
import { useSession } from '@/hooks/useSession';

export default function DashboardLayout() {
  const { data: user } = useSession();
  const logout = useLogout();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <p className="font-semibold text-foreground">{env.VITE_APP_NAME}</p>
        <div className="flex items-center gap-4">
          {user && <p className="text-muted-foreground text-sm">{user.fullName}</p>}
          <Button variant="outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
            Log out
          </Button>
        </div>
      </header>
      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}

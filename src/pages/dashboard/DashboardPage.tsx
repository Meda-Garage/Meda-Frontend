import UserCard from '@/components/common/UserCard';
import { useSession } from '@/hooks/useSession';

export default function DashboardPage() {
  const { data: user } = useSession();
  if (!user) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <UserCard user={user} />
    </div>
  );
}

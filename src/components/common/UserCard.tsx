import { Card, CardContent } from '@/components/ui/card';
import type { User } from '@/types';

interface UserCardProps {
  user: Pick<User, 'fullName' | 'phoneMasked' | 'role'>;
}

export default function UserCard({ user }: UserCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <p className="font-semibold">{user.fullName}</p>
        <p className="text-muted-foreground text-sm">{user.phoneMasked}</p>
        <p className="text-muted-foreground text-sm">{user.role}</p>
      </CardContent>
    </Card>
  );
}

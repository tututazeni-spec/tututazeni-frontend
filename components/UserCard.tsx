import { User } from '../types/user';
import { Lift } from '@/components/ui/Lift';

interface UserCardProps {
  user: User;
}

export default function UserCard({ user }: UserCardProps) {
  return (
    <Lift className="mb-2">
      <div className="p-4 border rounded">
        <h2 className="text-lg font-semibold text-ink">{user.fullName}</h2>
        <p className="text-sm text-ink-muted">{user.email}</p>
      </div>
    </Lift>
  );
}

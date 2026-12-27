import { QueryStatus } from '@/components/ui/query-status';
import { StackPage } from '@/components/ui/stack-page';
import { ProfileForm } from '@/features/auth/components/profile-form';
import { useCurrentUser } from '@/features/auth/hooks';
import { goBack } from '@/utils/navigation';

export default function EditProfileScreen() {
  const { data: user, error, refetch } = useCurrentUser();
  return (
    <StackPage title="Change name">
      {user ? (
        <ProfileForm user={user} onSaved={() => goBack('/profile')} />
      ) : (
        <QueryStatus error={error} onRetry={refetch} />
      )}
    </StackPage>
  );
}

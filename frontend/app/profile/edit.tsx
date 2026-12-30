import { QueryStatus } from '@/components/ui/query-status';
import { StackPage } from '@/components/ui/stack-page';
import { ProfileForm } from '@/features/profile/components/profile-form';
import { useProfile } from '@/features/profile/hooks';
import { goBack } from '@/utils/navigation';

export default function EditProfileScreen() {
  const { data: profile, error, refetch } = useProfile();
  return (
    <StackPage title="Change name">
      {profile ? (
        <ProfileForm
          name={profile.full_name}
          submitLabel="Save changes"
          onSaved={() => goBack('/profile')}
        />
      ) : (
        <QueryStatus error={error} onRetry={refetch} />
      )}
    </StackPage>
  );
}

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/core/auth/auth.store';
import { queryKeys } from '@/core/query/query-keys';
import { profileApi } from '../api/profile.api';

export function useProfile() {
  const status = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: queryKeys.profile.me(),
    queryFn: () => profileApi.getMe(),
    enabled: status === 'signedIn',
  });
}

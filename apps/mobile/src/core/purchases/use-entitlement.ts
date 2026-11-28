import type { EntitlementDto } from '@tulpar/contracts';
import { useProfile } from '@/features/profile';

const FREE_ENTITLEMENT: EntitlementDto = {
  isActive: false,
  plan: 'free',
  productId: null,
  expiresAt: null,
};

export function useEntitlement() {
  const profileQuery = useProfile();
  return {
    data: profileQuery.data?.entitlement ?? FREE_ENTITLEMENT,
    isLoading: profileQuery.isLoading,
  };
}

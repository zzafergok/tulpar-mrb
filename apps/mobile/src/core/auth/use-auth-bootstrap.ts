import { useEffect } from 'react';
import { apiClient } from '@/core/api/api';
import { queryClient } from '@/core/query/query-client';
import { queryKeys } from '@/core/query/query-keys';
import { useAuthStore } from './auth.store';
import { tokenStorage } from './token-storage';

export function useAuthBootstrap(): void {
  useEffect(() => {
    let active = true;
    (async () => {
      const token = await tokenStorage.getAccessToken();
      if (!token) {
        if (active) useAuthStore.getState().setSignedOut();
        return;
      }

      try {
        const res = await apiClient.users.me();
        if (!active) return;
        queryClient.setQueryData(queryKeys.profile.me(), res.data);
        useAuthStore.getState().setSignedIn(res.data.id);
      } catch {
        if (active) useAuthStore.getState().setSignedOut();
      }
    })();

    return () => {
      active = false;
    };
  }, []);
}

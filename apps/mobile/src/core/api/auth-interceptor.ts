import { authContract } from '@tulpar/contracts';
import { env } from '@/config/env';
import { tokenStorage } from '@/core/auth/token-storage';
import { queryClient } from '@/core/query/query-client';
import { useAuthStore } from '@/core/auth/auth.store';

let pendingRefresh: Promise<string | null> | null = null;

export async function getFreshAccessToken(): Promise<string | null> {
  if (pendingRefresh) return pendingRefresh;

  pendingRefresh = (async () => {
    try {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) return null;

      const res = await fetch(`${env.apiUrl}${authContract.refresh.path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        throw new Error('Refresh failed');
      }

      const json = (await res.json()) as { data: { accessToken: string; refreshToken: string } };
      await tokenStorage.saveTokens(json.data.accessToken, json.data.refreshToken);
      return json.data.accessToken;
    } catch {
      await tokenStorage.clear();
      queryClient.clear();
      useAuthStore.getState().setSignedOut();
      return null;
    } finally {
      pendingRefresh = null;
    }
  })();

  return pendingRefresh;
}

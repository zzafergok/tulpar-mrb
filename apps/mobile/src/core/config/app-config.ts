import { useQuery } from '@tanstack/react-query';
import * as Application from 'expo-application';
import { Platform } from 'react-native';
import { apiClient } from '@/core/api/api';
import { queryKeys } from '@/core/query/query-keys';

export function compareSemver(current: string, minimum: string): number {
  const a = current.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const b = minimum.split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i += 1) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export function useAppConfig() {
  return useQuery({
    queryKey: queryKeys.appConfig(),
    queryFn: async () => (await apiClient.appConfig.get({ skipAuth: true })).data,
    staleTime: 1000 * 60 * 10,
  });
}

export function useForceUpdateRequired(): boolean {
  const { data } = useAppConfig();
  if (!data) return false;
  const current = Application.nativeApplicationVersion ?? '1.0.0';
  const min =
    Platform.OS === 'ios' ? data.minSupportedVersion.ios : data.minSupportedVersion.android;
  return compareSemver(current, min) < 0;
}

export function useFeatureFlag(flag: 'newPaywall' | 'maintenanceMode'): boolean {
  const { data } = useAppConfig();
  return data?.featureFlags[flag] ?? false;
}

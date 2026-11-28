import PostHog from 'posthog-react-native';
import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { env } from '@/config/env';
import { appStorage, STORAGE_KEYS } from '@/core/storage/mmkv';

const client = env.posthogApiKey ? new PostHog(env.posthogApiKey, { host: env.posthogHost }) : null;

export const posthogAnalytics = {
  hasConsent(): boolean {
    return appStorage.getBoolean(STORAGE_KEYS.ANALYTICS_CONSENT) ?? false;
  },

  setConsent(granted: boolean): void {
    appStorage.set(STORAGE_KEYS.ANALYTICS_CONSENT, granted);
    if (!client) return;
    if (granted) client.optIn();
    else client.optOut();
  },

  identify(userId: string): void {
    if (!client || !this.hasConsent()) return;
    client.identify(userId);
  },

  reset(): void {
    client?.reset();
  },

  track(event: string, properties?: Record<string, string | number | boolean>): void {
    if (!client || !this.hasConsent()) return;
    client.capture(event, properties);
  },
};

export function useAutomaticScreenTracking(): void {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname) {
      posthogAnalytics.track('$screen', { pathname });
    }
  }, [pathname]);
}

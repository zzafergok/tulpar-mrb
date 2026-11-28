import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useAuthStore } from '@/core/auth/auth.store';
import { syncDevicePushToken } from './register-device';

export function usePushNotificationListeners(): void {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    if (status === 'signedIn') {
      void syncDevicePushToken();
    }
  }, [status]);

  useEffect(() => {
    const subResponse = Notifications.addNotificationResponseReceivedListener((response) => {
      const route = response.notification.request.content.data?.route;
      if (typeof route === 'string' && route.startsWith('/')) {
        router.push(route as never);
      }
    });

    return () => {
      subResponse.remove();
    };
  }, [router]);
}

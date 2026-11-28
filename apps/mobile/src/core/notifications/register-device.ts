import * as Application from 'expo-application';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { apiClient } from '@/core/api/api';
import { requestPushPermission } from './permissions';

let cachedToken: string | null = null;

export async function syncDevicePushToken(): Promise<string | null> {
  try {
    const granted = await requestPushPermission();
    if (!granted) return null;

    const tokenRes = await Notifications.getExpoPushTokenAsync();
    cachedToken = tokenRes.data;

    await apiClient.devices.register({
      body: {
        pushToken: cachedToken,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        appVersion: Application.nativeApplicationVersion ?? '1.0.0',
      },
    });

    return cachedToken;
  } catch {
    return null;
  }
}

export async function unregisterDevicePushToken(): Promise<void> {
  if (!cachedToken) return;
  try {
    await apiClient.devices.unregister({ body: { pushToken: cachedToken } });
    cachedToken = null;
  } catch {
    // ignore unregister errors during logout
  }
}

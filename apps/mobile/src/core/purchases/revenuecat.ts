import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import { env, isDev } from '@/config/env';

let configured = false;

export function configureRevenueCat(): void {
  if (configured) return;
  const apiKey = Platform.OS === 'ios' ? env.revenueCatIosKey : env.revenueCatAndroidKey;
  if (!apiKey) return;

  Purchases.setLogLevel(isDev ? LOG_LEVEL.DEBUG : LOG_LEVEL.ERROR);
  Purchases.configure({ apiKey });
  configured = true;
}

export async function identifyRevenueCatUser(userId: string): Promise<void> {
  configureRevenueCat();
  if (!configured) return;
  try {
    await Purchases.logIn(userId);
  } catch {
    // ignore in offline dev
  }
}

export async function logoutRevenueCat(): Promise<void> {
  if (!configured) return;
  try {
    await Purchases.logOut();
  } catch {
    // ignore
  }
}

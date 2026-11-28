import type React from 'react';

jest.mock('react-native-mmkv', () => {
  const stores = new Map<string, Map<string, unknown>>();
  return {
    createMMKV: ({ id = 'default' }: { id?: string } = {}) => {
      if (!stores.has(id)) {
        stores.set(id, new Map<string, unknown>());
      }
      const map = stores.get(id)!;
      return {
        getString: (k: string) =>
          typeof map.get(k) === 'string' ? (map.get(k) as string) : undefined,
        getBoolean: (k: string) =>
          typeof map.get(k) === 'boolean' ? (map.get(k) as boolean) : undefined,
        getNumber: (k: string) =>
          typeof map.get(k) === 'number' ? (map.get(k) as number) : undefined,
        set: (k: string, v: unknown) => map.set(k, v),
        remove: (k: string) => map.delete(k),
        clearAll: () => map.clear(),
        contains: (k: string) => map.has(k),
      };
    },
  };
});

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: {
      version: '1.0.0',
      extra: {
        appVariant: 'development',
        apiUrl: 'http://127.0.0.1:3001',
        wsUrl: 'ws://127.0.0.1:3001',
        sentryDsn: '',
        posthogApiKey: '',
        posthogHost: 'https://eu.i.posthog.com',
        revenueCatIosKey: 'appl_test_key',
        revenueCatAndroidKey: 'goog_test_key',
      },
    },
  },
}));

jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'tr', regionCode: 'TR' }],
}));

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
}));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(async () => true),
    signIn: jest.fn(async () => ({ data: { idToken: 'mock-google-id-token' } })),
    signOut: jest.fn(async () => {}),
  },
}));

jest.mock('expo-apple-authentication', () => ({
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
  signInAsync: jest.fn(async () => ({ identityToken: 'mock-apple-id-token' })),
}));

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  randomUUID: jest.fn(() => '00000000-0000-4000-8000-000000000000'),
  digestStringAsync: jest.fn(async () => 'hashed-nonce'),
}));

jest.mock('expo-application', () => ({
  nativeApplicationVersion: '1.0.0',
  nativeBuildVersion: '1',
}));

jest.mock('expo-updates', () => ({
  isEnabled: false,
  isEmbeddedLaunch: true,
  channel: 'development',
  runtimeVersion: '1.0.0',
  checkForUpdateAsync: jest.fn(async () => ({ isAvailable: false })),
  fetchUpdateAsync: jest.fn(async () => ({ isNew: false })),
  reloadAsync: jest.fn(async () => {}),
}));

jest.mock('expo-tracking-transparency', () => ({
  requestTrackingPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
}));

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[mock123456]' })),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  setNotificationHandler: jest.fn(),
}));

jest.mock('@sentry/react-native', () => ({
  init: jest.fn(),
  captureException: jest.fn(),
  setUser: jest.fn(),
  withScope: jest.fn((cb: CallableFunction) => cb({ setTag: jest.fn() })),
}));

jest.mock('posthog-react-native', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    capture: jest.fn(),
    identify: jest.fn(),
    reset: jest.fn(),
    optIn: jest.fn(),
    optOut: jest.fn(),
  })),
}));

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  LOG_LEVEL: { DEBUG: 'DEBUG', ERROR: 'ERROR' },
  default: {
    setLogLevel: jest.fn(),
    configure: jest.fn(),
    logIn: jest.fn(async () => ({})),
    logOut: jest.fn(async () => ({})),
    getOfferings: jest.fn(async () => ({ current: null })),
    purchasePackage: jest.fn(),
    restorePurchases: jest.fn(async () => ({ entitlements: { active: {} } })),
  },
}));

jest.mock('expo-router', () => ({
  Redirect: () => null,
  Stack: Object.assign(({ children }: { children?: React.ReactNode }) => children ?? null, {
    Screen: () => null,
  }),
  Tabs: Object.assign(({ children }: { children?: React.ReactNode }) => children ?? null, {
    Screen: () => null,
  }),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  usePathname: () => '/',
  Link: ({ children }: { children?: React.ReactNode }) => children ?? null,
}));

jest.mock('react-native-unistyles', () => {
  const { StyleSheet } = require('react-native');
  return {
    StyleSheet: {
      create: (fnOrObj: unknown) =>
        typeof fnOrObj === 'function'
          ? (fnOrObj as CallableFunction)(require('./src/theme/light').lightTheme)
          : StyleSheet.create(fnOrObj),
      configure: jest.fn(),
    },
    UnistylesRuntime: {
      setTheme: jest.fn(),
      setAdaptiveThemes: jest.fn(),
    },
  };
});

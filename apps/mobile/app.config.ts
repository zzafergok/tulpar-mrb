import type { ConfigContext, ExpoConfig } from 'expo/config';

type AppVariant = 'development' | 'staging' | 'production';
const VARIANT = (process.env.APP_VARIANT ?? 'development') as AppVariant;

const VARIANT_MAP: Record<
  AppVariant,
  { suffix: string; name: string; icon: string; apiUrl: string; wsUrl: string }
> = {
  development: {
    suffix: '.dev',
    name: 'TULPAR-MRB (Dev)',
    icon: './assets/icons/icon-dev.png',
    apiUrl: process.env.API_URL ?? 'http://127.0.0.1:3001',
    wsUrl: process.env.WS_URL ?? 'ws://127.0.0.1:3001',
  },
  staging: {
    suffix: '.staging',
    name: 'TULPAR-MRB (Staging)',
    icon: './assets/icons/icon-staging.png',
    apiUrl: process.env.API_URL ?? 'https://staging-api.tulpar.dev',
    wsUrl: process.env.WS_URL ?? 'wss://staging-api.tulpar.dev',
  },
  production: {
    suffix: '',
    name: 'TULPAR-MRB',
    icon: './assets/icons/icon-prod.png',
    apiUrl: process.env.API_URL ?? 'https://api.tulpar.dev',
    wsUrl: process.env.WS_URL ?? 'wss://api.tulpar.dev',
  },
};

export default ({ config }: ConfigContext): ExpoConfig => {
  const active = VARIANT_MAP[VARIANT] ?? VARIANT_MAP.development;
  const easProjectId = process.env.EAS_PROJECT_ID ?? '00000000-0000-0000-0000-000000000000';

  return {
    ...config,
    name: active.name,
    slug: 'tulpar-mrb',
    scheme: `tulparmrb${VARIANT === 'production' ? '' : `-${VARIANT}`}`,
    version: '1.0.0',
    orientation: 'portrait',
    icon: active.icon,
    userInterfaceStyle: 'automatic',
    ios: {
      supportsTablet: true,
      bundleIdentifier: `com.tulpar.mrb${active.suffix}`,
      usesAppleSignIn: true,
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
      },
      privacyManifests: {
        NSPrivacyAccessedAPITypes: [
          {
            NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
            NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
          },
          {
            NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
            NSPrivacyAccessedAPITypeReasons: ['C617.1'],
          },
          {
            NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime',
            NSPrivacyAccessedAPITypeReasons: ['35F9.1'],
          },
          {
            NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace',
            NSPrivacyAccessedAPITypeReasons: ['E174.1'],
          },
        ],
      },
    },
    android: {
      package: `com.tulpar.mrb${active.suffix}`,
      adaptiveIcon: {
        foregroundImage: active.icon,
        backgroundColor: '#0B0F17',
      },
    },
    plugins: [
      'expo-router',
      [
        'expo-splash-screen',
        {
          image: './assets/images/splash-icon.png',
          imageWidth: 200,
          resizeMode: 'contain',
          backgroundColor: '#0B0F17',
        },
      ],
      'expo-localization',
      'expo-secure-store',
      'expo-apple-authentication',
      'expo-notifications',
    ],
    experiments: {
      typedRoutes: true,
    },
    updates: {
      url: `https://u.expo.dev/${easProjectId}`,
    },
    runtimeVersion: {
      policy: 'fingerprint',
    },
    extra: {
      appVariant: VARIANT,
      apiUrl: active.apiUrl,
      wsUrl: active.wsUrl,
      sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN ?? '',
      posthogApiKey: process.env.POSTHOG_API_KEY ?? '',
      posthogHost: process.env.POSTHOG_HOST ?? 'https://eu.i.posthog.com',
      revenueCatIosKey: process.env.REVENUECAT_IOS_KEY ?? '',
      revenueCatAndroidKey: process.env.REVENUECAT_ANDROID_KEY ?? '',
      eas: { projectId: easProjectId },
    },
  };
};

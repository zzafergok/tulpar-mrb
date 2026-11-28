import Constants from 'expo-constants';
import { z } from 'zod';

const EnvSchema = z.object({
  appVariant: z.enum(['development', 'staging', 'production']).default('development'),
  apiUrl: z.string().url().default('http://127.0.0.1:3001'),
  wsUrl: z.string().min(1).default('ws://127.0.0.1:3001'),
  sentryDsn: z.string().default(''),
  posthogApiKey: z.string().default(''),
  posthogHost: z.string().default('https://eu.i.posthog.com'),
  revenueCatIosKey: z.string().default(''),
  revenueCatAndroidKey: z.string().default(''),
});

export const env = EnvSchema.parse(Constants.expoConfig?.extra ?? {});
export const isDev = env.appVariant === 'development';
export const isProd = env.appVariant === 'production';

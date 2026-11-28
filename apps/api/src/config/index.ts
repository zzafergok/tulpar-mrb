import { env } from './env.js';

export const config = {
  isDev: env.NODE_ENV === 'development',
  isTest: env.NODE_ENV === 'test',
  isProd: env.NODE_ENV === 'production',
  server: {
    host: env.API_HOST,
    port: env.API_PORT,
    corsOrigins: env.CORS_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
  db: {
    provider: env.DB_PROVIDER,
    url: env.DATABASE_URL,
  },
  redisUrl: env.REDIS_URL,
  auth: {
    accessSecret: env.JWT_ACCESS_SECRET,
    refreshSecret: env.JWT_REFRESH_SECRET,
    accessTtl: env.JWT_ACCESS_TTL,
    refreshTtlDays: env.JWT_REFRESH_TTL_DAYS,
    googleClientIds: env.GOOGLE_CLIENT_IDS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    appleBundleId: env.APPLE_BUNDLE_ID,
  },
  storage: {
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKey: env.S3_ACCESS_KEY,
    secretKey: env.S3_SECRET_KEY,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
  },
  mail: {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    from: env.SMTP_FROM,
  },
  appConfig: {
    minSupportedVersion: {
      ios: env.MIN_SUPPORTED_VERSION_IOS,
      android: env.MIN_SUPPORTED_VERSION_ANDROID,
    },
    featureFlags: {
      newPaywall: false,
      maintenanceMode: false,
    },
  },
  expoAccessToken: env.EXPO_ACCESS_TOKEN,
  revenueCatWebhookSecret: env.REVENUECAT_WEBHOOK_SECRET,
  sentryDsn: env.SENTRY_DSN,
  otelEndpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
} as const;

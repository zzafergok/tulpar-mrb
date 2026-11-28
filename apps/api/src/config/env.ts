import 'dotenv/config';
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().default('0.0.0.0'),
  API_PORT: z.coerce.number().int().positive().default(3001),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DB_PROVIDER: z
    .enum(['postgresql', 'mysql', 'sqlite', 'sqlserver', 'mongodb'])
    .default('postgresql'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://tulpar:tulpar@127.0.0.1:5432/tulpar_mrb?schema=public'),
  REDIS_URL: z.string().default('redis://127.0.0.1:6379'),
  CORS_ORIGINS: z.string().default('http://localhost:8081,http://localhost:19006'),
  JWT_ACCESS_SECRET: z.string().min(16).default('dev_access_secret_replace_with_at_least_32_chars'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev_refresh_secret_replace_with_at_least_32_chars'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
  GOOGLE_CLIENT_IDS: z.string().default(''),
  APPLE_BUNDLE_ID: z.string().default('com.tulpar.mrb.dev'),
  S3_ENDPOINT: z.string().default('http://127.0.0.1:9000'),
  S3_REGION: z.string().default('us-east-1'),
  S3_BUCKET: z.string().default('tulpar-mrb'),
  S3_ACCESS_KEY: z.string().default('minioadmin'),
  S3_SECRET_KEY: z.string().default('minioadmin'),
  S3_FORCE_PATH_STYLE: z
    .string()
    .default('true')
    .transform((v) => v === 'true'),
  SMTP_HOST: z.string().default('127.0.0.1'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_FROM: z.string().default('no-reply@tulpar.dev'),
  EXPO_ACCESS_TOKEN: z.string().default(''),
  MIN_SUPPORTED_VERSION_IOS: z.string().default('1.0.0'),
  MIN_SUPPORTED_VERSION_ANDROID: z.string().default('1.0.0'),
  REVENUECAT_WEBHOOK_SECRET: z.string().default('dev_revenuecat_webhook_secret'),
  SENTRY_DSN: z.string().default(''),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().default(''),
});

export const env = EnvSchema.parse(process.env);

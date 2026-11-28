import * as Sentry from '@sentry/node';
import { config } from '../../config/index.js';

let sentryInitialized = false;

export function initApiSentry(): void {
  if (sentryInitialized || !config.sentryDsn) return;
  Sentry.init({
    dsn: config.sentryDsn,
    environment: config.isProd ? 'production' : 'development',
    tracesSampleRate: config.isProd ? 0.2 : 1.0,
  });
  sentryInitialized = true;
}

export function captureApiException(error: unknown, requestId?: string): void {
  if (!sentryInitialized) return;
  Sentry.withScope((scope) => {
    if (requestId) scope.setTag('request_id', requestId);
    Sentry.captureException(error);
  });
}

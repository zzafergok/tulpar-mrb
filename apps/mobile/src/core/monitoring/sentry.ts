import * as Sentry from '@sentry/react-native';
import { env, isProd } from '@/config/env';

let initialized = false;

export const sentryReporter = {
  init(): void {
    if (initialized || !env.sentryDsn) return;
    Sentry.init({
      dsn: env.sentryDsn,
      environment: env.appVariant,
      tracesSampleRate: isProd ? 0.2 : 1.0,
    });
    initialized = true;
  },

  setUser(userId: string | null): void {
    if (!initialized) return;
    Sentry.setUser(userId ? { id: userId } : null);
  },

  captureError(error: unknown, context?: Record<string, unknown>): void {
    if (!initialized) {
      console.error('[Sentry disabled]', error, context ?? '');
      return;
    }
    Sentry.withScope((scope) => {
      if (context) {
        scope.setTag('context', JSON.stringify(context));
      }
      Sentry.captureException(error);
    });
  },
};

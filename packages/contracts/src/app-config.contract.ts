import { z } from 'zod';
import { envelope } from './common/index.js';

export const AppConfigResponseSchema = z.object({
  minSupportedVersion: z.object({
    ios: z.string(),
    android: z.string(),
  }),
  featureFlags: z.object({
    newPaywall: z.boolean(),
    maintenanceMode: z.boolean(),
  }),
});
export type AppConfigDto = z.infer<typeof AppConfigResponseSchema>;

export const appConfigContract = {
  get: {
    method: 'GET',
    path: '/api/v1/app-config',
    response: envelope(AppConfigResponseSchema),
  },
} as const;

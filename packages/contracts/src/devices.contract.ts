import { z } from 'zod';
import { envelope } from './common/index.js';

export const RegisterDeviceBodySchema = z.object({
  pushToken: z.string().min(10),
  platform: z.enum(['ios', 'android', 'web']),
  appVersion: z.string().min(1),
});
export type RegisterDeviceBody = z.infer<typeof RegisterDeviceBodySchema>;

export const DeviceDtoSchema = z.object({
  id: z.string(),
  pushToken: z.string(),
  platform: z.enum(['ios', 'android', 'web']),
  appVersion: z.string(),
  updatedAt: z.string().datetime(),
});

export const UnregisterDeviceBodySchema = z.object({
  pushToken: z.string().min(10),
});

export const devicesContract = {
  register: {
    method: 'POST',
    path: '/api/v1/devices',
    body: RegisterDeviceBodySchema,
    response: envelope(DeviceDtoSchema),
  },
  unregister: {
    method: 'DELETE',
    path: '/api/v1/devices',
    body: UnregisterDeviceBodySchema,
    response: envelope(z.object({ ok: z.literal(true) })),
  },
} as const;

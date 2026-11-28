import { z } from 'zod';
import { EntitlementDtoSchema, UserSchema } from './users.contract.js';

export const RealtimeEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('profile.updated'),
    entity: z.literal('profile'),
    userId: z.string(),
    payload: UserSchema.partial(),
  }),
  z.object({
    type: z.literal('entitlement.updated'),
    entity: z.literal('entitlement'),
    userId: z.string(),
    payload: EntitlementDtoSchema,
  }),
  z.object({
    type: z.literal('notification.received'),
    entity: z.literal('notifications'),
    userId: z.string(),
    payload: z.object({
      title: z.string(),
      body: z.string(),
      route: z.string().optional(),
    }),
  }),
]);

export type RealtimeEvent = z.infer<typeof RealtimeEventSchema>;

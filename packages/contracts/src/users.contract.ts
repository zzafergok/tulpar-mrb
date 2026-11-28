import { z } from 'zod';
import { envelope } from './common/index.js';

export const UserRoleSchema = z.enum(['user', 'admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const AppLocaleSchema = z.enum(['tr', 'en']);
export type AppLocale = z.infer<typeof AppLocaleSchema>;

export const EntitlementDtoSchema = z.object({
  isActive: z.boolean(),
  plan: z.enum(['free', 'pro']),
  productId: z.string().nullable(),
  expiresAt: z.string().datetime().nullable(),
});
export type EntitlementDto = z.infer<typeof EntitlementDtoSchema>;

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email().nullable(),
  displayName: z.string().nullable(),
  photoUrl: z.string().url().nullable(),
  locale: AppLocaleSchema,
  role: UserRoleSchema,
  isAnonymous: z.boolean(),
  emailVerified: z.boolean(),
  entitlement: EntitlementDtoSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type UserDto = z.infer<typeof UserSchema>;

export const UpdateMeBodySchema = z.object({
  displayName: z.string().trim().min(2).max(50),
  locale: AppLocaleSchema.optional(),
  photoUrl: z.string().url().nullable().optional(),
});
export type UpdateMeBody = z.infer<typeof UpdateMeBodySchema>;

export const usersContract = {
  me: {
    method: 'GET',
    path: '/api/v1/users/me',
    response: envelope(UserSchema),
  },
  updateMe: {
    method: 'PATCH',
    path: '/api/v1/users/me',
    body: UpdateMeBodySchema,
    response: envelope(UserSchema),
  },
  deleteMe: {
    method: 'DELETE',
    path: '/api/v1/users/me',
    response: envelope(z.object({ ok: z.literal(true) })),
  },
} as const;

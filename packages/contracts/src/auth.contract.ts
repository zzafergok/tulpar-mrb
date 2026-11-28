import { z } from 'zod';
import { envelope } from './common/index.js';
import { UserSchema } from './users.contract.js';

export const AuthTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresInSeconds: z.number().int().positive(),
});
export type AuthTokens = z.infer<typeof AuthTokensSchema>;

export const AuthSessionResponseSchema = z.object({
  user: UserSchema,
  tokens: AuthTokensSchema,
});
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

export const RegisterBodySchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(2).max(50),
  deviceName: z.string().trim().max(100).optional(),
});

export const LoginBodySchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  deviceName: z.string().trim().max(100).optional(),
});

export const GoogleSocialBodySchema = z.object({
  idToken: z.string().min(1),
  deviceName: z.string().trim().max(100).optional(),
});

export const AppleSocialBodySchema = z.object({
  identityToken: z.string().min(1),
  nonce: z.string().min(1).optional(),
  displayName: z.string().trim().max(50).optional(),
  email: z.string().email().optional(),
  deviceName: z.string().trim().max(100).optional(),
});

export const RefreshBodySchema = z.object({
  refreshToken: z.string().min(1),
});

export const LogoutBodySchema = z.object({
  refreshToken: z.string().min(1).optional(),
});

export const ForgotPasswordBodySchema = z.object({
  email: z.string().trim().email(),
});

export const OkResponseSchema = envelope(z.object({ ok: z.literal(true) }));

export const authContract = {
  register: {
    method: 'POST',
    path: '/api/v1/auth/register',
    body: RegisterBodySchema,
    response: envelope(AuthSessionResponseSchema),
  },
  login: {
    method: 'POST',
    path: '/api/v1/auth/login',
    body: LoginBodySchema,
    response: envelope(AuthSessionResponseSchema),
  },
  socialGoogle: {
    method: 'POST',
    path: '/api/v1/auth/social/google',
    body: GoogleSocialBodySchema,
    response: envelope(AuthSessionResponseSchema),
  },
  socialApple: {
    method: 'POST',
    path: '/api/v1/auth/social/apple',
    body: AppleSocialBodySchema,
    response: envelope(AuthSessionResponseSchema),
  },
  anonymous: {
    method: 'POST',
    path: '/api/v1/auth/anonymous',
    body: z.object({ deviceName: z.string().max(100).optional() }),
    response: envelope(AuthSessionResponseSchema),
  },
  linkEmail: {
    method: 'POST',
    path: '/api/v1/auth/link/email',
    body: RegisterBodySchema,
    response: envelope(z.object({ user: UserSchema })),
  },
  refresh: {
    method: 'POST',
    path: '/api/v1/auth/refresh',
    body: RefreshBodySchema,
    response: envelope(AuthTokensSchema),
  },
  logout: {
    method: 'POST',
    path: '/api/v1/auth/logout',
    body: LogoutBodySchema,
    response: OkResponseSchema,
  },
  logoutAll: {
    method: 'POST',
    path: '/api/v1/auth/logout-all',
    response: OkResponseSchema,
  },
  forgotPassword: {
    method: 'POST',
    path: '/api/v1/auth/forgot-password',
    body: ForgotPasswordBodySchema,
    response: OkResponseSchema,
  },
} as const;

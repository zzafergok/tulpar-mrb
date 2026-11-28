import crypto from 'node:crypto';
import type { UserRole } from '@tulpar/contracts';
import { jwtVerify, SignJWT } from 'jose';
import { config } from '../../config/index.js';

export interface AccessTokenClaims {
  sub: string;
  role: UserRole;
  isAnonymous: boolean;
}

const accessKey = () => new TextEncoder().encode(config.auth.accessSecret);

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHmac('sha256', config.auth.refreshSecret).update(rawToken).digest('hex');
}

export function generateRefreshToken(): string {
  return crypto.randomBytes(48).toString('base64url');
}

export async function signAccessToken(claims: AccessTokenClaims): Promise<{
  accessToken: string;
  expiresInSeconds: number;
}> {
  const accessToken = await new SignJWT({
    role: claims.role,
    isAnonymous: claims.isAnonymous,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(config.auth.accessTtl)
    .sign(accessKey());

  return {
    accessToken,
    expiresInSeconds: 900,
  };
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims> {
  const { payload } = await jwtVerify(token, accessKey());
  if (!payload.sub) {
    throw new Error('Missing subject in access token');
  }
  return {
    sub: payload.sub,
    role: payload.role === 'admin' ? 'admin' : 'user',
    isAnonymous: Boolean(payload.isAnonymous),
  };
}

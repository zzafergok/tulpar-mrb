import { createRemoteJWKSet, jwtVerify } from 'jose';
import { config } from '../../../config/index.js';
import { UnauthorizedError } from '../../errors/http-errors.js';
import type { VerifiedSocialProfile } from './google.js';

const APPLE_JWKS = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));

export async function verifyAppleIdToken(
  identityToken: string,
  expectedNonce?: string,
): Promise<VerifiedSocialProfile> {
  try {
    const { payload } = await jwtVerify(identityToken, APPLE_JWKS, {
      issuer: 'https://appleid.apple.com',
      audience: config.auth.appleBundleId,
    });

    if (!payload.sub) {
      throw new UnauthorizedError('Invalid Apple token subject');
    }

    if (expectedNonce && payload.nonce !== expectedNonce) {
      throw new UnauthorizedError('Apple token nonce mismatch');
    }

    return {
      sub: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      emailVerified: Boolean(payload.email_verified),
      displayName: null,
    };
  } catch {
    throw new UnauthorizedError('Invalid Apple identity token');
  }
}

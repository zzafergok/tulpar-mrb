import { createRemoteJWKSet, jwtVerify } from 'jose';
import { config } from '../../../config/index.js';
import { UnauthorizedError } from '../../errors/http-errors.js';

const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export interface VerifiedSocialProfile {
  sub: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
}

export async function verifyGoogleIdToken(idToken: string): Promise<VerifiedSocialProfile> {
  try {
    const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      ...(config.auth.googleClientIds.length > 0 ? { audience: config.auth.googleClientIds } : {}),
    });

    if (!payload.sub) {
      throw new UnauthorizedError('Invalid Google token subject');
    }

    return {
      sub: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      emailVerified: Boolean(payload.email_verified),
      displayName: typeof payload.name === 'string' ? payload.name : null,
    };
  } catch {
    throw new UnauthorizedError('Invalid Google ID token');
  }
}

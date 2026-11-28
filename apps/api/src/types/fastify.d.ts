import type { AccessTokenClaims } from '../core/auth/jwt.js';

declare module 'fastify' {
  interface FastifyRequest {
    user: AccessTokenClaims | null;
  }
}

import type { FastifyInstance } from 'fastify';
import { verifyAccessToken } from '../core/auth/jwt.js';
import { requestContext } from '../core/context/request-context.js';

export async function registerAuthPlugin(app: FastifyInstance): Promise<void> {
  app.decorateRequest('user', null);

  app.addHook('onRequest', async (req) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return;

    try {
      const claims = await verifyAccessToken(header.slice(7));
      req.user = claims;
      requestContext.setUserId(claims.sub);
    } catch {
      req.user = null;
    }
  });
}

import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { requestContext } from '../core/context/request-context.js';

export async function registerRequestIdPlugin(app: FastifyInstance): Promise<void> {
  app.addHook('onRequest', (req, reply, done) => {
    const incoming = req.headers['x-request-id'];
    const requestId =
      typeof incoming === 'string' && incoming.length > 0 ? incoming : crypto.randomUUID();
    req.id = requestId;
    reply.header('x-request-id', requestId);
    requestContext.run({ requestId }, done);
  });
}

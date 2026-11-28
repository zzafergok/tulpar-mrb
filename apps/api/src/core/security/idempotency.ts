import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ExtendedPrismaClient } from '../database/prisma.js';

export function createIdempotencyHook(prisma: ExtendedPrismaClient) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.method !== 'POST') return;
    const key = request.headers['idempotency-key'];
    if (typeof key !== 'string' || key.length === 0) return;

    const existing = await prisma.idempotencyKey.findUnique({ where: { key } });
    if (existing && existing.expiresAt > new Date()) {
      return reply.status(existing.statusCode).send(JSON.parse(existing.responseBody));
    }
  };
}

export function verifyBearerWebhook(
  authHeader: string | undefined,
  expectedSecret: string,
): boolean {
  return Boolean(expectedSecret && authHeader === `Bearer ${expectedSecret}`);
}

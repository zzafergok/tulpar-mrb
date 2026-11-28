import type { FastifyInstance } from 'fastify';
import { Registry, collectDefaultMetrics } from 'prom-client';
import type { ExtendedPrismaClient } from '../database/prisma.js';

const metricsRegistry = new Registry();
collectDefaultMetrics({ register: metricsRegistry });

export async function registerHealthAndMetricsRoutes(
  app: FastifyInstance,
  prisma: ExtendedPrismaClient,
): Promise<void> {
  app.get('/health/live', async () => ({ ok: true, status: 'live' }));

  app.get('/health/ready', async (_req, reply) => {
    try {
      await prisma.$queryRawUnsafe('SELECT 1');
      return { ok: true, status: 'ready' };
    } catch {
      return reply.status(503).send({ ok: false, status: 'degraded' });
    }
  });

  app.get('/metrics', async (_req, reply) => {
    reply.header('Content-Type', metricsRegistry.contentType);
    return metricsRegistry.metrics();
  });
}

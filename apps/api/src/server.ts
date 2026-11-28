import { config } from './config/index.js';
import { logger } from './core/logger/logger.js';
import { shutdownTracing } from './core/observability/tracing.js';
import { buildApp } from './app.js';

export async function startServer() {
  const { app, container } = await buildApp();

  try {
    await container.cradle.redis.connect().catch(() => {
      logger.warn('Redis unavailable at startup; falling back to local event bus');
    });
    if (container.cradle.redis.status === 'ready') {
      await container.cradle.pubsub.start();
    }

    await app.listen({ host: config.server.host, port: config.server.port });
  } catch (error) {
    logger.error({ err: error }, 'Failed to start API server');
    process.exit(1);
  }

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Graceful shutdown initiated');
    await app.close();
    await container.cradle.pubsub.stop();
    await container.cradle.redis.quit().catch(() => {});
    await container.cradle.prisma.$disconnect();
    await shutdownTracing();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

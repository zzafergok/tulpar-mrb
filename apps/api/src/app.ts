import websocket from '@fastify/websocket';
import Fastify, { type FastifyBaseLogger, type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { createAppContainer, type AppCradle } from './container.js';
import type { ExtendedPrismaClient } from './core/database/prisma.js';
import { globalErrorHandler } from './core/errors/error-handler.js';
import { logger } from './core/logger/logger.js';
import { registerHealthAndMetricsRoutes } from './core/observability/health.js';
import { initApiSentry } from './core/observability/sentry.js';
import { registerWebSocketServer } from './core/realtime/ws-server.js';
import { registerSecurityPlugins } from './core/security/security.js';
import { registerAuthPlugin } from './plugins/auth.js';
import { registerRequestIdPlugin } from './plugins/request-id.js';
import { registerSwaggerPlugin } from './plugins/swagger.js';
import { registerRoutes } from './routes.js';
import type { AwilixContainer } from 'awilix';

export interface BuildAppResult {
  app: FastifyInstance;
  container: AwilixContainer<AppCradle>;
}

export async function buildApp(options?: {
  prisma?: ExtendedPrismaClient;
  enableSwagger?: boolean;
}): Promise<BuildAppResult> {
  initApiSentry();
  const container = await createAppContainer(options?.prisma);

  const app: FastifyInstance = Fastify({
    loggerInstance: logger as FastifyBaseLogger,
    bodyLimit: 1024 * 1024,
    requestTimeout: 30_000,
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(globalErrorHandler);

  await registerRequestIdPlugin(app);
  await registerSecurityPlugins(app);
  await app.register(websocket);
  await registerAuthPlugin(app);

  if (options?.enableSwagger !== false) {
    await registerSwaggerPlugin(app);
  }

  await registerHealthAndMetricsRoutes(app, container.cradle.prisma);
  await registerWebSocketServer(app, container.cradle.eventBus);
  await registerRoutes(app, container);

  return { app, container };
}

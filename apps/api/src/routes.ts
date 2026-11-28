import type { FastifyInstance } from 'fastify';
import type { AwilixContainer } from 'awilix';
import type { AppCradle } from './container.js';
import { registerAppConfigRoutes } from './modules/app-config/index.js';
import { registerAuthRoutes } from './modules/auth/index.js';
import { registerDevicesRoutes } from './modules/devices/index.js';
import { registerFilesRoutes } from './modules/files/index.js';
import { registerPurchasesRoutes } from './modules/purchases/index.js';
import { registerUsersRoutes } from './modules/users/index.js';

export async function registerRoutes(
  app: FastifyInstance,
  container: AwilixContainer<AppCradle>,
): Promise<void> {
  await registerAuthRoutes(app, container.cradle.authController);
  await registerUsersRoutes(app, container.cradle.usersController);
  await registerDevicesRoutes(app, container.cradle.devicesService);
  await registerFilesRoutes(app, container.cradle.filesService);
  await registerAppConfigRoutes(app);
  await registerPurchasesRoutes(app, container.cradle.purchasesService);
}

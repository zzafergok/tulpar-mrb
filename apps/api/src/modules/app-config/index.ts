import { appConfigContract } from '@tulpar/contracts';
import type { FastifyInstance } from 'fastify';
import { config } from '../../config/index.js';
import { ok } from '../../core/http/response.js';

export async function registerAppConfigRoutes(app: FastifyInstance) {
  app.get(appConfigContract.get.path, { schema: { tags: ['AppConfig'] } }, async () =>
    ok(config.appConfig),
  );
}

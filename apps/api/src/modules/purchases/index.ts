import type { FastifyInstance } from 'fastify';
import { ok } from '../../core/http/response.js';
import type { PurchasesService } from './purchases.service.js';

export async function registerPurchasesRoutes(app: FastifyInstance, service: PurchasesService) {
  app.post('/api/v1/webhooks/revenuecat', { schema: { tags: ['Purchases'] } }, async (req) =>
    ok(await service.handleWebhook(req.headers.authorization, req.body)),
  );
}

export { PurchasesService } from './purchases.service.js';

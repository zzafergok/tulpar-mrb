import { z } from 'zod';
import { config } from '../../config/index.js';
import type { ExtendedPrismaClient } from '../../core/database/prisma.js';
import { withTransaction } from '../../core/database/transaction.js';
import { UnauthorizedError } from '../../core/errors/http-errors.js';
import type { RealtimePubSub } from '../../core/realtime/pubsub.js';
import { verifyBearerWebhook } from '../../core/security/idempotency.js';

const RevenueCatWebhookSchema = z.object({
  event: z.object({
    id: z.string().min(1),
    type: z.string().min(1),
    app_user_id: z.string().min(1),
    product_id: z.string().optional().nullable(),
    store: z.string().optional().nullable(),
    expiration_at_ms: z.number().int().nonnegative().optional().nullable(),
  }),
});

const ACTIVE_TYPES = new Set([
  'INITIAL_PURCHASE',
  'RENEWAL',
  'UNCANCELLATION',
  'PRODUCT_CHANGE',
  'NON_RENEWING_PURCHASE',
]);

export class PurchasesService {
  constructor(
    private readonly prisma: ExtendedPrismaClient,
    private readonly pubsub: RealtimePubSub,
  ) {}

  async handleWebhook(authHeader: string | undefined, rawBody: unknown) {
    if (!verifyBearerWebhook(authHeader, config.revenueCatWebhookSecret)) {
      throw new UnauthorizedError('Invalid webhook authorization');
    }

    const { event } = RevenueCatWebhookSchema.parse(rawBody);
    const key = `rc:${event.id}`;

    const duplicate = await withTransaction(this.prisma, async (tx) => {
      const existing = await tx.idempotencyKey.findUnique({ where: { key } });
      if (existing) return true;

      const isActive = ACTIVE_TYPES.has(event.type);
      const expiresAt = event.expiration_at_ms ? new Date(event.expiration_at_ms) : null;

      await tx.idempotencyKey.create({
        data: {
          key,
          method: 'POST',
          path: '/api/v1/webhooks/revenuecat',
          statusCode: 200,
          responseBody: JSON.stringify({ ok: true }),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      await tx.entitlement.upsert({
        where: { userId: event.app_user_id },
        create: {
          userId: event.app_user_id,
          isActive,
          plan: isActive ? 'pro' : 'free',
          productId: event.product_id ?? null,
          store: event.store ?? null,
          expiresAt,
          lastEventId: event.id,
        },
        update: {
          isActive,
          plan: isActive ? 'pro' : 'free',
          productId: event.product_id ?? null,
          store: event.store ?? null,
          expiresAt,
          lastEventId: event.id,
        },
      });

      return false;
    });

    if (!duplicate) {
      await this.pubsub.publish({
        type: 'entitlement.updated',
        entity: 'entitlement',
        userId: event.app_user_id,
        payload: {
          isActive: ACTIVE_TYPES.has(event.type),
          plan: ACTIVE_TYPES.has(event.type) ? 'pro' : 'free',
          productId: event.product_id ?? null,
          expiresAt: event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null,
        },
      });
    }

    return { ok: true, duplicate };
  }
}

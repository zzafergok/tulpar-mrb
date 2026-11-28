import type { ExtendedPrismaClient } from '../../database/prisma.js';
import { getDbClient } from '../../database/transaction.js';

export class OutboxService {
  constructor(private readonly prisma: ExtendedPrismaClient) {}

  async enqueue(eventType: string, payload: unknown): Promise<void> {
    const db = getDbClient(this.prisma);
    await db.outbox.create({
      data: {
        eventType,
        payload: JSON.stringify(payload),
        status: 'PENDING',
      },
    });
  }
}

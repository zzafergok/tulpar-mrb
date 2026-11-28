import type { ExtendedPrismaClient } from '../../core/database/prisma.js';
import { getDbClient } from '../../core/database/transaction.js';

export class AuditRepository {
  constructor(private readonly prisma: ExtendedPrismaClient) {}

  async create(entry: {
    userId?: string;
    action: string;
    entity: string;
    entityId?: string;
    metadata?: unknown;
    requestId?: string;
  }) {
    const db = getDbClient(this.prisma);
    return db.auditLog.create({
      data: {
        userId: entry.userId,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
        requestId: entry.requestId,
      },
    });
  }
}

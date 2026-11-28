import type { ExtendedPrismaClient } from '../../core/database/prisma.js';
import { getDbClient } from '../../core/database/transaction.js';

export class FilesRepository {
  constructor(private readonly prisma: ExtendedPrismaClient) {}

  async createPending(data: {
    userId: string;
    key: string;
    url: string;
    purpose: string;
    contentType: string;
    sizeBytes: number;
  }) {
    const db = getDbClient(this.prisma);
    return db.file.create({
      data: {
        ...data,
        status: 'PENDING',
      },
    });
  }

  async findOwnedById(userId: string, id: string) {
    const db = getDbClient(this.prisma);
    return db.file.findFirst({
      where: { id, userId, deletedAt: null },
    });
  }

  async confirmOwned(userId: string, id: string) {
    const db = getDbClient(this.prisma);
    const existing = await this.findOwnedById(userId, id);
    if (!existing) return null;

    return db.file.update({
      where: { id: existing.id },
      data: { status: 'CONFIRMED' },
    });
  }
}

import type { UpdateMeBody } from '@tulpar/contracts';
import type { ExtendedPrismaClient } from '../../core/database/prisma.js';
import { getDbClient } from '../../core/database/transaction.js';
import type { UserWithEntitlement } from './users.mapper.js';

export class UsersRepository {
  constructor(private readonly prisma: ExtendedPrismaClient) {}

  async findByIdOwned(userId: string): Promise<UserWithEntitlement | null> {
    const db = getDbClient(this.prisma);
    return db.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { entitlement: true },
    });
  }

  async updateOwned(userId: string, data: UpdateMeBody): Promise<UserWithEntitlement | null> {
    const db = getDbClient(this.prisma);
    const existing = await db.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!existing) return null;

    return db.user.update({
      where: { id: existing.id },
      data: {
        displayName: data.displayName,
        ...(data.locale !== undefined ? { locale: data.locale } : {}),
        ...(data.photoUrl !== undefined ? { photoUrl: data.photoUrl } : {}),
      },
      include: { entitlement: true },
    });
  }

  async softDeleteOwned(userId: string): Promise<boolean> {
    const db = getDbClient(this.prisma);
    const now = new Date();
    const updated = await db.user.updateMany({
      where: { id: userId, deletedAt: null },
      data: { deletedAt: now },
    });
    if (updated.count === 0) return false;

    await db.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
    return true;
  }
}

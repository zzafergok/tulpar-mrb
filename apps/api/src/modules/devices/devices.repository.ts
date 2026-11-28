import type { RegisterDeviceBody } from '@tulpar/contracts';
import type { ExtendedPrismaClient } from '../../core/database/prisma.js';
import { getDbClient } from '../../core/database/transaction.js';

export class DevicesRepository {
  constructor(private readonly prisma: ExtendedPrismaClient) {}

  async upsertOwned(userId: string, body: RegisterDeviceBody) {
    const db = getDbClient(this.prisma);
    return db.device.upsert({
      where: { pushToken: body.pushToken },
      create: {
        userId,
        pushToken: body.pushToken,
        platform: body.platform,
        appVersion: body.appVersion,
      },
      update: {
        userId,
        platform: body.platform,
        appVersion: body.appVersion,
        deletedAt: null,
      },
    });
  }

  async deleteOwned(userId: string, pushToken: string): Promise<void> {
    const db = getDbClient(this.prisma);
    await db.device.deleteMany({
      where: { userId, pushToken },
    });
  }
}

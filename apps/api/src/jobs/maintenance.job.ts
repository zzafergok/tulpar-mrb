import type { ExtendedPrismaClient } from '../core/database/prisma.js';
import { logger } from '../core/logger/logger.js';
import type { PushService } from '../core/push/push.service.js';
import type { StorageService } from '../core/storage/storage.service.js';

export async function runMaintenanceJobs(params: {
  prisma: ExtendedPrismaClient;
  storage: StorageService;
  pushService: PushService;
}) {
  const now = new Date();
  const deletedCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const orphanCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

  await params.prisma.session.deleteMany({
    where: {
      OR: [{ expiresAt: { lt: now } }, { revokedAt: { lt: deletedCutoff } }],
    },
  });

  await params.prisma.user.deleteMany({
    where: { deletedAt: { lt: deletedCutoff } },
  });

  const orphanFiles = await params.prisma.file.findMany({
    where: { status: 'PENDING', createdAt: { lt: orphanCutoff } },
    take: 50,
  });

  for (const file of orphanFiles) {
    try {
      await params.storage.deleteObject(file.key);
      await params.prisma.file.delete({ where: { id: file.id } });
    } catch (err) {
      logger.warn({ err, fileId: file.id }, 'Failed to purge orphan file');
    }
  }
}

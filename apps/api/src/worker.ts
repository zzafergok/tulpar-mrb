import { QUEUE_NAMES } from './config/constants.js';
import { createRedisClient } from './core/cache/redis.js';
import { createPrismaClient } from './core/database/prisma.js';
import { logger } from './core/logger/logger.js';
import { MailService } from './core/mail/mail.service.js';
import { PushService } from './core/push/push.service.js';
import { createWorker } from './core/queue/worker-factory.js';
import { StorageService } from './core/storage/storage.service.js';
import { runMaintenanceJobs } from './jobs/maintenance.job.js';

async function bootstrapWorker() {
  const redis = createRedisClient();
  const prisma = await createPrismaClient();
  const mailService = new MailService();
  const pushService = new PushService();
  const storage = new StorageService();

  const mailWorker = createWorker<{ to: string; subject: string; text: string }>(
    QUEUE_NAMES.MAIL,
    async (job) => {
      await mailService.sendMail(job.data);
    },
    redis,
  );

  const maintenanceTimer = setInterval(
    () => {
      void runMaintenanceJobs({ prisma, storage, pushService });
    },
    60 * 60 * 1000,
  );

  logger.info('TULPAR-MRB worker process started');

  const shutdown = async () => {
    clearInterval(maintenanceTimer);
    await mailWorker.close();
    await redis.quit().catch(() => {});
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

void bootstrapWorker();

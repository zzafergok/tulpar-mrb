import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

export function createQueue<T>(name: string, connection: Redis): Queue<T> {
  return new Queue<T>(name, {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 200,
      removeOnFail: 500,
    },
  });
}

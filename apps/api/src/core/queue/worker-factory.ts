import { Worker, type Processor } from 'bullmq';
import type { Redis } from 'ioredis';
import { logger } from '../logger/logger.js';

export function createWorker<T>(
  name: string,
  processor: Processor<T>,
  connection: Redis,
): Worker<T> {
  const worker = new Worker<T>(name, processor, { connection });
  worker.on('failed', (job, err) => {
    logger.error({ err, jobId: job?.id, queue: name }, 'Queue job failed');
  });
  return worker;
}

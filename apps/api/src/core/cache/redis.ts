import { Redis } from 'ioredis';
import { config } from '../../config/index.js';
import { logger } from '../logger/logger.js';

export function createRedisClient(): Redis {
  const client = new Redis(config.redisUrl, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
  });

  client.on('error', (error: Error) => {
    logger.warn({ err: error }, 'Redis connection warning');
  });

  return client;
}

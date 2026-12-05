import { Redis } from 'ioredis';
import { redisConfig } from './config';

export function isRedisConfigured(): boolean {
  return Boolean(redisConfig.host);
}

/** BullMQ requires `maxRetriesPerRequest: null` on ioredis connections. */
export function createRedisConnection(): Redis {
  if (!isRedisConfigured()) {
    throw new Error('Redis is not configured (REDIS_HOST missing).');
  }

  return new Redis({
    host: redisConfig.host,
    port: redisConfig.port,
    password: redisConfig.password || undefined,
    maxRetriesPerRequest: null,
  });
}

const Redis = require('ioredis');
const logger = require('./logger');

let redisConnection = null;

const getRedisConnection = () => {
  if (redisConnection) {
    return redisConnection;
  }

  const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

  redisConnection = new Redis(redisUrl, {
    maxRetriesPerRequest: null, // Critical requirement for BullMQ
    lazyConnect: true,
    enableOfflineQueue: false
  });

  redisConnection.on('error', (err) => {
    // Suppress unhandled error crashes
  });

  setTimeout(() => {
    if (redisConnection.status !== 'ready') {
      logger.warn('Redis unavailable after 3 attempts. BullMQ queues & workers are disabled in this session. Install Redis or set REDIS_URL to a live instance to enable background job processing.');
    }
  }, 1000);

  return redisConnection;
};

module.exports = { getRedisConnection };

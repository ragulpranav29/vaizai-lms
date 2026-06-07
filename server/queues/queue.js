const { Queue } = require('bullmq');
const { getRedisConnection } = require('../config/redis');
const logger = require('../config/logger');

// Shared Redis connection (lazy — won't crash on import)
const connection = getRedisConnection();

// Define our 5 system Queues
const emailQueue = new Queue('EmailQueue', { connection });
const certificateQueue = new Queue('CertificateQueue', { connection });
const aiQueue = new Queue('AIQueue', { connection });
const analyticsQueue = new Queue('AnalyticsQueue', { connection });
const plagiarismQueue = new Queue('PlagiarismQueue', { connection });

// Handle and suppress queue-level connection error event spam
[emailQueue, certificateQueue, aiQueue, analyticsQueue, plagiarismQueue].forEach((q) => {
  q.on('error', (err) => {
    // Suppress ECONNREFUSED noise since the server gracefully falls back to synchronous processing
  });
});

// Helper to schedule jobs safely — silently skips if Redis is not available
const addJob = async (queue, jobName, data, opts = {}) => {
  try {
    // Quick connectivity check before attempting to enqueue
    await connection.ping();
  } catch {
    logger.warn(`[Queue] Redis unavailable — skipping job '${jobName}' in '${queue.name}'. Enable Redis to process background jobs.`);
    return null;
  }

  try {
    const defaultOpts = {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000
      },
      removeOnComplete: true,
      removeOnFail: false
    };

    const job = await queue.add(jobName, data, { ...defaultOpts, ...opts });
    logger.info(`Job scheduled: '${jobName}' [ID: ${job.id}] in queue '${queue.name}'`);
    return job;
  } catch (error) {
    logger.error(`Failed to schedule job '${jobName}' in queue '${queue.name}': %O`, error);
    throw error;
  }
};

module.exports = {
  emailQueue,
  certificateQueue,
  aiQueue,
  analyticsQueue,
  plagiarismQueue,
  addJob
};

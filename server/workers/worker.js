const { Worker } = require('bullmq');
const nodemailer = require('nodemailer');
const { getRedisConnection } = require('../config/redis');
const { generateStudentCertificate } = require('../services/certificate.service');
const { checkPlagiarism } = require('../services/plagiarism.service');
const logger = require('../config/logger');

// --- SMTP TRANSPORTER (always available) ---
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.mailtrap.io',
  port: parseInt(process.env.EMAIL_PORT || '2525', 10),
  auth: {
    user: process.env.EMAIL_USER || 'mock_user',
    pass: process.env.EMAIL_PASS || 'mock_pass'
  }
});

// --- WORKER SETUP ---

const setupWorkerListeners = (worker) => {
  worker.on('completed', (job, result) => {
    logger.info(`Job completed: '${job.name}' [ID: ${job.id}] in Queue '${worker.name}' Result: %O`, result);
  });
  worker.on('failed', (job, err) => {
    logger.error(`Job failed: '${job ? job.name : 'Unknown'}' [ID: ${job ? job.id : 'N/A'}] in Queue '${worker.name}' Error: %s`, err.message);
  });
  worker.on('error', (err) => {
    // Suppress repetitive connection errors — already logged by the Redis client
    if (!err.message.includes('ECONNREFUSED')) {
      logger.error(`Worker error in Queue '${worker.name}': %O`, err);
    }
  });
};

// Initialise workers only after confirming Redis is reachable
const initWorkers = async () => {
  const connection = getRedisConnection();

  // Explicitly connect and wait (with 2.5s timeout) since lazyConnect is true and enableOfflineQueue is false
  try {
    if (connection.status === 'wait') {
      await Promise.race([
        connection.connect(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Connection timed out')), 2500))
      ]);
    } else if (connection.status === 'connecting') {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Connection timed out')), 2500);
        connection.once('ready', () => {
          clearTimeout(timer);
          resolve();
        });
        connection.once('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
      });
    }
    await connection.ping();
  } catch (err) {
    logger.warn('Redis is not reachable — BullMQ workers are disabled. Background jobs (emails, certificates, plagiarism checks) will be skipped until Redis is available.');
    return {};
  }

  // --- 1. EMAIL WORKER ---
  const emailWorker = new Worker('EmailQueue', async (job) => {
    const { to, subject, html } = job.data;
    logger.info(`Processing Email Job: ${job.id} for recipient: ${to}`);

    if (process.env.EMAIL_USER === 'mock_user' || !process.env.EMAIL_USER) {
      logger.info(`[MOCK EMAIL SENT] To: ${to} | Subject: ${subject}`);
      return { success: true, simulated: true };
    }

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@smartlms.com',
      to, subject, html
    });
    logger.info(`Email successfully dispatched to ${to}`);
    return { success: true };
  }, { connection });

  // --- 2. CERTIFICATE WORKER ---
  const certificateWorker = new Worker('CertificateQueue', async (job) => {
    const { studentId, courseId } = job.data;
    logger.info(`Processing Certificate Job: ${job.id} for Student: ${studentId}`);
    const cert = await generateStudentCertificate(studentId, courseId);
    return { success: true, certificateId: cert.certificateId };
  }, { connection });

  // --- 3. PLAGIARISM WORKER ---
  const plagiarismWorker = new Worker('PlagiarismQueue', async (job) => {
    const { submissionId } = job.data;
    logger.info(`Processing Plagiarism Job: ${job.id} for Submission: ${submissionId}`);
    const report = await checkPlagiarism(submissionId);
    return { success: true, similarityScore: report.similarityScore };
  }, { connection });

  // --- 4. ANALYTICS WORKER ---
  const analyticsWorker = new Worker('AnalyticsQueue', async (job) => {
    logger.info(`Processing Analytics Job: ${job.id} - Running performance score sync...`);
    return { success: true };
  }, { connection });

  // --- 5. AI WORKER ---
  const aiWorker = new Worker('AIQueue', async (job) => {
    logger.info(`Processing AI Job: ${job.id} - Indexing Knowledge base vector models...`);
    return { success: true };
  }, { connection });

  [emailWorker, certificateWorker, plagiarismWorker, analyticsWorker, aiWorker]
    .forEach(setupWorkerListeners);

  logger.info('All 5 BullMQ Workers initialized and listening for jobs.');

  return { emailWorker, certificateWorker, plagiarismWorker, analyticsWorker, aiWorker };
};

// Boot workers asynchronously — does not block server startup
initWorkers().catch((err) => {
  logger.error('Failed to initialise BullMQ workers: %O', err);
});

module.exports = { initWorkers };

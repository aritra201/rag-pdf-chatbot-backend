import { Worker } from 'bullmq';
import { fileUploadQueueName } from '../config/config';
import { createRedisConnection, isRedisConfigured } from '../config/redis.connection';
import type { FileUploadJobData, FileUploadJobName } from '../queues/fileUpload.types';
import { ragConfig } from '../config/rag.config';
import { processFileUploadJob } from './fileUpload.processor';

let fileUploadWorker: Worker<FileUploadJobData, void, FileUploadJobName> | null = null;

export function startWorkers(): void {
  if (!isRedisConfigured()) {
    console.warn('Redis not configured — file-upload-queue worker not started.');
    return;
  }

  if (fileUploadWorker) {
    return;
  }

  fileUploadWorker = new Worker<FileUploadJobData, void, FileUploadJobName>(
    fileUploadQueueName,
    async (job) => processFileUploadJob(job),
    {
      connection: createRedisConnection(),
      concurrency: 2,
    }
  );

  fileUploadWorker.on('completed', (job) => {
    console.log(`[file-upload-queue] job ${job.id} completed`);
  });

  fileUploadWorker.on('failed', (job, err) => {
    console.error(`[file-upload-queue] job ${job?.id} failed:`, err.message);
  });

  console.log(
    `BullMQ worker listening on queue "${fileUploadQueueName}" (AI provider: ${ragConfig.aiProvider})`
  );
}
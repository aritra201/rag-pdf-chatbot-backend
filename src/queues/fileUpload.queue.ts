import { Queue } from 'bullmq';
import { fileUploadQueueName } from '../config/config';
import { createRedisConnection, isRedisConfigured } from '../config/redis.connection';
import { createHttpError } from '../types/errors';
import type { FileUploadJobData, FileUploadJobName } from './fileUpload.types';

let queue: Queue<FileUploadJobData, void, FileUploadJobName> | null = null;

export function getFileUploadQueue(): Queue<FileUploadJobData, void, FileUploadJobName> {
  if (!isRedisConfigured()) {
    throw createHttpError('Background queue is not configured on the server.', 503);
  }

  if (!queue) {
    queue = new Queue<FileUploadJobData, void, FileUploadJobName>(fileUploadQueueName, {
      connection: createRedisConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    });
  }

  return queue;
}

export async function enqueueFileUploadJob(data: FileUploadJobData): Promise<string> {
  const job = await getFileUploadQueue().add('process-upload', data, {
    jobId: `doc-${data.documentId}`,
  });
  return String(job.id);
}
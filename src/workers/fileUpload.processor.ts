import type { Job } from 'bullmq';
import { DOCUMENT_PROCESSING_STATUS } from '../common/constant';
import { user_documents } from '../model/init-models';
import type { FileUploadJobData } from '../queues/fileUpload.types';
import { ingestDocumentIntoQdrant } from '../services/rag/documentIngest.service';

async function setDocumentStatus(
  documentId: string | number,
  processingStatus: string,
  queueJobId?: string
) {
  const row = await user_documents.findByPk(documentId);
  if (!row) {
    throw new Error(`Document ${documentId} not found for queue processing.`);
  }

  const updates: Record<string, unknown> = { processing_status: processingStatus };
  if (queueJobId !== undefined) {
    updates.queue_job_id = queueJobId;
  }
  await row.update(updates);
}

/**
 * Phase 1: accept job from `file-upload-queue` after API upload.
 * Later phases: extract text, chunk, embed, index for RAG.
 */
export async function processFileUploadJob(job: Job<FileUploadJobData>) {
  const { documentId, userId, fileUrl, originalFilename, mimeType } = job.data;
  const maxAttempts = job.opts.attempts ?? 1;

  try {
    console.log(
      `[file-upload-queue] processing document=${documentId} user=${userId} file=${originalFilename} (${mimeType})`
    );

    await setDocumentStatus(documentId, DOCUMENT_PROCESSING_STATUS.PROCESSING, String(job.id));

    const ingestResult = await ingestDocumentIntoQdrant({
      documentId,
      userId,
      fileUrl,
      originalFilename,
      mimeType,
      onProgress: async (percent) => {
        await job.updateProgress(percent);
      },
    });

    console.log(
      `[file-upload-queue] indexed document=${documentId} chunks=${ingestResult.chunkCount} collection=${ingestResult.collectionName}`
    );

    await setDocumentStatus(documentId, DOCUMENT_PROCESSING_STATUS.COMPLETED);
  } catch (err) {
    if (job.attemptsMade + 1 >= maxAttempts) {
      await setDocumentStatus(documentId, DOCUMENT_PROCESSING_STATUS.FAILED, String(job.id));
    }
    throw err;
  }
}
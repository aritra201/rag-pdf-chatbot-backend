import type { Job } from 'bullmq';
import { DOCUMENT_PROCESSING_STATUS } from '../common/constant';
import { user_documents } from '../model/init-models';
import type { FileUploadJobData } from '../queues/fileUpload.types';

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

    // Placeholder for RAG pipeline (parse PDF, chunk, embed, store vectors).
    await job.updateProgress(50);

    console.log(`[file-upload-queue] queued phase complete for document=${documentId} url=${fileUrl}`);

    await job.updateProgress(100);
    await setDocumentStatus(documentId, DOCUMENT_PROCESSING_STATUS.COMPLETED);
  } catch (err) {
    if (job.attemptsMade + 1 >= maxAttempts) {
      await setDocumentStatus(documentId, DOCUMENT_PROCESSING_STATUS.FAILED, String(job.id));
    }
    throw err;
  }
}
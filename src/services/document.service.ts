import type { Request } from 'express';
import { user_documents } from '../model/init-models';
import { isAllowedDocument } from '../common/allowedDocumentTypes';
import { DOCUMENT_PROCESSING_STATUS } from '../common/constant';
import { enqueueFileUploadJob } from '../queues/fileUpload.queue';
import { uploadDocumentToCloudinary } from './cloudinaryUpload.service';
import { createHttpError, isHttpError } from '../types/errors';

function mapDocumentRow(json: Record<string, unknown>) {
  return {
    id: json.id,
    user_id: json.user_id,
    file_url: json.file_url,
    original_filename: json.original_filename,
    mime_type: json.mime_type,
    processing_status: json.processing_status,
    queue_job_id: json.queue_job_id,
    created_at: json.createdAt ?? json.created_at,
    updated_at: json.updatedAt ?? json.updated_at,
  };
}

function resolveUserId(req: Request): string | number {
  const userId = req.user?.userId;
  if (!userId || req.user?.isBypass) {
    throw createHttpError('Authentication required', 401);
  }
  return userId;
}

export async function uploadDocument(req: Request) {
  try {
    const userId = resolveUserId(req);
    const file = req.file;

    if (!file?.buffer?.length) {
      throw createHttpError('No file uploaded. Use form field name "file".', 400);
    }

    if (!isAllowedDocument(file.mimetype, file.originalname)) {
      throw createHttpError(
        'Invalid file type. Allowed: PDF, DOC, DOCX, XLS, XLSX, TXT.',
        400
      );
    }

    const uploadResult = await uploadDocumentToCloudinary(
      file.buffer,
      file.originalname,
      file.mimetype
    );
    const fileUrl = uploadResult.secure_url;

    if (!fileUrl) {
      throw createHttpError('Upload succeeded but file URL is missing.', 503);
    }

    const record = await user_documents.create({
      user_id: userId,
      file_url: fileUrl,
      original_filename: file.originalname,
      mime_type: file.mimetype,
      processing_status: DOCUMENT_PROCESSING_STATUS.QUEUED,
    });

    const json = record.toJSON() as Record<string, unknown>;
    const documentId = json.id as string | number;

    const queueJobId = await enqueueFileUploadJob({
      documentId,
      userId,
      fileUrl,
      originalFilename: file.originalname,
      mimeType: file.mimetype,
    });

    await record.update({ queue_job_id: queueJobId });

    const refreshed = (await record.reload()).toJSON() as Record<string, unknown>;

    return {
      success: true,
      message: 'Document uploaded and queued for processing',
      data: mapDocumentRow(refreshed),
    };
  } catch (err: unknown) {
    if (isHttpError(err)) {
      throw err;
    }
    if (err instanceof Error && err.name === 'SequelizeDatabaseError') {
      throw createHttpError(`Database error during upload: ${err.message}`, 500);
    }
    throw err;
  }
}

export async function listUserDocuments(req: Request) {
  try {
    const userId = resolveUserId(req);

    const rows = await user_documents.findAll({
      where: { user_id: userId },
      order: [['created_at', 'DESC']],
      attributes: [
        'id',
        'user_id',
        'file_url',
        'original_filename',
        'mime_type',
        'processing_status',
        'queue_job_id',
        'created_at',
        'updated_at',
      ],
    });

    return {
      success: true,
      message: 'Documents retrieved successfully',
      data: rows.map((row) => mapDocumentRow(row.toJSON() as Record<string, unknown>)),
    };
  } catch (err: unknown) {
    if (isHttpError(err)) {
      throw err;
    }
    if (err instanceof Error && err.name === 'SequelizeDatabaseError') {
      throw createHttpError(`Database error listing documents: ${err.message}`, 500);
    }
    throw err;
  }
}

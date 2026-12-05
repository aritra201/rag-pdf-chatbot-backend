import type { UploadApiResponse } from 'cloudinary';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.config';
import { cloudinaryConfig } from '../config/config';
import { createHttpError } from '../types/errors';

/** PDFs must use `image` on Cloudinary so they can be delivered (raw PDF URLs are often ACL-blocked). */
export function resolveCloudinaryResourceType(
  mimeType: string,
  originalFilename: string
): 'image' | 'raw' {
  const normalizedMime = (mimeType || '').toLowerCase().split(';')[0].trim();
  const lower = originalFilename.toLowerCase();
  if (normalizedMime === 'application/pdf' || lower.endsWith('.pdf')) {
    return 'image';
  }
  return 'raw';
}

export async function uploadDocumentToCloudinary(
  fileBuffer: Buffer,
  originalFilename: string,
  mimeType: string
): Promise<UploadApiResponse> {
  if (!isCloudinaryConfigured()) {
    throw createHttpError('File upload is not configured on the server.', 503);
  }

  const safeBaseName = originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const resourceType = resolveCloudinaryResourceType(mimeType, originalFilename);

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: resourceType,
        folder: cloudinaryConfig.folder,
        use_filename: true,
        unique_filename: true,
        filename_override: safeBaseName,
        type: 'upload',
        access_mode: 'public',
      },
      (error, result) => {
        if (error || !result) {
          reject(createHttpError('Failed to upload file to cloud storage.', 503));
          return;
        }
        resolve(result);
      }
    );

    uploadStream.end(fileBuffer);
  });
}

/** @deprecated Use uploadDocumentToCloudinary */
export async function uploadRawDocument(
  fileBuffer: Buffer,
  originalFilename: string
): Promise<UploadApiResponse> {
  return uploadDocumentToCloudinary(fileBuffer, originalFilename, '');
}
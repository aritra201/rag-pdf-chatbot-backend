/** MIME types allowed for authenticated document upload (Cloudinary raw). */
export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
]);

export const ALLOWED_DOCUMENT_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.txt',
]);

export function isAllowedDocument(mimeType: string, originalName: string): boolean {
  const normalizedMime = (mimeType || '').toLowerCase().split(';')[0].trim();
  if (ALLOWED_DOCUMENT_MIME_TYPES.has(normalizedMime)) {
    return true;
  }
  const lower = originalName.toLowerCase();
  const dot = lower.lastIndexOf('.');
  if (dot === -1) return false;
  return ALLOWED_DOCUMENT_EXTENSIONS.has(lower.slice(dot));
}
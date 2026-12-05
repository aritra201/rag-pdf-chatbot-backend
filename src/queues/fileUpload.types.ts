export interface FileUploadJobData {
  documentId: string | number;
  userId: string | number;
  fileUrl: string;
  originalFilename: string;
  mimeType: string;
}

export type FileUploadJobName = 'process-upload';
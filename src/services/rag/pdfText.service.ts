import { Document } from '@langchain/core/documents';
import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import axios from 'axios';

export function isPdfDocument(mimeType: string, filename: string): boolean {
  const mime = (mimeType || '').toLowerCase();
  if (mime === 'application/pdf') return true;
  return filename.toLowerCase().endsWith('.pdf');
}

async function downloadFileBuffer(fileUrl: string): Promise<Buffer> {
  const response = await axios.get<ArrayBuffer>(fileUrl, {
    responseType: 'arraybuffer',
    timeout: 120_000,
    maxContentLength: 50 * 1024 * 1024,
  });
  return Buffer.from(response.data);
}

/**
 * LangChain PDF parser: PDFLoader (pdf.js) converts the file into LangChain `Document` objects.
 */
export async function loadPdfDocumentsFromUrl(fileUrl: string): Promise<Document[]> {
  const buffer = await downloadFileBuffer(fileUrl);
  const blob = new Blob([new Uint8Array(buffer)], { type: 'application/pdf' });

  const loader = new PDFLoader(blob, {
    splitPages: true,
    parsedItemSeparator: ' ',
  });

  const documents = await loader.load();
  const hasText = documents.some((doc) => doc.pageContent.trim().length > 0);
  if (documents.length === 0 || !hasText) {
    throw new Error('No extractable text found in PDF.');
  }

  return documents;
}
import axios from 'axios';
import { PDFParse } from 'pdf-parse';

export function isPdfDocument(mimeType: string, filename: string): boolean {
  const mime = (mimeType || '').toLowerCase();
  if (mime === 'application/pdf') return true;
  return filename.toLowerCase().endsWith('.pdf');
}

export async function downloadFileBuffer(fileUrl: string): Promise<Buffer> {
  const response = await axios.get<ArrayBuffer>(fileUrl, {
    responseType: 'arraybuffer',
    timeout: 120_000,
    maxContentLength: 50 * 1024 * 1024,
  });
  return Buffer.from(response.data);
}

export async function extractPdfText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    const text = (result.text || '').trim();
    if (!text) {
      throw new Error('No extractable text found in PDF.');
    }
    return text;
  } finally {
    await parser.destroy();
  }
}
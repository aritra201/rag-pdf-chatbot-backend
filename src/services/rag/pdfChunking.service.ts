import { Document } from '@langchain/core/documents';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { ragConfig } from '../../config/rag.config';
import { loadPdfDocumentsFromUrl } from './pdfText.service';

function createTextSplitter(): RecursiveCharacterTextSplitter {
  return new RecursiveCharacterTextSplitter({
    chunkSize: ragConfig.chunkSize,
    chunkOverlap: ragConfig.chunkOverlap,
  });
}

/**
 * 1) LangChain PDFLoader → `Document[]` (per page)
 * 2) LangChain RecursiveCharacterTextSplitter → chunked `Document[]`
 */
export async function parseAndSplitPdfFromUrl(fileUrl: string): Promise<{
  pageDocuments: Document[];
  chunkDocuments: Document[];
}> {
  const pageDocuments = await loadPdfDocumentsFromUrl(fileUrl);

  const splitter = createTextSplitter();
  const chunkDocuments = await splitter.splitDocuments(pageDocuments);

  if (chunkDocuments.length === 0) {
    throw new Error('PDF chunking produced no segments.');
  }

  return { pageDocuments, chunkDocuments };
}
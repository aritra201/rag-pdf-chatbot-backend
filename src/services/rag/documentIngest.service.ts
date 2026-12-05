import { Document } from '@langchain/core/documents';
import type { QdrantVectorStore } from '@langchain/qdrant';
import { isRagPipelineConfigured, ragConfig } from '../../config/rag.config';
import { enrichChunkForSearch } from './aiProvider.service';
import { withRateLimitRetry, sleep } from './aiRetry';
import {
  deleteDocumentVectors,
  getQdrantVectorStore,
} from './qdrantVectorStore.service';
import { parseAndSplitPdfFromUrl } from './pdfChunking.service';
import { isPdfDocument } from './pdfText.service';

export interface IngestDocumentInput {
  documentId: string | number;
  userId: string | number;
  fileUrl: string;
  originalFilename: string;
  mimeType: string;
  onProgress?: (percent: number) => Promise<void>;
}

export interface IngestDocumentResult {
  chunkCount: number;
  collectionName: string;
  aiProvider: string;
}

function assertRagConfigured() {
  if (!isRagPipelineConfigured()) {
    const keyHint =
      ragConfig.aiProvider === 'openai'
        ? 'OPENAI_API_KEY'
        : 'GEMINI_API_KEY';
    throw new Error(`RAG pipeline is not configured (${keyHint}, QDRANT_URL).`);
  }
}

async function addDocumentBatches(
  vectorStore: QdrantVectorStore,
  documents: Document[],
  onBatch?: (done: number, total: number) => Promise<void>
): Promise<void> {
  const batchSize = ragConfig.embedBatchSize;
  for (let start = 0; start < documents.length; start += batchSize) {
    const batch = documents.slice(start, start + batchSize);
    await withRateLimitRetry(() => vectorStore.addDocuments(batch));
    await onBatch?.(Math.min(start + batch.length, documents.length), documents.length);
  }
}

export async function ingestDocumentIntoQdrant(
  input: IngestDocumentInput
): Promise<IngestDocumentResult> {
  assertRagConfigured();

  const { documentId, userId, fileUrl, originalFilename, mimeType, onProgress } = input;

  if (!isPdfDocument(mimeType, originalFilename)) {
    throw new Error('Only PDF files are indexed in this RAG phase.');
  }

  await onProgress?.(10);

  const { pageDocuments, chunkDocuments: splitDocs } = await parseAndSplitPdfFromUrl(fileUrl);
  await onProgress?.(45);

  console.log(
    `[rag-ingest] pdf parsed pages=${pageDocuments.length} chunks=${splitDocs.length} (LangChain PDFLoader + TextSplitter)`
  );
  await deleteDocumentVectors(documentId);

  const documents: Document[] = [];

  for (let index = 0; index < splitDocs.length; index++) {
    const splitDoc = splitDocs[index];
    let pageContent = splitDoc.pageContent;

    if (ragConfig.enrichChunks) {
      pageContent = await enrichChunkForSearch(pageContent, index);
      if (ragConfig.enrichChunkDelayMs > 0) {
        await sleep(ragConfig.enrichChunkDelayMs);
      }
    }

    documents.push(
      new Document({
        pageContent,
        metadata: {
          ...splitDoc.metadata,
          documentId: String(documentId),
          userId: String(userId),
          fileUrl,
          originalFilename,
          mimeType,
          chunkIndex: index,
          aiProvider: ragConfig.aiProvider,
          source: 'file-upload-queue',
        },
      })
    );

    if (!ragConfig.enrichChunks) {
      const chunkProgress = 45 + Math.floor(((index + 1) / splitDocs.length) * 15);
      await onProgress?.(chunkProgress);
    }
  }

  const vectorStore = await getQdrantVectorStore();
  await addDocumentBatches(vectorStore, documents, async (done, total) => {
    const embedProgress = 60 + Math.floor((done / total) * 40);
    await onProgress?.(embedProgress);
  });
  await onProgress?.(100);

  console.log(
    `[rag-ingest] provider=${ragConfig.aiProvider} document=${documentId} chunks=${documents.length} enrich=${ragConfig.enrichChunks}`
  );

  return {
    chunkCount: documents.length,
    collectionName: ragConfig.collectionName,
    aiProvider: ragConfig.aiProvider,
  };
}
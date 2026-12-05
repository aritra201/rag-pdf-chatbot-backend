import type { Document } from '@langchain/core/documents';
import { DOCUMENT_PROCESSING_STATUS } from '../../common/constant';
import { user_documents } from '../../model/init-models';
import { createHttpError } from '../../types/errors';
import { isRagPipelineConfigured, ragConfig } from '../../config/rag.config';
import { createEmbeddingModel } from './aiProvider.service';
import { getQdrantVectorStore } from './qdrantVectorStore.service';

export interface RetrievedChunk {
  documentId: string;
  chunkIndex: number | null;
  score: number;
  content: string;
  excerpt: string;
  originalFilename: string | null;
  fileUrl: string | null;
  metadata: Record<string, unknown>;
}

export interface SimilarityRetrievalResult {
  query: string;
  topK: number;
  collectionName: string;
  aiProvider: string;
  chunks: RetrievedChunk[];
}

export async function assertUserHasIndexedDocuments(
  userId: string | number,
  documentId?: string | number
): Promise<void> {
  const where: Record<string, unknown> = {
    user_id: userId,
    processing_status: DOCUMENT_PROCESSING_STATUS.COMPLETED,
  };
  if (documentId !== undefined && documentId !== null && documentId !== '') {
    where.id = documentId;
  }

  const count = await user_documents.count({ where });
  if (count === 0) {
    throw createHttpError(
      documentId
        ? 'This document is not ready for chat yet. Wait until indexing completes.'
        : 'No indexed documents found. Upload a PDF and wait until processing completes.',
      400
    );
  }
}

function mapHitToChunk(doc: Document, score: number): RetrievedChunk {
  const meta = doc.metadata as Record<string, unknown>;
  const content = doc.pageContent.trim();
  return {
    documentId: meta.documentId ? String(meta.documentId) : '',
    chunkIndex:
      typeof meta.chunkIndex === 'number' ? meta.chunkIndex : Number(meta.chunkIndex) || null,
    score,
    content,
    excerpt: content.slice(0, 400),
    originalFilename: meta.originalFilename ? String(meta.originalFilename) : null,
    fileUrl: meta.fileUrl ? String(meta.fileUrl) : null,
    metadata: meta,
  };
}

/**
 * Retrieval phase: embed user query → Qdrant cosine similarity search (scoped per user / document).
 */
export async function similaritySearchForUser(input: {
  userId: string | number;
  query: string;
  documentId?: string | number;
  topK?: number;
}): Promise<SimilarityRetrievalResult> {
  if (!isRagPipelineConfigured()) {
    throw createHttpError('RAG retrieval is not configured on the server.', 503);
  }

  const query = input.query.trim();
  if (!query) {
    throw createHttpError('Query is required.', 400);
  }

  await assertUserHasIndexedDocuments(input.userId, input.documentId);

  const topK = input.topK ?? ragConfig.retrievalTopK;
  const embeddings = createEmbeddingModel();
  const queryVector = await embeddings.embedQuery(query);
  const vectorStore = await getQdrantVectorStore();

  const must: { key: string; match: { value: string } }[] = [
    { key: 'metadata.userId', match: { value: String(input.userId) } },
  ];
  if (input.documentId !== undefined && input.documentId !== null && input.documentId !== '') {
    must.push({ key: 'metadata.documentId', match: { value: String(input.documentId) } });
  }

  const hits = await vectorStore.similaritySearchVectorWithScore(queryVector, topK, { must });

  const chunks = hits.map(([doc, score]) => mapHitToChunk(doc, score));

  console.log(
    `[rag-retrieve] user=${input.userId} queryChars=${query.length} hits=${chunks.length} topK=${topK}`
  );

  return {
    query,
    topK,
    collectionName: ragConfig.collectionName,
    aiProvider: ragConfig.aiProvider,
    chunks,
  };
}
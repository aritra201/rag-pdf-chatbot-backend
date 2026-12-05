import { createHttpError } from '../../types/errors';
import { isRagPipelineConfigured, ragConfig } from '../../config/rag.config';
import { invokeRagAnswer } from './aiProvider.service';
import {
  similaritySearchForUser,
  type RetrievedChunk,
  type SimilarityRetrievalResult,
} from './similarityRetrieval.service';

export type RagChatSource = Pick<
  RetrievedChunk,
  'documentId' | 'chunkIndex' | 'score' | 'excerpt' | 'originalFilename'
>;

export interface RagChatResult {
  answer: string;
  sources: RagChatSource[];
  retrieval: SimilarityRetrievalResult;
  aiProvider: string;
}

function buildContextBlock(chunks: RetrievedChunk[]): string {
  return chunks
    .map((chunk, index) => {
      const fileName = chunk.originalFilename || 'document';
      const chunkIndex = chunk.chunkIndex !== null ? String(chunk.chunkIndex) : '?';
      return (
        `[Context ${index + 1} | file: ${fileName} | chunk: ${chunkIndex} | score: ${chunk.score.toFixed(4)}]\n` +
        chunk.content
      );
    })
    .join('\n\n');
}

function mapSources(chunks: RetrievedChunk[]): RagChatSource[] {
  return chunks.map((chunk) => ({
    documentId: chunk.documentId,
    chunkIndex: chunk.chunkIndex,
    score: chunk.score,
    excerpt: chunk.excerpt.slice(0, 280),
    originalFilename: chunk.originalFilename,
  }));
}

export async function retrieveOnly(input: {
  userId: string | number;
  query: string;
  documentId?: string | number;
  topK?: number;
}): Promise<SimilarityRetrievalResult> {
  return similaritySearchForUser(input);
}

export async function answerQuestionFromDocuments(input: {
  userId: string | number;
  question: string;
  documentId?: string | number;
}): Promise<RagChatResult> {
  if (!isRagPipelineConfigured()) {
    throw createHttpError('RAG chat is not configured on the server.', 503);
  }

  const question = input.question.trim();
  if (!question) {
    throw createHttpError('Message is required.', 400);
  }

  const retrieval = await similaritySearchForUser({
    userId: input.userId,
    query: question,
    documentId: input.documentId,
  });

  if (retrieval.chunks.length === 0) {
    return {
      answer:
        'I could not find relevant passages in your indexed documents for this question. Try rephrasing or upload more content.',
      sources: [],
      retrieval,
      aiProvider: ragConfig.aiProvider,
    };
  }

  const contextBlock = buildContextBlock(retrieval.chunks);
  const systemPrompt =
    'You are a helpful assistant answering questions using ONLY the context below from the user\'s documents. ' +
    'If the answer is not in the context, say you do not have enough information in the uploaded documents. ' +
    'Be concise and accurate.\n\n' +
    `Context:\n${contextBlock}`;

  const answer = await invokeRagAnswer(systemPrompt, question);

  return {
    answer: answer || 'I could not generate an answer.',
    sources: mapSources(retrieval.chunks),
    retrieval,
    aiProvider: ragConfig.aiProvider,
  };
}
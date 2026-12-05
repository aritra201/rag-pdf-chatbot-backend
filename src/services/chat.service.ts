import type { Request } from 'express';
import { answerQuestionFromDocuments, retrieveOnly } from './rag/ragChat.service';
import { createHttpError, isHttpError } from '../types/errors';

function resolveUserId(req: Request): string | number {
  const userId = req.user?.userId;
  if (!userId || req.user?.isBypass) {
    throw createHttpError('Authentication required', 401);
  }
  return userId;
}

export async function ragChat(req: Request) {
  try {
    const userId = resolveUserId(req);
    const { message, document_id: documentId } = req.body as {
      message: string;
      document_id?: string | number | null;
    };

    const result = await answerQuestionFromDocuments({
      userId,
      question: message,
      documentId: documentId ?? undefined,
    });

    return {
      success: true,
      message: 'Answer generated successfully',
      data: result,
    };
  } catch (err: unknown) {
    if (isHttpError(err)) {
      throw err;
    }
    throw err;
  }
}

export async function ragRetrieve(req: Request) {
  const userId = resolveUserId(req);
  const { message, document_id: documentId, top_k: topK } = req.body as {
    message: string;
    document_id?: string | number | null;
    top_k?: number;
  };

  const data = await retrieveOnly({
    userId,
    query: message,
    documentId: documentId ?? undefined,
    topK,
  });

  return {
    success: true,
    message: 'Similarity retrieval completed',
    data,
  };
}
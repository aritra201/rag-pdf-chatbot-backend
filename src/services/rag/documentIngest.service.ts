import { Document } from '@langchain/core/documents';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { isRagPipelineConfigured, ragConfig } from '../../config/rag.config';
import {
  deleteDocumentVectors,
  getQdrantVectorStore,
} from './qdrantVectorStore.service';
import {
  downloadFileBuffer,
  extractPdfText,
  isPdfDocument,
} from './pdfText.service';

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
}

function assertRagConfigured() {
  if (!isRagPipelineConfigured()) {
    throw new Error('RAG pipeline is not configured (GEMINI_API_KEY, QDRANT_URL).');
  }
}

function geminiContentToString(content: unknown): string {
  if (typeof content === 'string') {
    return content.trim();
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && 'text' in part) {
          return String((part as { text: string }).text);
        }
        return '';
      })
      .join('')
      .trim();
  }
  return String(content ?? '').trim();
}

async function prepareChunkWithGemini(chunkText: string, chunkIndex: number): Promise<string> {
  const model = new ChatGoogleGenerativeAI({
    apiKey: ragConfig.geminiApiKey!,
    model: ragConfig.chatModel,
    temperature: 0,
  });

  const response = await model.invoke(
    `Prepare the following document chunk for semantic search indexing. ` +
      `Return only plain searchable text (no markdown). Chunk #${chunkIndex + 1}:\n\n${chunkText}`
  );

  const prepared = geminiContentToString(response.content);
  return prepared || chunkText;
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

  const fileBuffer = await downloadFileBuffer(fileUrl);
  await onProgress?.(25);

  const fullText = await extractPdfText(fileBuffer);
  await onProgress?.(35);

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: ragConfig.chunkSize,
    chunkOverlap: ragConfig.chunkOverlap,
  });

  const textChunks = await splitter.splitText(fullText);
  if (textChunks.length === 0) {
    throw new Error('PDF chunking produced no segments.');
  }

  await onProgress?.(45);
  await deleteDocumentVectors(documentId);

  const documents: Document[] = [];

  for (let index = 0; index < textChunks.length; index++) {
    const preparedText = await prepareChunkWithGemini(textChunks[index], index);

    documents.push(
      new Document({
        pageContent: preparedText,
        metadata: {
          documentId: String(documentId),
          userId: String(userId),
          fileUrl,
          originalFilename,
          mimeType,
          chunkIndex: index,
          source: 'file-upload-queue',
        },
      })
    );

    const chunkProgress = 45 + Math.floor(((index + 1) / textChunks.length) * 45);
    await onProgress?.(chunkProgress);
  }

  const vectorStore = await getQdrantVectorStore();
  await vectorStore.addDocuments(documents);
  await onProgress?.(100);

  return {
    chunkCount: documents.length,
    collectionName: ragConfig.collectionName,
  };
}
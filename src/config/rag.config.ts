export type AiProvider = 'gemini' | 'openai';

function parseAiProvider(): AiProvider {
  const explicit = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  if (explicit === 'openai' || explicit === '2') return 'openai';
  if (explicit === 'gemini' || explicit === '1') return 'gemini';

  const useGemini = process.env.AI_USE_GEMINI === '1' || process.env.AI_USE_GEMINI === 'true';
  const useOpenAi = process.env.AI_USE_OPENAI === '1' || process.env.AI_USE_OPENAI === 'true';

  if (useOpenAi && !useGemini) return 'openai';
  if (useGemini && !useOpenAi) return 'gemini';

  if (process.env.OPENAI_API_KEY && !process.env.GEMINI_API_KEY) return 'openai';
  return 'gemini';
}

const provider = parseAiProvider();

const geminiEmbeddingDimensions = Number(process.env.GEMINI_EMBEDDING_DIMENSIONS) || 3072;
const openAiEmbeddingDimensions = Number(process.env.OPENAI_EMBEDDING_DIMENSIONS) || 1536;

export const ragConfig = {
  aiProvider: provider,
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001',
  geminiChatModel: process.env.GEMINI_CHAT_MODEL || 'gemini-2.0-flash',
  openAiApiKey: process.env.OPENAI_API_KEY,
  openAiEmbeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
  openAiChatModel: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
  qdrantUrl: process.env.QDRANT_URL || 'http://localhost:6333',
  qdrantApiKey: process.env.QDRANT_API_KEY,
  collectionName: process.env.QDRANT_COLLECTION_NAME || 'rag_pdf_chunks',
  chunkSize: Number(process.env.RAG_CHUNK_SIZE) || 1000,
  chunkOverlap: Number(process.env.RAG_CHUNK_OVERLAP) || 200,
  embeddingVectorSize:
    provider === 'openai' ? openAiEmbeddingDimensions : geminiEmbeddingDimensions,
  enrichChunks: process.env.GEMINI_ENRICH_CHUNKS === 'true' || process.env.AI_ENRICH_CHUNKS === 'true',
  enrichChunkDelayMs: Number(process.env.AI_ENRICH_CHUNK_DELAY_MS) || 4500,
  embedBatchSize: Number(process.env.RAG_EMBED_BATCH_SIZE) || 16,
  retrievalTopK: Number(process.env.RAG_RETRIEVAL_TOP_K) || 6,
};

export function isRagPipelineConfigured(): boolean {
  if (!ragConfig.qdrantUrl) return false;
  if (ragConfig.aiProvider === 'openai') {
    return Boolean(ragConfig.openAiApiKey);
  }
  return Boolean(ragConfig.geminiApiKey);
}
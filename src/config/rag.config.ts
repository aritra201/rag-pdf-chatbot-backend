export const ragConfig = {
  geminiApiKey: process.env.GEMINI_API_KEY,
  embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
  chatModel: process.env.GEMINI_CHAT_MODEL || 'gemini-2.0-flash',
  qdrantUrl: process.env.QDRANT_URL || 'http://localhost:6333',
  qdrantApiKey: process.env.QDRANT_API_KEY,
  collectionName: process.env.QDRANT_COLLECTION_NAME || 'rag_pdf_chunks',
  chunkSize: Number(process.env.RAG_CHUNK_SIZE) || 1000,
  chunkOverlap: Number(process.env.RAG_CHUNK_OVERLAP) || 200,
  embeddingVectorSize: Number(process.env.GEMINI_EMBEDDING_DIMENSIONS) || 3072,
};

export function isRagPipelineConfigured(): boolean {
  return Boolean(ragConfig.geminiApiKey && ragConfig.qdrantUrl);
}
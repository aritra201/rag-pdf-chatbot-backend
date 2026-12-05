import { QdrantVectorStore } from '@langchain/qdrant';
import { ragConfig } from '../../config/rag.config';
import { createEmbeddingModel } from './aiProvider.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let qdrantClient: any = null;

async function loadQdrantClient() {
  if (!qdrantClient) {
    const { QdrantClient: Client } = await import('@qdrant/js-client-rest');
    qdrantClient = new Client({
      url: ragConfig.qdrantUrl,
      apiKey: ragConfig.qdrantApiKey || undefined,
    });
  }
  return qdrantClient;
}

async function ensureQdrantCollection(): Promise<void> {
  const client = await loadQdrantClient();
  const { collections } = await client.getCollections();
  const exists = collections.some((c: { name: string }) => c.name === ragConfig.collectionName);

  if (!exists) {
    await client.createCollection(ragConfig.collectionName, {
      vectors: {
        size: ragConfig.embeddingVectorSize,
        distance: 'Cosine',
      },
    });
  }
}

export async function getQdrantVectorStore(): Promise<QdrantVectorStore> {
  await ensureQdrantCollection();
  return new QdrantVectorStore(createEmbeddingModel(), {
    url: ragConfig.qdrantUrl,
    apiKey: ragConfig.qdrantApiKey || undefined,
    collectionName: ragConfig.collectionName,
  });
}

export async function deleteDocumentVectors(documentId: string | number): Promise<void> {
  const client = await loadQdrantClient();
  const { collections } = await client.getCollections();
  const exists = collections.some((c: { name: string }) => c.name === ragConfig.collectionName);
  if (!exists) {
    return;
  }

  await client.delete(ragConfig.collectionName, {
    wait: true,
    filter: {
      must: [
        {
          key: 'metadata.documentId',
          match: { value: String(documentId) },
        },
      ],
    },
  });
}
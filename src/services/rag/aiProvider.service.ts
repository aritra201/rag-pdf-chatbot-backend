import type { Embeddings } from '@langchain/core/embeddings';
import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { ChatOpenAI, OpenAIEmbeddings } from '@langchain/openai';
import { ragConfig } from '../../config/rag.config';
import { withRateLimitRetry } from './aiRetry';

function messageContentToString(content: unknown): string {
  if (typeof content === 'string') return content.trim();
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

export function createEmbeddingModel(): Embeddings {
  if (ragConfig.aiProvider === 'openai') {
    if (!ragConfig.openAiApiKey) {
      throw new Error('OPENAI_API_KEY is required when AI_PROVIDER=openai.');
    }
    return new OpenAIEmbeddings({
      apiKey: ragConfig.openAiApiKey,
      model: ragConfig.openAiEmbeddingModel,
    });
  }

  if (!ragConfig.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is required when AI_PROVIDER=gemini.');
  }
  return new GoogleGenerativeAIEmbeddings({
    apiKey: ragConfig.geminiApiKey,
    model: ragConfig.geminiEmbeddingModel,
  });
}

export async function enrichChunkForSearch(chunkText: string, chunkIndex: number): Promise<string> {
  const prompt =
    `Prepare the following document chunk for semantic search indexing. ` +
    `Return only plain searchable text (no markdown). Chunk #${chunkIndex + 1}:\n\n${chunkText}`;

  if (ragConfig.aiProvider === 'openai') {
    const model = new ChatOpenAI({
      apiKey: ragConfig.openAiApiKey!,
      model: ragConfig.openAiChatModel,
      temperature: 0,
    });
    const response = await withRateLimitRetry(() => model.invoke(prompt));
    const prepared = messageContentToString(response.content);
    return prepared || chunkText;
  }

  const model = new ChatGoogleGenerativeAI({
    apiKey: ragConfig.geminiApiKey!,
    model: ragConfig.geminiChatModel,
    temperature: 0,
  });
  const response = await withRateLimitRetry(() => model.invoke(prompt));
  const prepared = messageContentToString(response.content);
  return prepared || chunkText;
}

export async function invokeRagAnswer(systemPrompt: string, userQuestion: string): Promise<string> {
  const prompt = `${systemPrompt}\n\nUser question:\n${userQuestion}`;

  if (ragConfig.aiProvider === 'openai') {
    const model = new ChatOpenAI({
      apiKey: ragConfig.openAiApiKey!,
      model: ragConfig.openAiChatModel,
      temperature: 0.2,
    });
    const response = await withRateLimitRetry(() => model.invoke(prompt));
    return messageContentToString(response.content);
  }

  const model = new ChatGoogleGenerativeAI({
    apiKey: ragConfig.geminiApiKey!,
    model: ragConfig.geminiChatModel,
    temperature: 0.2,
  });
  const response = await withRateLimitRetry(() => model.invoke(prompt));
  return messageContentToString(response.content);
}
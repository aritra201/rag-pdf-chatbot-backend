export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseRateLimitRetryDelayMs(message: string): number | null {
  const match = message.match(/retry in ([\d.]+)s/i);
  if (!match) return null;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  return Math.ceil(seconds * 1000) + 500;
}

export function isRateLimitError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes('429') ||
    message.toLowerCase().includes('quota') ||
    message.toLowerCase().includes('rate limit')
  );
}

export async function withRateLimitRetry<T>(operation: () => Promise<T>, maxAttempts = 5): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (!isRateLimitError(err) || attempt >= maxAttempts) {
        throw err;
      }
      const message = err instanceof Error ? err.message : String(err);
      const waitMs = parseRateLimitRetryDelayMs(message) ?? 60_000;
      console.warn(`[ai] rate limited (attempt ${attempt}/${maxAttempts}), waiting ${waitMs}ms`);
      await sleep(waitMs);
    }
  }

  throw lastError;
}
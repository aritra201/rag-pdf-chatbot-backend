export interface HttpError extends Error {
  statusCode?: number;
  name: string;
}

export function createHttpError(message: string, statusCode: number = 401): HttpError {
  const err = new Error(message) as HttpError;
  err.statusCode = statusCode;
  return err;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

export function isHttpError(error: unknown): error is HttpError {
  return error instanceof Error && 'statusCode' in error;
}
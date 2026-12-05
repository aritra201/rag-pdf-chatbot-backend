import type { Request, Response } from 'express';
import * as chatService from '../services/chat.service';
import { error, success } from '../utils/responseBuilder';
import { isHttpError } from '../types/errors';

export async function ragChat(req: Request, res: Response) {
  try {
    const result = await chatService.ragChat(req);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    if (isHttpError(err)) {
      if (err.statusCode === 401) return error.unauthorized(res, err.message);
      if (err.statusCode === 400) return error.badRequest(res, err.message);
      if (err.statusCode === 503) return error.serviceUnavailable(res, err.message);
    }
    return error.internal(res, 'Failed to generate chat answer', err);
  }
}

export async function ragRetrieve(req: Request, res: Response) {
  try {
    const result = await chatService.ragRetrieve(req);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    if (isHttpError(err)) {
      if (err.statusCode === 401) return error.unauthorized(res, err.message);
      if (err.statusCode === 400) return error.badRequest(res, err.message);
      if (err.statusCode === 503) return error.serviceUnavailable(res, err.message);
    }
    return error.internal(res, 'Failed to retrieve similar chunks', err);
  }
}
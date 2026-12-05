import type { Request, Response } from 'express';
import * as documentService from '../services/document.service';
import { error, success } from '../utils/responseBuilder';
import { isHttpError } from '../types/errors';

export async function uploadDocument(req: Request, res: Response) {
  try {
    const result = await documentService.uploadDocument(req);
    return success.created(res, result.message, result.data);
  } catch (err: unknown) {
    if (isHttpError(err)) {
      if (err.statusCode === 401) return error.unauthorized(res, err.message);
      if (err.statusCode === 400) return error.badRequest(res, err.message);
      if (err.statusCode === 503) return error.serviceUnavailable(res, err.message);
    }
    return error.internal(res, 'Failed to upload document', err);
  }
}

export async function listDocuments(req: Request, res: Response) {
  try {
    const result = await documentService.listUserDocuments(req);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    if (isHttpError(err) && err.statusCode === 401) {
      return error.unauthorized(res, err.message);
    }
    return error.internal(res, 'Failed to list documents', err);
  }
}

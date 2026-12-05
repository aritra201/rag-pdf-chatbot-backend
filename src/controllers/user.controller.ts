import type { Request, Response } from 'express';
import * as userService from '../services/user.service';
import { error, success } from '../utils/responseBuilder';
import { isHttpError } from '../types/errors';

export async function getUserProfile(req: Request, res: Response) {
  try {
    const result = await userService.getUserProfile(req);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    if (isHttpError(err) && err.statusCode === 401) {
      return error.unauthorized(res, err.message);
    }
    if (isHttpError(err) && err.statusCode === 404) {
      return error.notFound(res, err.message);
    }
    return error.internal(res, 'Failed to retrieve user profile', err);
  }
}
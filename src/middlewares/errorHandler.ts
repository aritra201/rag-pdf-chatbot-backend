import type { Request, Response, NextFunction } from 'express';
import { isHttpError } from '../types/errors';

const errorHandler = (err: unknown, req: Request, res: Response, next: NextFunction) => {
  const statusCode =
    (isHttpError(err) && err.statusCode) ||
    (err as { status?: number }).status ||
    500;
  const message =
    err instanceof Error ? err.message : 'Server Error';
  res.status(statusCode).json({ message: message || 'Server Error' });
};

export default errorHandler;
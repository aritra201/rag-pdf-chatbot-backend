import multer from 'multer';
import { cloudinaryConfig } from '../config/config';
import { error as responseError } from '../utils/responseBuilder';
import type { Request, Response, NextFunction } from 'express';

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: cloudinaryConfig.maxFileBytes,
    files: 1,
  },
});

export const documentUploadMiddleware = upload.single('file');

export function handleMulterError(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (!err) {
    return next();
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return responseError.badRequest(res, 'File is too large.');
    }
    return responseError.badRequest(res, err.message);
  }

  return next(err);
}
import { Router } from 'express';
import * as documentController from '../controllers/document.controller';
import { authMiddleware } from '../middlewares/authMiddleware';
import { documentUploadMiddleware, handleMulterError } from '../middlewares/upload.middleware';
import type { Request, Response, NextFunction } from 'express';

const router = Router();

function runDocumentUpload(req: Request, res: Response, next: NextFunction) {
  documentUploadMiddleware(req, res, (err) => {
    if (err) {
      return handleMulterError(err, req, res, next);
    }
    next();
  });
}

router.post('/upload', authMiddleware, runDocumentUpload, documentController.uploadDocument);
router.get('/', authMiddleware, documentController.listDocuments);

export default router;

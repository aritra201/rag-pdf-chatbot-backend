import { Router } from 'express';
import * as chatController from '../controllers/chat.controller';
import { ragChatValidation, ragRetrieveValidation } from '../model/dto/chat.dto';
import { validateRequest } from '../middlewares/requestValidator';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.post('/retrieve', authMiddleware, ragRetrieveValidation, validateRequest, chatController.ragRetrieve);
router.post('/', authMiddleware, ragChatValidation, validateRequest, chatController.ragChat);

export default router;
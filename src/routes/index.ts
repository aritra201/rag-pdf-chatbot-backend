import express from 'express';
import authRoute from './auth.route';
import userRoute from './user.route';
import documentRoute from './document.route';
import chatRoute from './chat.route';

const router = express.Router();

router.use('/auth', authRoute);
router.use('/user', userRoute);
router.use('/documents', documentRoute);
router.use('/chat', chatRoute);

export default router;
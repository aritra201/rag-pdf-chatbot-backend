import express from 'express';
import * as authController from '../controllers/auth.controller';
import * as authDto from '../model/dto/auth.dto';
import { validateRequest } from '../middlewares/requestValidator';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = express.Router();

router.post('/login', authDto.loginValidation, validateRequest, authController.login);
router.post('/google', authDto.googleAuthValidation, validateRequest, authController.googleAuth);
router.post('/register', authDto.registerValidation, validateRequest, authController.register);
router.post(
  '/verify-registration-otp',
  authDto.verifyRegistrationOtpValidation,
  validateRequest,
  authController.verifyRegistrationOtp
);
router.post(
  '/resend-registration-otp',
  authDto.resendRegistrationOtpValidation,
  validateRequest,
  authController.resendRegistrationOtp
);
router.post(
  '/change-password',
  authMiddleware,
  authDto.changePasswordValidation,
  validateRequest,
  authController.changePassword
);
router.post('/forgot-password', authDto.forgotPasswordValidation, validateRequest, authController.forgotPassword);
router.post(
  '/verify-forgot-password-otp',
  authDto.verifyForgotPasswordOtpValidation,
  validateRequest,
  authController.verifyForgotPasswordOtp
);
router.post(
  '/resend-forgot-password-otp',
  authDto.resendForgotPasswordOtpValidation,
  validateRequest,
  authController.resendForgotPasswordOtp
);
router.post('/reset-password', authDto.resetPasswordValidation, validateRequest, authController.resetPassword);
router.post('/refresh-token', authDto.refreshTokenValidation, validateRequest, authController.refreshToken);
router.post('/logout', authDto.logoutValidation, validateRequest, authController.logout);

export default router;
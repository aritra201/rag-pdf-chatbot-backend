import { body } from 'express-validator';

export const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .trim()
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
];

export const registerValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .trim()
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
];

export const changePasswordValidation = [
  body('current_password')
    .trim()
    .notEmpty()
    .withMessage('Current password is required')
    .isLength({ min: 6 })
    .withMessage('Current password must be at least 6 characters long'),

  body('new_password')
    .trim()
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),

  body('confirm_password')
    .trim()
    .notEmpty()
    .withMessage('Confirm password is required')
    .isLength({ min: 6 })
    .withMessage('Confirm password must be at least 6 characters long'),
];

export const forgotPasswordValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
];

export const resetPasswordValidation = [
  body('token').trim().notEmpty().withMessage('Token is required'),

  body('new_password')
    .trim()
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),

  body('confirm_password')
    .trim()
    .notEmpty()
    .withMessage('Confirm password is required')
    .isLength({ min: 6 })
    .withMessage('Confirm password must be at least 6 characters long'),
];

export const googleAuthValidation = [
  body('id_token')
    .trim()
    .notEmpty()
    .withMessage('Google ID token is required')
    .isLength({ min: 20 })
    .withMessage('Invalid Google ID token'),
];

export const refreshTokenValidation = [
  body('refreshToken')
    .trim()
    .notEmpty()
    .withMessage('Refresh token is required')
    .isLength({ min: 10 })
    .withMessage('Invalid refresh token format'),
];

export const resendRegistrationOtpValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
];

export const verifyRegistrationOtpValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('otp')
    .trim()
    .notEmpty()
    .withMessage('Verification code is required')
    .isLength({ min: 6, max: 6 })
    .withMessage('Verification code must be 6 digits')
    .matches(/^\d{6}$/)
    .withMessage('Verification code must be numeric'),
];

export const verifyForgotPasswordOtpValidation = verifyRegistrationOtpValidation;
export const resendForgotPasswordOtpValidation = resendRegistrationOtpValidation;

export const logoutValidation = [
  body('refreshToken')
    .trim()
    .notEmpty()
    .withMessage('Refresh token is required')
    .isLength({ min: 10 })
    .withMessage('Invalid refresh token format'),

  body('accessToken')
    .optional()
    .trim()
    .isLength({ min: 10 })
    .withMessage('Invalid access token format'),
];
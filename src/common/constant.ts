export const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  NOT_VERIFIED: 'not-verified',
} as const;

export const OTP_PURPOSE = {
  REGISTRATION: 'registration',
  PASSWORD_RESET: 'password_reset',
} as const;

/** How the account was created / signs in: local (email+password), google, or both. */
export const AUTH_PROVIDER = {
  LOCAL: 'local',
  GOOGLE: 'google',
  BOTH: 'both',
} as const;

export const REGISTRATION_OTP_EXPIRY_MINUTES = 10;
export const REGISTRATION_OTP_MAX_ATTEMPTS = 5;
export const PASSWORD_RESET_TOKEN_EXPIRY_HOURS = 1;

export const FILE_UPLOAD_QUEUE_NAME = 'file-upload-queue';

export const DOCUMENT_PROCESSING_STATUS = {
  QUEUED: 'queued',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const;
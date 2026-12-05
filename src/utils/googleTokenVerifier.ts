import axios from 'axios';
import { authConfig } from '../config/config';
import { createHttpError } from '../types/errors';
import { GOOGLE_CANNOT_CHANGE_PASSWORD_MESSAGE, isGoogleOnlyUser } from './userAuthProvider';

const GOOGLE_TOKEN_INFO_URL = 'https://oauth2.googleapis.com/tokeninfo';

export const GOOGLE_ONLY_ACCOUNT_MESSAGE =
  'This account was created with Google sign-in and does not have a password yet. Use Forgot password to set a password, then sign in with your email and password.';

export { isGoogleOnlyUser, GOOGLE_CANNOT_CHANGE_PASSWORD_MESSAGE };

export function googleOnlyAccountError() {
  return createHttpError(GOOGLE_ONLY_ACCOUNT_MESSAGE, 400);
}

export function googleCannotChangePasswordError() {
  return createHttpError(GOOGLE_CANNOT_CHANGE_PASSWORD_MESSAGE, 400);
}

export async function verifyGoogleIdToken(idToken: string) {
  const clientId = authConfig.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw createHttpError('Google sign-in is not configured on the server.', 503);
  }

  let payload: Record<string, unknown>;
  try {
    const { data } = await axios.get(GOOGLE_TOKEN_INFO_URL, {
      params: { id_token: idToken },
      timeout: 10000,
    });
    payload = data;
  } catch {
    throw createHttpError('Invalid or expired Google sign-in. Please try again.', 401);
  }

  if (payload.aud !== clientId) {
    throw createHttpError('Invalid Google sign-in token.', 401);
  }

  if (payload.email_verified !== 'true' && payload.email_verified !== true) {
    throw createHttpError('Google account email is not verified.', 400);
  }

  if (!payload.email || !payload.sub) {
    throw createHttpError('Google account did not provide required profile information.', 400);
  }

  const expSec = Number(payload.exp);
  if (Number.isFinite(expSec) && expSec * 1000 < Date.now()) {
    throw createHttpError('Google sign-in session expired. Please try again.', 401);
  }

  return {
    sub: String(payload.sub),
    email: String(payload.email).toLowerCase().trim(),
    emailVerified: true,
    firstName: (String(payload.given_name || payload.name || '')).trim(),
    lastName: (String(payload.family_name || '')).trim(),
  };
}
import type { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { success, error } from '../utils/responseBuilder';
import { isHttpError } from '../types/errors';

function statusOf(err: unknown): number | undefined {
  return isHttpError(err) ? err.statusCode : undefined;
}

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const result = await authService.login(email, password, req);
    return success.ok(res, result.message || 'Login successful', result.data);
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 401) return error.unauthorized(res, (err as Error).message);
    if (code === 403) return error.forbidden(res, (err as Error).message);
    return error.internal(res, 'Login failed', err);
  }
};

export const googleAuth = async (req: Request, res: Response) => {
  try {
    const result = await authService.googleAuth(req.body, req);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 401) return error.unauthorized(res, (err as Error).message);
    if (code === 403) return error.forbidden(res, (err as Error).message);
    if (code === 409) return error.conflict(res, (err as Error).message);
    if (code === 503) return error.serviceUnavailable(res, (err as Error).message);
    return error.internal(res, 'Google sign-in failed', err);
  }
};

export const register = async (req: Request, res: Response) => {
  try {
    const result = await authService.register(req.body);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 409) return error.conflict(res, (err as Error).message);
    if (code === 503) return error.serviceUnavailable(res, (err as Error).message);
    return error.internal(res, 'Registration failed', err);
  }
};

export const verifyRegistrationOtp = async (req: Request, res: Response) => {
  try {
    const result = await authService.verifyRegistrationOtp(req.body, req);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    if (statusOf(err) === 400) return error.badRequest(res, (err as Error).message);
    return error.internal(res, 'Email verification failed', err);
  }
};

export const resendRegistrationOtp = async (req: Request, res: Response) => {
  try {
    const result = await authService.resendRegistrationOtp(req.body);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 503) return error.serviceUnavailable(res, (err as Error).message);
    return error.internal(res, 'Could not resend verification code', err);
  }
};

export const resendForgotPasswordOtp = async (req: Request, res: Response) => {
  try {
    const result = await authService.resendForgotPasswordOtp(req.body);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 503) return error.serviceUnavailable(res, (err as Error).message);
    return error.internal(res, 'Could not resend verification code', err);
  }
};

export const verifyForgotPasswordOtp = async (req: Request, res: Response) => {
  try {
    const result = await authService.verifyForgotPasswordOtp(req.body);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    if (statusOf(err) === 400) return error.badRequest(res, (err as Error).message);
    return error.internal(res, 'Verification failed', err);
  }
};

export const changePassword = async (req: Request, res: Response) => {
  try {
    const result = await authService.changePassword(req);
    return success.ok(
      res,
      result.message,
      'data' in result ? (result as { data?: unknown }).data : undefined
    );
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 404) return error.notFound(res, (err as Error).message);
    return error.internal(res, 'Change password failed', err);
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const result = await authService.forgotPassword(req);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 404) return error.notFound(res, (err as Error).message);
    if (code === 503) return error.serviceUnavailable(res, (err as Error).message);
    return error.internal(res, 'Forgot password failed', err);
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const result = await authService.resetPassword(req);
    return success.ok(
      res,
      result.message,
      'data' in result ? (result as { data?: unknown }).data : undefined
    );
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 404) return error.notFound(res, (err as Error).message);
    return error.internal(res, 'Reset password failed', err);
  }
};

export const refreshToken = async (req: Request, res: Response) => {
  try {
    const result = await authService.refreshToken(req);
    return success.ok(res, result.message, result.data);
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 401) return error.unauthorized(res, (err as Error).message);
    return error.internal(res, 'Refresh token failed', err);
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    const result = await authService.logout(req);
    return success.ok(
      res,
      result.message,
      'data' in result ? (result as { data?: unknown }).data : undefined
    );
  } catch (err: unknown) {
    const code = statusOf(err);
    if (code === 400) return error.badRequest(res, (err as Error).message);
    if (code === 404) return error.notFound(res, (err as Error).message);
    return error.internal(res, 'Logout failed', err);
  }
};
import crypto from 'crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { authConfig } from '../config/config';
import * as constants from '../common/constant';
import type { JwtAccessPayload, JwtRefreshPayload, PasswordResetJwtPayload } from '../types/jwt';
import type { Model } from 'sequelize';
import type { Request } from 'express';
import { createHttpError } from '../types/errors';

export function generatePasswordResetToken(userId: string | number, email: string): string {
  return jwt.sign(
    { userId, email, purpose: constants.OTP_PURPOSE.PASSWORD_RESET },
    authConfig.JWT_SECRET!,
    { expiresIn: `${constants.PASSWORD_RESET_TOKEN_EXPIRY_HOURS}h` }
  );
}

export function verifyPasswordResetToken(token: string): PasswordResetJwtPayload {
  let decoded: jwt.JwtPayload | string;
  try {
    decoded = jwt.verify(token, authConfig.JWT_SECRET!);
  } catch {
    throw createHttpError('Invalid or expired reset token', 400);
  }

  const payload = decoded as PasswordResetJwtPayload;
  if (
    payload.purpose !== constants.OTP_PURPOSE.PASSWORD_RESET ||
    !payload.userId ||
    !payload.email
  ) {
    throw createHttpError('Invalid reset token', 400);
  }

  return payload;
}

export async function buildAuthenticatedSession(
  user: Model,
  req: Request | null = null,
  message = 'User Login successful'
) {
  // Lazy require to avoid circular dependencies
  const refreshTokenService = require('../services/refreshToken.service');
  const { users } = require('../model/init-models');

  const userJson = user.toJSON() as {
    id: string | number;
    email: string;
    role_id?: number | null;
  };

  const tokenPayload = {
    userId: userJson.id,
    email: userJson.email,
    role: userJson.role_id,
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  await refreshTokenService.createRefreshTokenRecord(userJson.id, refreshToken, req);

  const freshUser = await users.findByPk(userJson.id);
  if (!freshUser) {
    throw createHttpError('User not found', 404);
  }
  const { password_hash, ...publicUserData } = freshUser.toJSON() as Record<string, unknown> & {
    password_hash?: string;
  };

  return {
    success: true,
    message,
    data: {
      publicUserData,
      accessToken,
      refreshToken,
      userId: userJson.id,
      email: userJson.email,
    },
  };
}

export function generateRefreshToken({
  userId,
  email,
  role,
}: {
  userId: string | number;
  email: string;
  role?: string | number | null;
}): string {
  const payload: JwtRefreshPayload = {
    userId,
    email,
    role,
    tokenType: 'refresh',
    jti: crypto.randomUUID(),
  };
  const signOptions: SignOptions = {
    expiresIn: (authConfig.JWT_REFRESH_EXPIRY ?? '30d') as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, authConfig.JWT_SECRET_REFRESH as string, signOptions);
}

export function generateAccessToken({
  userId,
  email,
  role,
}: {
  userId: string | number;
  email: string;
  role?: string | number | null;
}): string {
  const payload: JwtAccessPayload = { userId, email, role };
  const signOptions: SignOptions = {
    expiresIn: (authConfig.JWT_ACCESS_EXPIRY ?? '15m') as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, authConfig.JWT_SECRET as string, signOptions);
}

export function verifyAccessTokenIgnoreExpiration(token: string): JwtAccessPayload {
  return jwt.verify(token, authConfig.JWT_SECRET!, { ignoreExpiration: true }) as JwtAccessPayload;
}

export function verifyRefreshToken(token: string): JwtRefreshPayload {
  return jwt.verify(token, authConfig.JWT_SECRET_REFRESH!) as JwtRefreshPayload;
}

export function verifyRefreshTokenIgnoreExpiration(token: string): JwtRefreshPayload {
  return jwt.verify(token, authConfig.JWT_SECRET_REFRESH!, {
    ignoreExpiration: true,
  }) as JwtRefreshPayload;
}

export function calculateTokenExpiry(expiryString: string | undefined): Date {
  const expiry = new Date();
  const value = expiryString ?? '30d';

  if (value.endsWith('d')) {
    expiry.setDate(expiry.getDate() + parseInt(value, 10));
  } else if (value.endsWith('h')) {
    expiry.setHours(expiry.getHours() + parseInt(value, 10));
  } else if (value.endsWith('m')) {
    expiry.setMinutes(expiry.getMinutes() + parseInt(value, 10));
  } else {
    expiry.setDate(expiry.getDate() + 30);
  }

  return expiry;
}
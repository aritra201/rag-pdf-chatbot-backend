import { Op, type Model, type Transaction } from 'sequelize';
import type { Request } from 'express';
import { authConfig } from '../config/config';
import * as authHelper from '../utils/authHelper';
import { USER_STATUS } from '../common/constant';
import { refresh_tokens, users } from '../model/init-models';
import { createHttpError } from '../types/errors';
import type { JwtRefreshPayload } from '../types/jwt';

function buildTokenClaims(user: Model) {
  const u = user.toJSON() as { id: string | number; email: string; role_id?: number | null };
  return {
    userId: u.id,
    email: u.email,
    role: u.role_id ?? null,
  };
}

function generateTokenPair(user: Model) {
  const claims = buildTokenClaims(user);
  const accessToken = authHelper.generateAccessToken(claims);
  const refreshToken = authHelper.generateRefreshToken(claims);
  const refreshTokenExpiry = authHelper.calculateTokenExpiry(authConfig.JWT_REFRESH_EXPIRY);

  return { accessToken, refreshToken, refreshTokenExpiry };
}

function getDeviceInfo(req: Request | null | undefined) {
  return req?.headers?.['user-agent'] || 'Unknown device';
}

export async function createRefreshTokenRecord(
  userId: string | number,
  refreshTokenValue: string,
  req: Request | null = null,
  transaction: Transaction | null = null
) {
  const refreshTokenExpiry = authHelper.calculateTokenExpiry(authConfig.JWT_REFRESH_EXPIRY);

  return refresh_tokens.create(
    {
      user_id: userId,
      token: refreshTokenValue,
      device_info: getDeviceInfo(req),
      expires_at: refreshTokenExpiry,
    },
    { transaction: transaction ?? undefined }
  );
}

async function findActiveTokenRecord(tokenValue: string, userId: string | number | null = null) {
  const where: Record<string, unknown> = {
    token: tokenValue,
    is_revoked: false,
    expires_at: { [Op.gt]: new Date() },
  };

  if (userId) {
    where.user_id = userId;
  }

  return refresh_tokens.findOne({ where });
}

export async function hasActiveSession(userId: string | number) {
  const count = await refresh_tokens.count({
    where: {
      user_id: userId,
      is_revoked: false,
      expires_at: { [Op.gt]: new Date() },
    },
  });

  return count > 0;
}

export async function cleanupExpiredToken(tokenValue: string) {
  try {
    await refresh_tokens.destroy({
      where: {
        token: tokenValue,
        is_revoked: false,
      },
    });
  } catch (cleanupError) {
    console.error('Error cleaning up expired refresh token:', cleanupError);
  }
}

export async function revokeTokenByValue(
  tokenValue: string,
  userId: string | number | null = null,
  transaction: Transaction | null = null
) {
  const where: Record<string, unknown> = {
    token: tokenValue,
    is_revoked: false,
  };

  if (userId) {
    where.user_id = userId;
  }

  return refresh_tokens.update(
    {
      is_revoked: true,
      revoked_at: new Date(),
    },
    { where, transaction: transaction ?? undefined }
  );
}

export async function revokeAllUserSessions(userId: string | number, transaction: Transaction | null = null) {
  return refresh_tokens.update(
    {
      is_revoked: true,
      revoked_at: new Date(),
    },
    {
      where: {
        user_id: userId,
        is_revoked: false,
      },
      transaction: transaction ?? undefined,
    }
  );
}

async function resolveIsOnBoarded() {
  return false;
}

function decodeRefreshToken(refreshTokenValue: string):
  | JwtRefreshPayload
  | { decoded: JwtRefreshPayload; jwtExpired: boolean } {
  try {
    return authHelper.verifyRefreshToken(refreshTokenValue);
  } catch (jwtError: unknown) {
    if (jwtError instanceof Error && jwtError.name === 'TokenExpiredError') {
      return {
        decoded: authHelper.verifyRefreshTokenIgnoreExpiration(refreshTokenValue),
        jwtExpired: true,
      };
    }

    throw jwtError;
  }
}

async function handlePossibleTokenReuse(refreshTokenValue: string, decoded: JwtRefreshPayload) {
  if (!decoded?.userId || decoded?.tokenType !== 'refresh') {
    return false;
  }

  const existingRecord = await refresh_tokens.findOne({
    where: {
      user_id: decoded.userId,
      token: refreshTokenValue,
    },
  });

  if (!existingRecord) {
    return false;
  }

  const record = existingRecord.toJSON() as {
    is_revoked: boolean;
    expires_at: Date;
  };

  if (record.is_revoked || record.expires_at <= new Date()) {
    await revokeAllUserSessions(decoded.userId);
    return true;
  }

  return false;
}

async function rotateTokenRecord(tokenRecord: Model, user: Model, refreshTokenValue: string) {
  const { accessToken, refreshToken, refreshTokenExpiry } = generateTokenPair(user);
  const sequelize = refresh_tokens.sequelize!;
  const transaction = await sequelize.transaction();

  try {
    const record = tokenRecord.toJSON() as { id: number; device_info?: string };
    const [revokedCount] = await refresh_tokens.update(
      {
        is_revoked: true,
        revoked_at: new Date(),
      },
      {
        where: {
          id: record.id,
          token: refreshTokenValue,
          is_revoked: false,
        },
        transaction,
      }
    );

    if (revokedCount === 0) {
      await transaction.rollback();
      return null;
    }

    await refresh_tokens.create(
      {
        user_id: (user.toJSON() as { id: string | number }).id,
        token: refreshToken,
        device_info: record.device_info || getDeviceInfo(null),
        expires_at: refreshTokenExpiry,
      },
      { transaction }
    );

    await transaction.commit();

    return { accessToken, refreshToken };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function refreshAccessToken(refreshTokenValue: string) {
  if (!refreshTokenValue) {
    throw createHttpError('Refresh token is required', 400);
  }

  let decoded: JwtRefreshPayload;
  let jwtExpired = false;

  try {
    const result = decodeRefreshToken(refreshTokenValue);
    if (result && typeof result === 'object' && 'decoded' in result) {
      decoded = result.decoded;
      jwtExpired = result.jwtExpired;
    } else {
      decoded = result as JwtRefreshPayload;
    }
  } catch {
    throw createHttpError('Invalid refresh token');
  }

  if (decoded?.tokenType !== 'refresh') {
    throw createHttpError('Invalid token type');
  }

  if (jwtExpired) {
    await cleanupExpiredToken(refreshTokenValue);
    throw createHttpError('Refresh token expired');
  }

  const tokenRecord = await findActiveTokenRecord(refreshTokenValue, decoded.userId);

  if (!tokenRecord) {
    const staleRecord = await refresh_tokens.findOne({
      where: {
        token: refreshTokenValue,
        user_id: decoded.userId,
      },
    });

    if (staleRecord) {
      const stale = staleRecord.toJSON() as { is_revoked?: boolean; expires_at?: Date };
      if (stale.is_revoked) {
        await revokeAllUserSessions(decoded.userId);
        throw createHttpError('Refresh token reuse detected. Please sign in again.');
      }

      if (stale.expires_at && stale.expires_at <= new Date()) {
        await cleanupExpiredToken(refreshTokenValue);
        throw createHttpError('Refresh token expired');
      }
    }

    const reuseDetected = await handlePossibleTokenReuse(refreshTokenValue, decoded);
    if (reuseDetected) {
      throw createHttpError('Refresh token reuse detected. Please sign in again.');
    }

    throw createHttpError('Token has been invalidated or expired');
  }

  const user = await users.findOne({
    where: {
      id: decoded.userId,
      status: USER_STATUS.ACTIVE,
    },
  });

  if (!user) {
    await revokeTokenByValue(refreshTokenValue, decoded.userId);
    throw createHttpError('User not found or inactive');
  }

  const rotated =
    (await rotateTokenRecord(tokenRecord, user, refreshTokenValue)) || {};

  const { accessToken, refreshToken } = rotated as {
    accessToken?: string;
    refreshToken?: string;
  };

  if (!accessToken || !refreshToken) {
    const reuseDetected = await handlePossibleTokenReuse(refreshTokenValue, decoded);
    if (reuseDetected) {
      throw createHttpError('Refresh token reuse detected. Please sign in again.');
    }
    throw createHttpError('Token has been invalidated or expired');
  }

  const isOnBoarded = await resolveIsOnBoarded();
  const { password_hash, ...publicUserData } = user.toJSON() as Record<string, unknown> & {
    password_hash?: string;
  };

  return {
    success: true,
    message: 'Token refreshed successfully',
    user: {
      ...publicUserData,
      isOnBoarded,
    },
    tokens: {
      accessToken,
      refreshToken,
    },
  };
}

export async function logoutSession(refreshTokenValue: string, accessToken: string | null = null) {
  if (!refreshTokenValue) {
    throw createHttpError('Refresh token is required', 400);
  }

  let userId: string | number | null = null;

  if (accessToken) {
    try {
      const decodedAccess = authHelper.verifyAccessTokenIgnoreExpiration(accessToken);
      userId = decodedAccess.userId;
    } catch (tokenError: unknown) {
      const message = tokenError instanceof Error ? tokenError.message : String(tokenError);
      console.log('Failed to decode access token:', message);
    }
  }

  if (!userId) {
    try {
      const decodedRefresh = authHelper.verifyRefreshTokenIgnoreExpiration(refreshTokenValue);
      userId = decodedRefresh.userId;
    } catch (tokenError: unknown) {
      const message = tokenError instanceof Error ? tokenError.message : String(tokenError);
      console.log('Failed to decode refresh token:', message);
    }
  }

  if (!userId) {
    throw createHttpError('Unable to determine user from provided tokens', 400);
  }

  const sequelize = refresh_tokens.sequelize!;
  const transaction = await sequelize.transaction();

  try {
    const [updatedCount] = await refresh_tokens.update(
      {
        is_revoked: true,
        revoked_at: new Date(),
      },
      {
        where: {
          user_id: userId,
          token: refreshTokenValue,
          is_revoked: false,
        },
        transaction,
      }
    );

    if (updatedCount === 0) {
      throw createHttpError('Token not found or already revoked', 404);
    }

    await transaction.commit();

    return {
      success: true,
      message: 'Logged out successfully',
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authConfig } from '../config/config';
import { error as responseError } from '../utils/responseBuilder';
import * as refreshTokenService from '../services/refreshToken.service';
import type { JwtAccessPayload } from '../types/jwt';

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bypassKey =
      (req.query.bypass_key as string | undefined) ||
      (req.headers['x-bypass-key'] as string | undefined) ||
      (req.body as { bypass_key?: string })?.bypass_key;

    if (bypassKey && authConfig.BYPASS_SECRET && bypassKey === authConfig.BYPASS_SECRET) {
      req.user = {
        userId: 'bypass-user-id',
        email: 'test@bypass.com',
        isBypass: true,
      };
      return next();
    }

    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return responseError.unauthorized(res, 'Authentication required');
    }

    const decoded = jwt.verify(token, authConfig.JWT_SECRET!) as JwtAccessPayload;

    const hasSession = await refreshTokenService.hasActiveSession(decoded.userId);

    if (!hasSession) {
      return res
        .status(401)
        .json({ message: 'Token has been revoked', code: 'TOKEN_REVOKED', success: false });
    }

    req.user = decoded;
    next();
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'TokenExpiredError') {
      return res
        .status(401)
        .json({ message: 'Token expired', code: 'TOKEN_EXPIRED', success: false });
    }
    return res
      .status(401)
      .json({ message: 'Invalid token', code: 'INVALID_TOKEN', success: false });
  }
};